/* Consolidated offline zone: Langrun 345..384, Building 406/433/488..492, Yannan 801..804 (formerly langrun-cluster.js) */
;
(function(Y){'use strict';
 const A=Y.Architecture30,Adapter=Y.ArchitectureAdapter,F=Y.Footprints,G=Y.Geo,M=Y.M,BK=Y.BuilderKit;
 // --- Langrun 345 (Wanzhong Hall) ---
 (function(){
  const previous=A.render,ID='way/1009052006',C={red:'#984334',green:'#46756b',stone:'#aca99d',wall:'#c9c6b9',glass:'#405954'};
  function render(b,f){
   const fr=Adapter.frame(f.geometry,-Math.PI/2),w=fr.w-.15,d=fr.d-.15,eave=8.25,rise=2.55,front=d/2-2.55,col=front+1.25,bay=(w-2.7)/5;
   const box=(key,x,y,z,ww,hh,dd,c=C.red,mat=6)=>b.mesh('langrun345-'+key,b.geo('langrun345-box',G.box),x,y,z,ww,hh,dd,c,mat,.2);
   const stroke=(key,x,y,z,ww,hh,pts,t=.024)=>{for(let i=1;i<pts.length;i++){const a=pts[i-1],c=pts[i];box(key,x+(a[0]+c[0])*ww/2,y+(a[1]+c[1])*hh/2,z+.055,Math.max(t,Math.abs(a[0]-c[0])*ww),Math.max(t,Math.abs(a[1]-c[1])*hh),.038,C.green);}};
   const outline=(key,x,y,z,ww,hh,t=.028)=>stroke(key,x,y,z,ww,hh,[[-.5,-.5],[.5,-.5],[.5,.5],[-.5,.5],[-.5,-.5]],t);
   const windowLight=(x,y,z,ww,hh)=>{
    box('glass',x,y,z,ww,hh,.035,C.glass,5);outline('window-lattice-border',x,y,z,ww,hh);
    for(const sy of[-1,1]){const cy=y+sy*hh*.245,ch=hh*.45;outline('window-lattice-field',x,cy,z,ww*.55,ch*.66,.022);for(const sx of[-1,1])for(const dy of[-1,1])stroke('window-lattice-return',x,cy,z,ww,ch,[[.48,.13],[.36,.13],[.36,.44],[.12,.44],[.12,.33],[.27,.33],[.27,.23]].map(p=>[p[0]*sx,p[1]*dy]),.020);}
    for(const dy of[-.045,.045])stroke('window-lattice-divider',x,y+dy*hh,z,ww,hh,[[-.5,0],[.5,0]],.024);
   };
   const transomLight=(x,y,z,ww,hh)=>{box('glass',x,y,z,ww,hh,.035,C.glass,5);outline('transom-lattice-border',x,y,z,ww,hh,.023);const n=Math.max(2,Math.round(ww/.34));for(let i=0;i<n;i++)stroke('transom-lattice-fret',x-ww/2+(i+.5)*ww/n,y,z,ww/n,hh,[[-.5,-.32],[.30,-.32],[.30,.27],[-.25,.27],[-.25,-.08],[.08,-.08]],.019);};
   const balconyRail=(x,y,z,ww,hh)=>{
    outline('balcony-border',x,y,z,ww,hh,.038);for(const dy of[-.38,.38])stroke('balcony-running-rail',x,y+hh*dy,z,ww,hh,[[-.5,0],[.5,0]],.025);
    for(let i=0;i<3;i++){const cw=ww/3,cx=x+(i-1)*cw;outline('balcony-field',cx,y,z,cw*.61,hh*.35,.026);for(const sg of[-1,1]){stroke('balcony-return',cx,y,z,cw,hh,[[-.49*sg,-.50],[-.49*sg,.26],[-.36*sg,.26],[-.36*sg,-.27],[.19*sg,-.27],[.19*sg,-.12]],.025);stroke('balcony-return',cx,y,z,cw,hh,[[-.22*sg,.50],[-.22*sg,.28],[.46*sg,.28],[.46*sg,-.38]],.025);}}
   };
   const hangingFret=(x,y,z,ww,hh)=>{
    outline('hanging-border',x,y,z,ww,hh,.025);
    for(let i=0,n=8,cw=ww/n;i<n;i++)for(const sg of[-1,1])stroke('hanging-fret',x-ww/2+(i+.5)*cw,y,z,cw,hh,[[-.5*sg,-.38],[.30*sg,-.38],[.30*sg,.10],[-.18*sg,.10],[-.18*sg,.38],[.50*sg,.38]],.018);
    for(const sg of[-1,1])stroke('hanging-corner',x+sg*(ww/2-.20),y-hh*.64,z,.40,.18,[[-.5*sg,.5],[.5*sg,.5],[.5*sg,-.5],[.15*sg,-.5],[.15*sg,0],[-.15*sg,0]],.023);
   };
   const panels=(x,base,door)=>{
    const width=bay-.35,z=front+.085,high=base+2.70,pw=width/4;
    if(door){
     for(let j=0;j<4;j++){
      const leaf=j===1||j===2,px=x-width/2+(j+.5)*pw,top=leaf?2.30:2.70,skirt=leaf?.76:.64,key=leaf?'door-leaf':'fixed-sidelight',clear=pw-.14;
      for(const sg of[-1,1])box(key+'-stile',px+sg*(pw/2-.045),base+top/2,z,.09,top,.14);
      for(const y of[.045,skirt,top-.045])box(key+'-rail',px,base+y,z,pw-.07,.09,.14);
      box(key+'-wood-skirt',px,base+skirt/2,z-.015,clear,skirt-.09,.095);
      for(const sg of[-1,1]){box(key+'-panel-trim',px+sg*(clear/2-.06),base+skirt/2,z+.051,.026,skirt-.22,.025,'#ad5140');box(key+'-panel-trim',px,base+skirt/2+sg*(skirt/2-.11),z+.051,clear-.12,.026,.025,'#ad5140');}
      windowLight(px,base+(skirt+top)/2,z+.08,clear,top-skirt-.12);
     }
     const airWidth=pw*2-.11,airBase=base+2.35,airTop=base+2.70;
     for(const sg of[-1,1]){box('door-air-frame',x+sg*(airWidth/2+.035),(airBase+airTop)/2,z,.07,airTop-airBase+.10,.14);box('door-air-frame',x,sg<0?airBase:airTop,z,airWidth+.14,.07,.14);}
     transomLight(x,(airBase+airTop)/2,z+.085,airWidth-.06,airTop-airBase-.08);
    }else{
     const low=base+.65,ph=high-low;
     for(let j=0;j<4;j++){const px=x-width/2+(j+.5)*pw;box('panel-frame',px,(low+high)/2,z,pw-.025,ph,.09);windowLight(px,(low+high)/2+.10,z+.06,pw-.14,ph-.30);}
    }
    for(const s of[-1,1])box('jamb',x+s*(width/2+.06),base+1.82,z,.12,3.64,.15);
    box('crossbar',x,high+.09,z,width+.12,.16,.15);
    for(let j=0;j<3;j++){const tx=x+(j-1)*width/3;box('transom-frame',tx,base+3.15,z,width/3-.035,.60,.12);transomLight(tx,base+3.15,z+.08,width/3-.18,.40);}
    if(!door)box('stone-skirt',x,base+.30,front,width,.60,.18,C.stone,10);
    if(door)for(const s of[-1,1])box('door-handle',x+s*.10,base+1.12,z+.18,.035,.22,.04,'#b4a174',9);
   };
   const state=[b.origin,b.rotation,b.id,b.anim];b.origin=[fr.centre[0],0,fr.centre[1]];b.rotation=fr.r;b.id=345;b.anim=0;
   try{
    box('platform',0,.34,-.30,w-1,.68,d-1.1,C.stone,10);box('rear-wall',0,4.43,-d/2+.65,w-1.1,7.50,.24,C.wall,24);
    for(const s of[-1,1])box('end-wall',s*(w/2-.67),4.43,-.95,.24,7.50,d-3.2,C.wall,24);
    for(const base of[.68,4.48])for(let i=-2;i<=2;i++)panels(i*bay,base,i===0);
    for(const y of[.68,4.48])box('gallery-slab',0,y-.10,front+.77,w-1,.20,2.20,C.stone,10);
    for(let i=0;i<6;i++)b.mesh('langrun345-column',b.geo('langrun345-column',()=>G.cylinder(16)),(i-2.5)*bay,.68,col,.20,7.47,.20,C.red,6,.2);
    for(const y of[4.20,8.04])box('gallery-beam',0,y,col,w-.9,.38,.34);
    for(let i=-2;i<=2;i++){balconyRail(i*bay,4.98,col+.14,bay-.40,.82);for(const y of[3.91,7.77])hangingFret(i*bay,y,col+.08,bay-.40,.30);}
    for(let i=0;i<3;i++){const top=(3-i)*.17;box('entry-step',0,top/2,front+1.87+(i+.5)*.32,3.65,top,.32,C.stone,10);}
    const slope=b.geo('langrun345-stair-side',()=>{const g=new G.Geometry(),a=[-.12,0,0],bb=[.12,0,0],c=[.12,.68,0],dd=[-.12,.68,0],e=[-.12,0,.96],ff=[.12,0,.96];g.quad(a,bb,c,dd);g.quad(dd,c,ff,e);g.tri(a,dd,e);g.tri(bb,ff,c);g.quad(a,e,ff,bb);return g;});
    for(const s of[-1,1])b.mesh('langrun345-stair-side',slope,s*1.95,0,front+1.87,1,1,1,C.stone,10,.1);
    Y.Refinements44.coiledRoof.call(b,0,eave,0,w,d,rise);
    const rv=b.cache['langrun44-coiled-hip'].v;
    const roofAt=(x,z)=>{let top=eave;for(let i=0;i<rv.length;i+=24){const ax=rv[i]*w,az=rv[i+2]*d,bx=rv[i+8]*w,bz=rv[i+10]*d,cx=rv[i+16]*w,cz=rv[i+18]*d,den=(bz-cz)*(ax-cx)+(cx-bx)*(az-cz);if(Math.abs(den)<1e-9)continue;const u=((bz-cz)*(x-cx)+(cx-bx)*(z-cz))/den,v=((cz-az)*(x-cx)+(ax-cx)*(z-cz))/den;if(u>=-1e-7&&v>=-1e-7&&u+v<=1+1e-7)top=Math.max(top,eave+rise*(u*rv[i+1]+v*rv[i+9]+(1-u-v)*rv[i+17]));}return top-.020;};
    box('roof-soffit',0,8.20,0,w-1,.10,d-1,'#6c4135');
    const lining=new G.Geometry(),edges=new Map(),thickness=.045,edgeKey=p=>p.map(v=>v.toFixed(6)).join(',');
    for(let i=0;i<rv.length;i+=24){const ps=[0,8,16].map(j=>[rv[i+j]*w,eave+rv[i+j+1]*rise,rv[i+j+2]*d]);lining.tri(...ps.map(p=>[p[0],p[1]-thickness,p[2]]).reverse());for(let j=0;j<3;j++){const a=ps[j],c=ps[(j+1)%3],key=[edgeKey(a),edgeKey(c)].sort().join('|');if(edges.has(key))edges.delete(key);else edges.set(key,[a,c]);}}
    for(const [a,c]of edges.values())lining.quad(c,a,[a[0],a[1]-thickness,a[2]],[c[0],c[1]-thickness,c[2]]);
    b.mesh('langrun345-roof-inner-skin',lining,0,0,0,1,1,1,'#6c4135',6,.2);
    const eaveSeal=new G.Geometry(),perimeter=new Set();
    for(let i=0;i<rv.length;i+=24)for(let j=0;j<3;j++){
     const a=rv.slice(i+j*8,i+j*8+3),c=rv.slice(i+((j+1)%3)*8,i+((j+1)%3)*8+3);
     if(![0,2].some(axis=>Math.abs(Math.abs(a[axis])-.5)<1e-7&&Math.abs(a[axis]-c[axis])<1e-7))continue;
     const key=[edgeKey(a),edgeKey(c)].sort().join('|');if(perimeter.has(key))continue;perimeter.add(key);
     const bottom=eave-.030,top=p=>[p[0]*w,Math.max(bottom,eave+p[1]*rise-.040),p[2]*d],aa=top(a),cc=top(c);if(aa[1]===bottom&&cc[1]===bottom)continue;
     const ps=[aa,cc,[cc[0],bottom,cc[2]],[aa[0],bottom,aa[2]]];
     if(M.cross(M.sub(ps[1],ps[0]),M.sub(ps[2],ps[0]))[0]*(aa[0]+cc[0])+M.cross(M.sub(ps[1],ps[0]),M.sub(ps[2],ps[0]))[2]*(aa[2]+cc[2])<0)ps.reverse();
     const unique=ps.filter((p,i)=>!ps.slice(0,i).some(q=>p.every((v,j)=>v===q[j])));
     if(unique.length===3)eaveSeal.tri(...unique);else eaveSeal.quad(...unique);
    }
    b.mesh('langrun345-eave-perimeter-seal',eaveSeal,0,0,0,1,1,1,'#4c706b',6,1.9);
    const cap=new G.Geometry();
    const closeWall=(x0,z0,x1,z1,dx,dz,reverse)=>{const quad=(...ps)=>cap.quad(...(reverse?ps.reverse():ps));for(let i=0;i<48;i++){const u=i/48,v=(i+1)/48,ax=x0+(x1-x0)*u,az=z0+(z1-z0)*u,bx=x0+(x1-x0)*v,bz=z0+(z1-z0)*v,a=[ax,8.17,az],bb=[bx,8.17,bz],c=[bx,roofAt(bx,bz),bz],dd=[ax,roofAt(ax,az),az],e=[ax+dx,8.17,az+dz],f=[bx+dx,8.17,bz+dz],g=[bx+dx,roofAt(bx+dx,bz+dz),bz+dz],h=[ax+dx,roofAt(ax+dx,az+dz),az+dz];quad(a,bb,c,dd);quad(f,e,h,g);quad(dd,c,g,h);quad(e,f,bb,a);if(!i)quad(e,a,dd,h);if(i===47)quad(bb,f,g,c);}};
    for(const sg of[-1,1])closeWall(sg*(w/2-.79),-.95-(d-3.2)/2,sg*(w/2-.79),-.95+(d-3.2)/2,sg*.24,0,sg>0);
    closeWall(-(w-1.1)/2,-d/2+.53,(w-1.1)/2,-d/2+.53,0,.24,true);
    b.mesh('langrun345-wall-roof-closure',cap,0,0,0,1,1,1,C.wall,24,.2);
    box('plaque',0,7.85,col+.27,2.40,.62,.10,'#273c39',6);b.lettering('萬眾樓',0,7.85,col+.335,2.08,.43,0,'#cfb77c');
   }finally{[b.origin,b.rotation,b.id,b.anim]=state;}
   return {id:ID,strategy:'langrun345-wanzhong',front:'west',floors:2,bays:5,height:10.8,heightEvidence:'photograph fit, not measured',frame:fr};
  }
  A.render=function(b,f,add){return f.properties.id===ID&&f.properties.pickId===345?render(b,f):previous.call(this,b,f,add);};
  Y.Langrun345={render};
 })();

 // --- Langrun 346..384 (29 coiled-hip mapped wings) ---
 function makeCutClosure(flipTri){
  return function cutClosure(roof,m,geometry,base){
   const out=new G.Geometry(),eps=1e-6;
   for(const ring of F.polygons(geometry).flat())for(let e=1;e<ring.length;e++){
    const a=ring[e-1],b=ring[e],dx=b[0]-a[0],dz=b[1]-a[1],ll=dx*dx+dz*dz;
    if(ll<eps)continue;
    for(let i=0;i<roof.v.length;i+=24){
     const v=[0,8,16].map(k=>M.apply(m,[roof.v[i+k],roof.v[i+k+1],roof.v[i+k+2],1]).slice(0,3)),side=p=>dx*(p[2]-a[1])-dz*(p[0]-a[0]),hits=[];
     for(let k=0;k<3;k++){const p=v[k],q=v[(k+1)%3],dp=side(p),dq=side(q);if(Math.abs(dp)<eps)hits.push(p);if(dp*dq<-eps*eps){const t=dp/(dp-dq);hits.push(p.map((n,j)=>n+(q[j]-n)*t));}}
     const ts=hits.map(p=>({p,t:((p[0]-a[0])*dx+(p[2]-a[1])*dz)/ll})).sort((u,v)=>u.t-v.t);
     if(ts.length<2)continue;const lo=ts[0],hi=ts[ts.length-1],s=Math.max(0,lo.t),t=Math.min(1,hi.t);if(t-s<eps)continue;
     const at=u=>[a[0]+dx*u,lo.p[1]+(hi.p[1]-lo.p[1])*(u-lo.t)/(hi.t-lo.t),a[1]+dz*u],p=at(s),q=at(t);
     if(Math.min(p[1],q[1])<base-eps||Math.max(p[1],q[1])<base+eps)continue;
     const pts=[[p[0],base,p[2]],[q[0],base,q[2]],q,p],len=Math.sqrt(ll),mx=(p[0]+q[0])/2,mz=(p[2]+q[2])/2;
     if(F.inside([mx-dz/len*.003,mz+dx/len*.003],geometry))pts.reverse();
     for(const ix of[[0,1,2],[0,2,3]]){
      const tri=ix.map(k=>pts[k].map(Math.fround)),normal=M.cross(M.sub(tri[1],tri[0]),M.sub(tri[2],tri[0]));
      if(Math.hypot(...normal)>1e-7){
       if(flipTri){const n=M.norm(normal),mid=tri.reduce((v,p)=>v.map((x,j)=>x+p[j]/3),[0,0,0]);if(F.inside([mid[0]+n[0]*.003,mid[2]+n[2]*.003],geometry))tri.reverse();}
       out.tri(...tri);
      }
     }
    }
   }return out;
  };
 }
 function eaveSeal(roof,w,d,h){
  const out=new G.Geometry(),seen=new Set(),v=roof.v,bottom=-.035;
  for(let i=0;i<v.length;i+=24)for(let j=0;j<3;j++){
   const a=v.slice(i+j*8,i+j*8+3),c=v.slice(i+((j+1)%3)*8,i+((j+1)%3)*8+3);
   if(![0,2].some(k=>Math.abs(Math.abs(a[k])-.5)<1e-7&&Math.abs(a[k]-c[k])<1e-7))continue;
   const key=[a,c].map(p=>p.map(x=>x.toFixed(6)).join(',')).sort().join('|');if(seen.has(key))continue;seen.add(key);
   const top=p=>[p[0]*w,p[1]*h,p[2]*d],aa=top(a),cc=top(c),ps=[aa,cc,[cc[0],bottom,cc[2]],[aa[0],bottom,aa[2]]];
   const normal=M.cross(M.sub(ps[1],ps[0]),M.sub(ps[2],ps[0]));if(normal[0]*(aa[0]+cc[0])+normal[2]*(aa[2]+cc[2])<0)ps.reverse();out.quad(...ps);
  }return out;
 }
 function makeFasciaCutCaps(mode){
  if(mode==='direct')return function fasciaCutCaps(geometry,fr,w,d,sy,bottom=6.695,top=6.925){
   const out=new G.Geometry(),root=M.transform([fr.centre[0],0,fr.centre[1]],[1,1,1],fr.r),inv=M.inverse(root);
   for(const ring of F.polygons(geometry).flat())for(let k=1;k<ring.length;k++){
    const aa=ring[k-1],cc=ring[k],a=M.apply(inv,[aa[0],0,aa[1],1]),c=M.apply(inv,[cc[0],0,cc[1],1]);
    for(const sg of[-1,1]){
     const range=[[-w/2,w/2],[sg*d/2-.125,sg*d/2+.125]];let lo=0,hi=1;
     for(const [j,axis]of[0,2].entries()){const delta=c[axis]-a[axis],[mn,mx]=range[j];if(Math.abs(delta)<1e-9){if(a[axis]<mn||a[axis]>mx){lo=1;hi=0;break;}}else{const ts=[(mn-a[axis])/delta,(mx-a[axis])/delta].sort((x,y)=>x-y);lo=Math.max(lo,ts[0]);hi=Math.min(hi,ts[1]);}}
     if(hi-lo<1e-6)continue;const at=t=>[aa[0]+(cc[0]-aa[0])*t,aa[1]+(cc[1]-aa[1])*t],p=at(lo),q=at(hi),ps=[[p[0],bottom*sy,p[1]],[q[0],bottom*sy,q[1]],[q[0],top*sy,q[1]],[p[0],top*sy,p[1]]];
     const n=M.norm(M.cross(M.sub(ps[1],ps[0]),M.sub(ps[2],ps[0]))),mid=[(p[0]+q[0])/2,(p[1]+q[1])/2];if(F.inside([mid[0]+n[0]*.003,mid[1]+n[2]*.003],geometry))ps.reverse();out.quad(...ps);
    }
   }return out;
  };
  return function fasciaCutCaps(geometry,fr,w,d,sy,roofCut){
   const out=new G.Geometry(),root=M.transform([fr.centre[0],0,fr.centre[1]],[1,1,1],fr.r),inv=M.inverse(root);
   for(const ring of F.polygons(geometry).flat())for(let k=1;k<ring.length;k++){
    const aa=ring[k-1],cc=ring[k],dx=cc[0]-aa[0],dz=cc[1]-aa[1],ll=dx*dx+dz*dz,a=M.apply(inv,[aa[0],0,aa[1],1]),c=M.apply(inv,[cc[0],0,cc[1],1]),spans=[];
    for(const sg of[-1,1]){
     const range=[[-w/2,w/2],[sg*d/2-.125,sg*d/2+.125]];let lo=0,hi=1;
     for(const [j,axis]of[0,2].entries()){const delta=c[axis]-a[axis],[mn,mx]=range[j];if(Math.abs(delta)<1e-9){if(a[axis]<mn||a[axis]>mx){lo=1;hi=0;break;}}else{const ts=[(mn-a[axis])/delta,(mx-a[axis])/delta].sort((x,y)=>x-y);lo=Math.max(lo,ts[0]);hi=Math.min(hi,ts[1]);}}
     if(hi-lo>1e-6)spans.push({lo,hi,top:6.925});
    }
    if(mode==='withRoofCut'&&roofCut)for(let i=0;i<roofCut.v.length;i+=24){
     const ps=[0,8,16].map(j=>[roofCut.v[i+j],roofCut.v[i+j+2]]);
     if(!ps.every(p=>F.distSegment(p,aa,cc)<.0001))continue;
     const ts=ps.map(p=>((p[0]-aa[0])*dx+(p[1]-aa[1])*dz)/ll),lo=Math.max(0,Math.min(...ts)),hi=Math.min(1,Math.max(...ts));
     if(hi-lo>1e-6)spans.push({lo,hi,top:6.95});
    }
    const stops=[...new Set(spans.flatMap(s=>[s.lo,s.hi]))].sort((a,b)=>a-b),pieces=[];
    for(let j=1;j<stops.length;j++){const lo=stops[j-1],hi=stops[j];if(hi-lo<1e-7)continue;const mid=(lo+hi)/2,top=Math.max(0,...spans.filter(s=>s.lo<=mid&&s.hi>=mid).map(s=>s.top));if(!top)continue;const prev=pieces[pieces.length-1];if(prev&&prev.top===top&&Math.abs(prev.hi-lo)<1e-6)prev.hi=hi;else pieces.push({lo,hi,top});}
    for(const {lo,hi,top}of pieces){const at=t=>[aa[0]+dx*t,aa[1]+dz*t],p=at(lo),q=at(hi),ps=[[p[0],6.695*sy,p[1]],[q[0],6.695*sy,q[1]],[q[0],top*sy,q[1]],[p[0],top*sy,p[1]]],n=M.norm(M.cross(M.sub(ps[1],ps[0]),M.sub(ps[2],ps[0]))),mid=[(p[0]+q[0])/2,(p[1]+q[1])/2];if(F.inside([mid[0]+n[0]*.003,mid[1]+n[2]*.003],geometry))ps.reverse();out.quad(...ps);}
   }return out;
  };
 }
 const cutClosureA=makeCutClosure(false),cutClosureB=makeCutClosure(true);
 const fasciaDirect=makeFasciaCutCaps('direct'),fasciaMerged=makeFasciaCutCaps('merged'),fasciaWithCut=makeFasciaCutCaps('withRoofCut');
 // [pick, id, mode]:
 // mode 0: seal+cutA+fasciaDirect+bridge (346, no pickId check); 1: noSeal+cutA (347,349);
 // mode 2: seal+cutA+fasciaDirect (348,351); 3: seal+cutA+fasciaWithCut (350,352,353,363,365);
 // mode 4: seal+cutB+fasciaWithCut (364,366,368,370,372,374,377,379,383);
 // mode 5: seal+noCut+fasciaMerged (367,369,371,373,376,378,380,381,382,384)
 const HALL_SPECS=[
  [346,'way/1009052008',0],[347,'way/1009052009',1],[348,'way/1009052010',2],[349,'way/1009052011',1],
  [350,'way/1009052012',3],[351,'way/1009052013',2],[352,'way/1009052014',3],[353,'way/1009052015',3],
  [363,'way/1009052025',3],[364,'way/1009052026',4],[365,'way/1009052027',3],[366,'way/1009052028',4],
  [367,'way/1009052029',5],[368,'way/1009052030',4],[369,'way/1009052031',5],[370,'way/1009052032',4],
  [371,'way/1009052033',5],[372,'way/1009052034',4],[373,'way/1009052035',5],[374,'way/1009052036',4],
  [376,'way/1009052038',5],[377,'way/1009052039',4],[378,'way/1009052040',5],[379,'way/1009052041',4],
  [380,'way/1009052042',5],[381,'way/1009052043',5],[382,'way/1009052044',5],[383,'way/1009052045',4],
  [384,'way/1009052046',5]
 ];
 const hallById=new Map(HALL_SPECS.map(([pick,id,mode])=>[id,{pick,id,mode}]));
 for(const [pick,,mode]of HALL_SPECS){
  if(mode===1)Y['Langrun'+pick]={cutClosure:cutClosureA};
  else{
   const cc=mode===4?cutClosureB:cutClosureA;
   const fc=mode<=2?fasciaDirect:mode===5?fasciaMerged:fasciaWithCut;
   Y['Langrun'+pick]=mode===5?{eaveSeal,fasciaCutCaps:fc}:{cutClosure:cc,eaveSeal,fasciaCutCaps:fc};
  }
 }
 const prevHalls=A.render;
 A.render=function(b,f,add){
  const s=hallById.get(f.properties.id);
  if(!s||(s.mode!==0&&f.properties.pickId!==s.pick))return prevHalls.call(this,b,f,add);
  const fr=Adapter.frame(f.geometry,0),w=fr.w-.15-2.4,d=fr.d-.15-2.5;
  if(w<=0||d<=0)return prevHalls.call(this,b,f,add);
  const source={...Y.ARCHIVE.legacy[String(f.properties.legacyId)],modelSize:[w,d]},oldRoof=b.n17Roof,pk='langrun'+s.pick;
  let result;
  add('v30-footprint-base-'+f.properties.pickId,F.surface(f.geometry,.045),'#b5bbae',10,f.properties.pickId);
  if(s.mode===1){
   b.n17Roof=Y.Refinements44.coiledRoof;
  }else b.n17Roof=function(x,y,z,W,D,H,rotation=0){
   Y.Refinements44.coiledRoof.call(this,x,y,z,W,D,H,rotation);
   const seal=eaveSeal(this.cache['langrun44-coiled-hip'],W,D,H);
   this.local(x,y,z,rotation,()=>this.mesh(pk+'-eave-perimeter-seal',seal,0,0,0,1,1,1,'#4c706b',6,1.9));
  };
  try{
   result=Adapter.render(b,f,(builder,p,W,D)=>{
    builder.n17Hall(W,D,6.6,{one:true});
    builder.n17Box(pk+'-base-joint',0,.765,0,W,.07,D,'#d9d7c9',24,.55);
    builder.n17Box(pk+'-eave-joint',0,6.8625,0,W,.175,D,'#d9d7c9',24,.55);
    builder.n17Box(pk+'-ground-joint',0,.005,0,W+.6,.01,D+.6,'#a3a599',10,.1);
   },source,{name:pk+'-source-scale',frame:fr,sourceFrame:{w:fr.w-.15,d:fr.d-.15,centre:[0,0]},retainLowKeys:[pk+'-ground-joint']});
  }finally{b.n17Roof=oldRoof;}
  const sy=result.scale[1];let roofCutTriangles=0;
  if(s.mode!==5){
   const roof=b.cache['langrun44-coiled-hip'],cc=s.mode===4?cutClosureB:cutClosureA;
   const roofMatrix=M.multiply(M.transform([fr.centre[0],0,fr.centre[1]],[1,sy,1],fr.r),M.transform([0,6.95,0],[w+2.4,2.7,d+2.5],0));
   if(s.mode===1){
    const seal=new G.Geometry(),seen=new Set(),rv=Array.from(new Float32Array(roof.v)),bottom=-.030/2.7;
    for(let i=0;i<rv.length;i+=24)for(let j=0;j<3;j++){const a=rv.slice(i+j*8,i+j*8+3),c=rv.slice(i+(j+1)%3*8,i+(j+1)%3*8+3);if(![0,2].some(axis=>Math.abs(Math.abs(a[axis])-.5)<1e-7&&Math.abs(a[axis]-c[axis])<1e-7))continue;const key=[a.join(','),c.join(',')].sort().join('|');if(seen.has(key))continue;seen.add(key);const ps=[a,c,[c[0],bottom,c[2]],[a[0],bottom,a[2]]],n=M.cross(M.sub(ps[1],ps[0]),M.sub(ps[2],ps[0]));if(n[0]*(a[0]+c[0])+n[2]*(a[2]+c[2])<0)ps.reverse();seal.quad(...ps);}
    b.e.add(pk+'-eave-perimeter-seal',seal,roofMatrix,'#4c706b',[6,f.properties.pickId,0,1.9]);
   }
   const baseY=(s.pick===348?6.915:6.95)*sy,closure=cc(roof,roofMatrix,f.geometry,baseY);
   const darkClos=s.pick===377||s.pick===383;
   if(closure.v.length)b.e.add(pk+'-roof-cut-closure',closure,M.identity(),darkClos?'#4c706b':'#6b756d',[darkClos?6:2,f.properties.pickId,0,darkClos?1.9:2.1]);
   roofCutTriangles=closure.v.length/24;
   if(s.mode===0||s.mode>=2){
    const fc=s.mode>=3?fasciaWithCut:fasciaDirect;
    const fasciaCaps=s.mode>=3?fc(f.geometry,fr,w+2.4,d+2.5,sy,closure):fc(f.geometry,fr,w+2.4,d+2.5,sy);
    if(fasciaCaps.v.length)b.e.add(pk+'-fascia-cut-caps',fasciaCaps,M.identity(),'#4c706b',[6,f.properties.pickId,0,1.9]);
    if(s.mode===0){
     const bridge=fasciaDirect(f.geometry,fr,w+2.4,d+2.5,sy,6.924,6.951);
     if(bridge.v.length)b.e.add(pk+'-cut-corner-bridge',bridge,M.identity(),'#4c706b',[6,f.properties.pickId,0,1.9]);
    }
   }
  }else{
   const fasciaCaps=fasciaMerged(f.geometry,fr,w+2.4,d+2.5,sy);
   if(fasciaCaps.v.length)b.e.add(pk+'-fascia-cut-caps',fasciaCaps,M.identity(),'#4c706b',[6,f.properties.pickId,0,1.9]);
  }
  return {...result,sourceModelSize:[w,d],sourceScope:'single mapped wing; legacy opening rhythm remains an unverified type fit',roofCutTriangles};
 };

 // --- Teacher 406 ---
 (function(){
  const previous=Y.Refinements41.teacher;
  Y.Refinements41.teacher=function(b,f,add){
   const result=previous.call(this,b,f,add);
   if(result&&f.properties.pickId===406&&f.properties.id==='way/1075644761')add('teacher406-roof-wall-joint',F.walls(f.geometry,result.height-.005,result.height+.18),'#d2cec1',24,406);
   return result;
  };
 })();

 // --- Shared canopy roofEnds + column extension ---
 function makeRoofEnds(opts){
  const {clampBase=true,fround=true,flatNormal=false,insideBoth=true}=opts||{};
  return function roofEnds(roof,geometry,base){
   const out=new G.Geometry(),edges=F.polygons(geometry).flat().flatMap(r=>r.slice(1).map((q,k)=>{const p=r[k],dx=q[0]-p[0],dz=q[1]-p[1],ll=dx*dx+dz*dz;return{p,q,dx,dz,ll,count:Math.max(1,Math.ceil(Math.sqrt(ll)/1.5))};})),seen=new Set();
   for(let i=0;i<roof.v.length;i+=24)for(let j=0;j<3;j++){
    let a=roof.v.slice(i+j*8,i+j*8+3),b=roof.v.slice(i+(j+1)%3*8,i+(j+1)%3*8+3);
    const e=edges.find(e=>F.distSegment([a[0],a[2]],e.p,e.q)<1e-7&&F.distSegment([b[0],b[2]],e.p,e.q)<1e-7);if(!e)continue;
    const key=[a,b].map(p=>p.map(x=>x.toFixed(7)).join(',')).sort().join('|');if(seen.has(key))continue;seen.add(key);
    const at=p=>((p[0]-e.p[0])*e.dx+(p[2]-e.p[1])*e.dz)/e.ll;
    if(at(a)>at(b))[a,b]=[b,a];const lo=at(a),hi=at(b);if(hi-lo<1e-10||Math.max(a[1],b[1])<=base+1e-7)continue;
    const cuts=[lo];for(let k=1;k<e.count;k++){const t=k/e.count;if(t>lo+1e-10&&t<hi-1e-10)cuts.push(t);}cuts.push(hi);
    for(let k=1;k<cuts.length;k++){
     const l=cuts[k-1],h=cuts[k],tile=Math.min(e.count-1,Math.floor((l+h)*.5*e.count));
     const top=t=>[e.p[0]+e.dx*t,clampBase?Math.max(base,a[1]+(b[1]-a[1])*(t-lo)/(hi-lo)):a[1]+(b[1]-a[1])*(t-lo)/(hi-lo),e.p[1]+e.dz*t],aa=top(l),bb=top(h);
     const ps=[[aa[0],base,aa[2]],[bb[0],base,bb[2]],bb,aa],u=t=>Math.max(0,Math.min(1,t*e.count-tile)),uv=[[u(l),0],[u(h),0],[u(h),1],[u(l),1]];
     const n=flatNormal?M.norm([aa[2]-bb[2],0,bb[0]-aa[0]]):M.norm(M.cross(M.sub(ps[1],ps[0]),M.sub(ps[2],ps[0]))),mid=[(aa[0]+bb[0])/2,(aa[2]+bb[2])/2];
     if(F.inside([mid[0]+n[0]*.003,mid[1]+n[2]*.003],geometry)){ps.reverse();uv.reverse();}
     for(const ids of[[0,1,2],[0,2,3]]){
      const t=fround?ids.map(k=>ps[k].map(Math.fround)):ids.map(k=>ps[k]),tex=ids.map(k=>uv[k]),cr=M.cross(M.sub(t[1],t[0]),M.sub(t[2],t[0]));
      if(Math.hypot(...cr)<=1e-9)continue;
      if(insideBoth){const tn=M.norm(cr),tmid=t.reduce((v,p)=>v.map((x,j)=>x+p[j]/3),[0,0,0]);if(F.inside([tmid[0]+tn[0]*.003,tmid[2]+tn[2]*.003],geometry)){t.reverse();tex.reverse();}}
      out.tri(...t,tex);
     }
    }
   }return out;
  };
 }
 function canopyExtension(roof,post){
  const g=new G.Geometry(),x=post.m[12],z=post.m[14],hx=Math.abs(post.m[0])/2,hz=Math.abs(post.m[10])/2,base=post.m[13]+post.m[5]/2-.002,edges=new Map();
  const key=p=>p.map(v=>v.toFixed(6)).join(',');
  for(let i=0;i<roof.geo.v.length;i+=24){
   let poly=[0,8,16].map(k=>M.apply(roof.m,[...roof.geo.v.slice(i+k,i+k+3),1]).slice(0,3));
   if(Math.max(...poly.map(p=>p[0]))<x-hx||Math.min(...poly.map(p=>p[0]))>x+hx||Math.max(...poly.map(p=>p[2]))<z-hz||Math.min(...poly.map(p=>p[2]))>z+hz)continue;
   for(const [axis,value,sign]of[[0,x-hx,1],[0,x+hx,-1],[2,z-hz,1],[2,z+hz,-1],[1,base,1]]){poly=BK.clipFn(poly,p=>p[axis]-value,-sign,1e-9);if(poly.length<3)break;}
   if(poly.length<3)continue;
   for(let j=0;j<poly.length;j++){const a=poly[j],b=poly[(j+1)%poly.length];if(Math.hypot(...M.sub(a,b))<1e-8)continue;const k=[key(a),key(b)].sort().join('|');if(edges.has(k))edges.delete(k);else edges.set(k,[a,b]);}
  }
  for(const [a,b]of edges.values())g.quad([a[0],base,a[2]],[b[0],base,b[2]],b,a);return g;
 }

 // --- Building 433 ---
 (function(){
  const previous=A.render,ID='way/1092504034',PICK=433,roofEnds=makeRoofEnds({clampBase:false,fround:false,insideBoth:false});
  function renderAnnex(b,f,add){
   const r=f.geometry.coordinates[0],SW=r[0],NW=r[1],NE=r[2],SE=r[3],ex=(NE[0]-NW[0]+SE[0]-SW[0])/2,ez=(NE[1]-NW[1]+SE[1]-SW[1])/2,elen=Math.hypot(ex,ez),ux=ex/elen,uz=ez/elen;
   const NEj=[NE[0]+ux*1.45,NE[1]+uz*1.45],SEj=[SE[0]+ux*1.45,SE[1]+uz*1.45],joined={type:'Polygon',coordinates:[[SW,NW,NEj,SEj,SW]]};
   const lerp=(a,c,t)=>[a[0]+(c[0]-a[0])*t,a[1]+(c[1]-a[1])*t],pt=(s,t,y)=>{const n=lerp(NW,NEj,s),so=lerp(SW,SEj,s),p=lerp(n,so,t);return[p[0],y,p[1]];},H=9.05,TOP=9.50;
   add('433-plinth',F.walls(joined,-1.50,.65),'#969990',10,PICK);add('433-stone-body',F.walls(joined,.65,H),'#b5b5ab',24,PICK);add('433-roof-deck',F.surface(joined,H),'#6c7270',22,PICK);
   const bands=new G.Geometry(),parapet=new G.Geometry(),louverBay=new G.Geometry(),louvers=new G.Geometry(),skyCurb=new G.Geometry(),skyGlass=new G.Geometry(),skyFrame=new G.Geometry();
   const wallBox=(g,p0,p1,y0,y1,thick=.32)=>{const dx=p1[0]-p0[0],dz=p1[1]-p0[1],len=Math.hypot(dx,dz),nx=dz/len*thick,nz=-dx/len*thick,a0=p0,a1=p1,b0=[p0[0]+nx,p0[1]+nz],b1=[p1[0]+nx,p1[1]+nz];g.quad([a0[0],y0,a0[1]],[a1[0],y0,a1[1]],[a1[0],y1,a1[1]],[a0[0],y1,a0[1]]);g.quad([b1[0],y0,b1[1]],[b0[0],y0,b0[1]],[b0[0],y1,b0[1]],[b1[0],y1,b1[1]]);g.quad([a0[0],y1,a0[1]],[a1[0],y1,a1[1]],[b1[0],y1,b1[1]],[b0[0],y1,b0[1]]);g.quad([b0[0],y0,b0[1]],[a0[0],y0,a0[1]],[a0[0],y1,a0[1]],[b0[0],y1,b0[1]]);g.quad([a1[0],y0,a1[1]],[b1[0],y0,b1[1]],[b1[0],y1,b1[1]],[a1[0],y1,a1[1]]);};
   wallBox(parapet,SW,NW,H,TOP,.32);wallBox(parapet,NW,NEj,H,TOP,.32);wallBox(parapet,SEj,SW,H,TOP,.32);
   for(const y of[1.85,3.20,4.55,5.90,7.25,8.60,9.44])for(const [a,c]of[[SW,NW],[NW,NEj],[SEj,SW]])wallBox(bands,a,c,y-.045,y+.045,-.055);
   {const p0=lerp(NW,SW,.22),p1=lerp(NW,SW,.52);wallBox(louverBay,p0,p1,4.65,7.95,-.04);for(let y=4.85;y<7.85;y+=.25)wallBox(louvers,p0,p1,y-.04,y+.04,-.08);}
   const boxOn=(g,s0,s1,t0,t1,y0,y1)=>{const a=pt(s0,t0,0),c=pt(s1,t0,0),d=pt(s1,t1,0),e=pt(s0,t1,0);g.quad([a[0],y0,a[2]],[c[0],y0,c[2]],[c[0],y1,c[2]],[a[0],y1,a[2]]);g.quad([c[0],y0,c[2]],[d[0],y0,d[2]],[d[0],y1,d[2]],[c[0],y1,c[2]]);g.quad([d[0],y0,d[2]],[e[0],y0,e[2]],[e[0],y1,e[2]],[d[0],y1,d[2]]);g.quad([e[0],y0,e[2]],[a[0],y0,a[2]],[a[0],y1,a[2]],[e[0],y1,e[2]]);g.quad([a[0],y1,a[2]],[e[0],y1,e[2]],[d[0],y1,d[2]],[c[0],y1,c[2]]);};
   for(const [s0,s1]of[[.16,.44],[.54,.82]])for(let row=0;row<4;row++){
    const t0=.10+row*.21,t1=t0+.165,tm=(t0+t1)/2,eave=H+.30,ridge=H+1.12;
    boxOn(skyCurb,s0,s1,t0,t1,H,eave);
    const nw=pt(s0,t0,eave),ne=pt(s1,t0,eave),se=pt(s1,t1,eave),sw=pt(s0,t1,eave),rw=pt(s0,tm,ridge),re=pt(s1,tm,ridge);
    skyGlass.quad(nw,rw,re,ne);skyGlass.quad(se,re,rw,sw);skyFrame.tri(sw,nw,rw);skyFrame.tri(ne,se,re);
    boxOn(skyFrame,s0,s1,tm-.004,tm+.004,ridge-.02,ridge+.06);
    for(const fS of[s0,s0+(s1-s0)/3,s0+2*(s1-s0)/3,s1]){const dS=.004;skyFrame.quad(pt(fS-dS,t0,eave+.02),pt(fS-dS,tm,ridge+.04),pt(fS+dS,tm,ridge+.04),pt(fS+dS,t0,eave+.02));skyFrame.quad(pt(fS-dS,tm,ridge+.04),pt(fS-dS,t1,eave+.02),pt(fS+dS,t1,eave+.02),pt(fS+dS,tm,ridge+.04));}
   }
   add('433-parapet',parapet,'#c4c5bc',24,PICK);add('433-stone-bands',bands,'#8c918b',24,PICK);add('433-louver-recess',louverBay,'#3c4445',20,PICK);add('433-louvers',louvers,'#666f6e',29,PICK);
   add('433-skylight-curbs',skyCurb,'#8e938c',24,PICK);add('433-skylight-glass',skyGlass,'#4b6468',28,PICK);add('433-skylight-frames',skyFrame,'#545d5c',29,PICK);
   return{strategy:'building433-qiudeba-west-annex',floors:2,height:TOP,skylightBays:8,joinedWestWall40:true};
  }
  A.render=function(b,f,add){return f.properties.pickId===PICK&&f.properties.id===ID?renderAnnex(b,f,add):previous.call(this,b,f,add);};
  Y.Building433Details={roofEnds};
 })();

 // --- Canopies 489, 491, 492 ---
 const roofEnds489=makeRoofEnds({clampBase:true,fround:true,flatNormal:false,insideBoth:true});
 const roofEnds491=makeRoofEnds({clampBase:true,fround:true,flatNormal:true,insideBoth:false});
 function installCanopy(pick,id,roofPrefix,endsPrefix,mode,expName){
  const previous=A.render,roofEnds=mode==='491'?roofEnds491:roofEnds489;
  A.render=function(b,f,add){
   if(f.properties.pickId!==pick||f.properties.id!==id)return previous.call(this,b,f,add);
   const original=b.e.add,posts=[];let roof,result;
   b.e.add=function(k,geo,m,c,p,uv){
    if(k==='box'&&c==='#788e86'&&p[0]===29&&Math.abs(m[0]-.18)<1e-5&&Math.abs(m[10]-.18)<1e-5&&[1,2,4,6,8,9].every(j=>Math.abs(m[j])<1e-8))posts.push({m:Array.from(m)});
    if(mode==='492'?k===roofPrefix:k.startsWith(roofPrefix))roof={geo,m:Array.from(m)};
    if(mode==='491'&&k.startsWith(endsPrefix)&&roof&&posts.length)geo=roofEnds(roof.geo,f.geometry,posts[0].m[13]+posts[0].m[5]/2);
    return original.call(this,k,geo,m,c,p,uv);
   };
   try{
    result=mode==='491'?previous.call(this,b,f,add):previous.call(this,b,f,(key,g,color,mat,fid)=>{
     if((mode==='492'?key===endsPrefix:key.startsWith(endsPrefix))&&roof&&posts.length)g=roofEnds(roof.geo,f.geometry,posts[0].m[13]+posts[0].m[5]/2);
     add(key,g,color,mat,fid);
    });
   }finally{b.e.add=original;}
   if(roof)for(let i=0;i<posts.length;i++){const post=posts[i],joint=canopyExtension(roof,post),centre=[post.m[12],post.m[13],post.m[14]];for(let j=0;j<joint.v.length;j+=8)for(let k=0;k<3;k++)joint.v[j+k]-=centre[k];if(joint.v.length)original.call(b.e,'canopy'+pick+'-column-roof-joint-'+i,joint,M.transform(centre,[1,1,1],0),'#788e86',[29,pick,0,0]);}
   return result;
  };
  Y[expName]={extension:canopyExtension,roofEnds};
 }
 installCanopy(489,'way/1101754967','v30-arched-roof-489-','v30-roof-ends-489-','489','Canopy489');
 installCanopy(491,'way/1101754969','v30-arched-roof-491-','v30-roof-ends-491-','491','Canopy491');

 // --- Building 490 ---
 (function(){
  const previous=A.render,ID='way/1101754968',roofEnds=makeRoofEnds({clampBase:false,fround:false,insideBoth:false});
  const bary=(t,x,z)=>{const[a,b,c]=t,d=(b[2]-c[2])*(a[0]-c[0])+(c[0]-b[0])*(a[2]-c[2]);if(Math.abs(d)<1e-14)return null;const u=((b[2]-c[2])*(x-c[0])+(c[0]-b[0])*(z-c[2]))/d,v=((c[2]-a[2])*(x-c[0])+(a[0]-c[0])*(z-c[2]))/d;return[u,v,1-u-v];};
  const height=(t,p)=>bary(t,...p).reduce((y,v,i)=>y+v*t[i][1],0);
  const segment=(t,a,b)=>{const u=bary(t,...a),v=bary(t,...b);if(!u)return null;let lo=0,hi=1;for(let k=0;k<3;k++){if(u[k]<0&&v[k]<0)return null;if(u[k]<0)lo=Math.max(lo,u[k]/(u[k]-v[k]));else if(v[k]<0)hi=Math.min(hi,u[k]/(u[k]-v[k]));}return hi-lo>1e-9?[lo,hi]:null;};
  function connections(posts,roof){
   return posts.map(p=>{
    const out=new G.Geometry(),x0=Math.fround(p.x-p.w/2),x1=Math.fround(p.x+p.w/2),z0=Math.fround(p.z-p.d/2),z1=Math.fround(p.z+p.d/2),ring=[[x0,z0],[x0,z1],[x1,z1],[x1,z0]],base=p.top-.004;
    for(let edge=0;edge<4;edge++){
     const a=ring[edge],b=ring[(edge+1)%4],at=t=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t],spans=[];
     for(const tri of roof){const s=segment(tri,a,b);if(s)spans.push({lo:s[0],hi:s[1],tri});}
     const cuts=[0,1,...spans.flatMap(s=>[s.lo,s.hi])].sort((a,b)=>a-b).filter((v,i,a)=>!i||v-a[i-1]>1e-8),len=Math.hypot(b[0]-a[0],b[1]-a[1]);
     for(let i=1;i<cuts.length;i++){
      const lo=cuts[i-1],hi=cuts[i],mid=(lo+hi)/2,s=spans.find(s=>mid>=s.lo-1e-9&&mid<=s.hi+1e-9);if(!s)throw Error('490 support extends beyond retained roof');
      const q=at(lo).map(Math.fround),r=at(hi).map(Math.fround);if(q[0]===r[0]&&q[1]===r[1])continue;
      const yq=height(s.tri,q),yr=height(s.tri,r);if(Math.min(yq,yr)<p.top-1e-5)throw Error('490 roof below retained post');
      const pa=[q[0],base,q[1]],pb=[r[0],base,r[1]],pc=[r[0],yr,r[1]],pd=[q[0],yq,q[1]],u0=lo*len,u1=hi*len;
      out.tri(pa,pb,pc,[[u0,0],[u1,0],[u1,yr-base]]);out.tri(pa,pc,pd,[[u0,0],[u1,yr-base],[u0,yq-base]]);
     }
    }
    for(let i=0;i<out.v.length;i+=8){out.v[i]-=p.x;out.v[i+1]-=p.centerY;out.v[i+2]-=p.z;}
    return{mesh:out,center:[p.x,p.centerY,p.z]};
   });
  }
  function render(b,f,add){
   const posts=[],roof=[],old=b.e.add;let result,roofGeometry;
   b.e.add=function(key,g,m,color,params,uv){if(params[1]===490&&key==='box'&&params[0]===29&&Math.abs(m[0]-.18)<1e-6&&Math.abs(m[10]-.18)<1e-6&&m[5]>2)posts.push({x:m[12],z:m[14],w:m[0],d:m[10],top:m[13]+m[5]/2,centerY:m[13]});return old.call(this,key,g,m,color,params,uv);};
   try{result=A.footprint(b,f,(key,g,color,mat,id)=>{if(key.startsWith('v30-arched-roof-490-')){roofGeometry=g;const v=new Float32Array(g.v);for(let i=0;i<v.length;i+=24)roof.push([0,8,16].map(k=>Array.from(v.subarray(i+k,i+k+3))));}if(key.startsWith('v30-roof-ends-490-')&&roofGeometry){let base=Infinity;for(let i=1;i<g.v.length;i+=8)base=Math.min(base,g.v[i]);g=roofEnds(roofGeometry,f.geometry,base);}return add(key,g,color,mat,id);});}finally{b.e.add=old;}
   if(posts.length!==18||!roof.length)throw Error('490 retained canopy inputs changed; review support contacts');
   connections(posts,roof).forEach(({mesh,center},i)=>b.e.add('490-post-roof-continuation-'+i,mesh,M.transform(center,[1,1,1],0),'#788e86',[29,f.properties.pickId,0,0]));
   return{...result,postRoofConnections:posts.length};
  }
  Y.Building490={id:ID,render,connections,roofEnds};
  A.render=function(b,f,add){return f.properties.id===ID?render(b,f,add):previous(b,f,add);};
 })();

 // --- Shared room-cut wall closure helper for 801 / 803 ---
 function addRoomCutCap(b,f,inv,root,x0,x1,z0,z1,y0,y1,onCap){
  const cap=new G.Geometry();
  for(const ring of F.polygons(f.geometry).flatMap(p=>p))for(let i=1;i<ring.length;i++){
   const a=M.apply(inv,[ring[i-1][0],0,ring[i-1][1],1]),q=M.apply(inv,[ring[i][0],0,ring[i][1],1]);let lo=0,hi=1;
   const dx=q[0]-a[0],dz=q[2]-a[2];
   for(const [start,delta,min,max]of[[a[0],dx,x0,x1],[a[2],dz,z0,z1]]){
    if(Math.abs(delta)<1e-9){if(start<=min+1e-6||start>=max-1e-6){lo=1;hi=0;break;}}
    else{const t0=(min-start)/delta,t1=(max-start)/delta;lo=Math.max(lo,Math.min(t0,t1));hi=Math.min(hi,Math.max(t0,t1));}
   }
   if(hi-lo<1e-6)continue;
   const at=(t,y)=>M.apply(root,[a[0]+dx*t,y,a[2]+dz*t,1]).slice(0,3),p0=at(lo,y0),p1=at(hi,y0),p2=at(hi,y1),p3=at(lo,y1),ex=p1[0]-p0[0],ez=p1[2]-p0[2],len=Math.hypot(ex,ez);
   onCap(cap,[p0,p1,p2,p3],ex,ez,len,dx*(hi-lo),dz*(hi-lo));
  }
  return cap;
 }

 // --- Building 801 ---
 (function(){
  const base=A.render;
  A.render=function(b,f,add){
   const result=base.call(this,b,f,add);
   if(f.properties.pickId!==801||f.properties.id!=='manual/yannan-66'||result.source!==866)return result;
   const p=Y.ARCHIVE.legacy['866'],w=(p.modelSize?.[0]||p.w*2.5)*p.heritageModel.bodyScale[0],d=(p.modelSize?.[1]||p.d*2.5)*p.heritageModel.bodyScale[1];
   const root=M.transform([result.frame.centre[0],0,result.frame.centre[1]],result.scale,result.frame.r),geo=G.box(),edge=w/2+.175,z=d/2-1.30;
   for(let i=0;i<3;i++){const length=1.08*(3-i)/3,height=.46*(i+1)/3;b.e.add('building801-side-arcade-step',geo,M.multiply(root,M.transform([edge+length/2,height/2,z],[length,height,2.10],0)),'#b3b4a9',[10,801,0,.20]);}
   const inv=M.inverse(root);
   [{z0:-d/2,z1:d/2-2.6,y0:.46,y1:4.21,part:.6},{z0:-d/2,z1:d/2,y0:4.21,y1:8.26,part:1.15}].forEach((wall,level)=>{
    const cap=addRoomCutCap(b,f,inv,root,-w/2,w/2,wall.z0,wall.z1,wall.y0,wall.y1,(g,face,ex,ez,len)=>{
     if(F.inside([(face[0][0]+face[1][0])/2-ez/len*.003,(face[0][2]+face[1][2])/2+ex/len*.003],f.geometry))face.reverse();g.quad(...face);
    });
    if(cap.v.length)b.e.add('building801-room-cut-wall-'+level,cap,M.identity(),'#a4a49b',[18,801,0,wall.part]);
   });
   return result;
  };
 })();

 // --- Building 804 ---
 (function(){
  const base=A.render;
  A.render=function(b,f,add){
   if(f.properties.pickId!==804||f.properties.id!=='way/866277605')return base.call(this,b,f,add);
   const p=Y.ARCHIVE.legacy['863'],w=(p.modelSize?.[0]||p.w*2.5)*p.heritageModel.bodyScale[0],d=(p.modelSize?.[1]||p.d*2.5)*p.heritageModel.bodyScale[1];
   const front=-d*.14,vz=front+.68,sourceSlab=M.transform([-w*.07,.35,vz],[w*.61,.21,1.43],0),previous=b.e.add,observed=[];
   b.e.add=function(k,g,m,c,p,uv){if(c==='#b3b4a9'&&p[0]===10&&p[3]===.25)observed.push(new Float32Array(m));if(k==='v30-plane'&&p[0]===8&&p[3]===.95&&observed.length===1){const root=M.multiply(observed[0],M.inverse(sourceSlab)),delta=front-.50;m=new Float32Array(m);m[12]+=root[8]*delta;m[13]+=root[9]*delta;m[14]+=root[10]*delta;}return previous.call(this,k,g,m,c,p,uv);};
   const ownWindow=Object.prototype.hasOwnProperty.call(b,'heritageWindow'),win=b.heritageWindow;
   b.heritageWindow=function(x,y,z,ww,hh,r=0,...rest){
    if(Math.abs(x)>1e-8||Math.abs(y-2)>1e-8||r!==0||Math.abs(z-(d*.36/2+.022))>1e-6)return win.call(this,x,y,z,ww,hh,r,...rest);
    const ownBox=Object.prototype.hasOwnProperty.call(this,'box'),box=this.box;
    this.box=function(cx,cy,cz,sx,sy,sz,...args){const x0=cx-sx/2,x1=cx+sx/2,y0=cy-sy/2,y1=cy+sy/2,left=-.745,right=.745,bottom=.36-y,top=3.04-y;if(x1<=left||x0>=right||y1<=bottom||y0>=top)return box.call(this,cx,cy,cz,sx,sy,sz,...args);const part=(a,bb,c,e)=>{if(bb-a>1e-7&&e-c>1e-7)box.call(this,(a+bb)/2,(c+e)/2,cz,bb-a,e-c,sz,...args);};part(x0,Math.min(x1,left),y0,y1);part(Math.max(x0,right),x1,y0,y1);const a=Math.max(x0,left),e=Math.min(x1,right);part(a,e,y0,Math.min(y1,bottom));part(a,e,Math.max(y0,top),y1);};
    try{return win.call(this,x,y,z,ww,hh,r,...rest);}finally{if(ownBox)this.box=box;else delete this.box;}
   };
   let result;try{result=base.call(this,b,f,add);}finally{b.e.add=previous;if(ownWindow)b.heritageWindow=win;else delete b.heritageWindow;}
   if(result.source!==863||observed.length!==1)return result;
   const root=M.multiply(observed[0],M.inverse(sourceSlab)),emit=(key,g,m,color,mat,part)=>b.e.add(key,g,M.multiply(root,m),color,[mat,804,0,part]),box=(key,x,y,z,sx,sy,sz,color,mat,part)=>emit(key,G.box(),M.transform([x,y,z],[sx,sy,sz],0),color,mat,part);
   box('building804-veranda-plinth',-w*.07,.245/2,vz,w*.61,.245,1.43,'#b3b4a9',10,.25);
   const left=w*.235,right=w*.31+.20;box('building804-veranda-plinth',(left+right)/2,.455/2,vz,right-left,.455,1.43,'#b3b4a9',10,.25);
   const half=w*.38+.18,z0=front+.485,z1=front+1.32,y0=3.81,y1=3.45,thick=.045,roof=new G.Geometry(),edge=new G.Geometry();
   roof.quad([-half,y0,z0],[-half,y1,z1],[half,y1,z1],[half,y0,z0]);emit('building804-veranda-roof',roof,M.identity(),'#666c64',19,1.8);
   edge.quad([-half,y0-thick,z0],[half,y0-thick,z0],[half,y1-thick,z1],[-half,y1-thick,z1]);
   for(const x of[-half,half]){const face=[[x,y0,z0],[x,y1,z1],[x,y1-thick,z1],[x,y0-thick,z0]];if(x<0)face.reverse();edge.quad(...face);}
   edge.quad([-half,y1-thick,z1],[half,y1-thick,z1],[half,y1,z1],[-half,y1,z1]);emit('building804-veranda-roof-edge',edge,M.identity(),'#596253',20,1.65);
   const tile=new G.Geometry();for(let j=0;j<8;j++){const a=Math.PI*j/8,c=Math.PI*(j+1)/8;tile.quad([Math.cos(a)*.5,Math.sin(a),-.5],[Math.cos(c)*.5,Math.sin(c),-.5],[Math.cos(c)*.5,Math.sin(c),.5],[Math.cos(a)*.5,Math.sin(a),.5]);}
   const slope=(y1-y0)/(z1-z0);
   for(let x=-half+.15;x<half-.1;x+=.245)for(let row=0;row<2;row++){const z=z1-.15-row*.28,y=y0+slope*(z-z0),m=M.transform([x,y,z],[.18,.055,.35],0);m[9]=slope*.35;emit('building804-veranda-eave-tile',tile,m,'#666c64',19,1.86);}
   return result;
  };
 })();

 // --- Building 802 ---
 (function(){
  const previous=A.render,C={brick:'#a4a49b',stone:'#b3b4a9',wood:'#683b32',trim:'#9b5848',roof:'#666c64',glass:'#5f716e'},H={floor:.42,eave:2.95,ridge:5.10},EPS=1e-8;
  const plane=poly=>{const a=poly[0],n=M.cross(M.sub(poly[1],a),M.sub(poly[2],a));return(x,z)=>a[1]-(n[0]*(x-a[0])+n[2]*(z-a[2]))/n[1];};
  function upperPieces(poly,other){const area=other.p.reduce((s,p,i)=>{const q=other.p[(i+1)%other.p.length];return s+p[0]*q[2]-q[0]*p[2];},0),sign=area>0?1:-1,tests=other.p.map((a,i)=>{const b=other.p[(i+1)%other.p.length];return p=>sign*((b[0]-a[0])*(p[2]-a[2])-(b[2]-a[2])*(p[0]-a[0]));});tests.push(p=>other.height(p[0],p[2])-p[1]-1e-7);let inside=poly;const outside=[];for(const fn of tests){const part=BK.clipFn(inside,fn,1,EPS);if(part.length>=3)outside.push(part);inside=BK.clipFn(inside,fn,-1,EPS);if(inside.length<3)break;}return outside;}
  const hip=(x0,x1,z0,z1,y,rise)=>{const mx=(x0+x1)/2,mz=(z0+z1)/2,r=Math.max(0,(x1-x0-(z1-z0))/2),a=[x0,y,z0],b=[x1,y,z0],c=[x1,y,z1],d=[x0,y,z1],l=[mx-r,y+rise,mz],h=[mx+r,y+rise,mz];return[[a,b,h,l],[b,c,h],[c,d,l,h],[d,a,l]];};
  function roofFacets(){const p=hip(-6.95,5.45,-6.2,4.15,H.eave,H.ridge-H.eave);p.push([[-6.15,H.eave,1.3],[-2.85,4.42,1.3],[-2.85,4.42,5.94],[-6.15,H.eave,5.94]],[[-2.85,4.42,1.3],[.45,H.eave,1.3],[.45,H.eave,5.94],[-2.85,4.42,5.94]]);p.push(...hip(.90,3.25,.40,2.95,4.15,.57));p.push(...hip(-.25,1.45,-4.65,-2.80,4.03,.46));return p.map(p=>({p,height:plane(p)}));}
  const baseHeight=(x,z)=>H.eave+(H.ridge-H.eave)*Math.max(0,Math.min((x+6.95)/5.175,(5.45-x)/5.175,(z+6.2)/5.175,(4.15-z)/5.175));
  const FACETS=roofFacets();
  const roofAt=(x,z)=>{let y=-Infinity;for(const f of FACETS){const signs=f.p.map((a,i)=>{const b=f.p[(i+1)%f.p.length];return(b[0]-a[0])*(z-a[2])-(b[2]-a[2])*(x-a[0]);});if(signs.every(t=>t>=-1e-7)||signs.every(t=>t<=1e-7))y=Math.max(y,f.height(x,z));}return y;};
  function roofBand(b,a,c,base,key){
   const cuts=[0,1],dx=c[0]-a[0],dz=c[1]-a[1];
   for(const f of FACETS)for(let i=0;i<f.p.length;i++){const p=f.p[i],q=f.p[(i+1)%f.p.length],ex=q[0]-p[0],ez=q[2]-p[2],den=dx*ez-dz*ex;if(Math.abs(den)<EPS)continue;const t=((p[0]-a[0])*ez-(p[2]-a[1])*ex)/den,u=((p[0]-a[0])*dz-(p[2]-a[1])*dx)/den;if(t>EPS&&t<1-EPS&&u>=-EPS&&u<=1+EPS)cuts.push(t);}
   for(let i=0;i<FACETS.length;i++)for(let j=0;j<i;j++){const da=FACETS[i].height(...a)-FACETS[j].height(...a),dc=FACETS[i].height(...c)-FACETS[j].height(...c),t=da/(da-dc);if(t>EPS&&t<1-EPS)cuts.push(t);}
   cuts.sort((a,b)=>a-b);const g=new G.Geometry();
   for(let i=1;i<cuts.length;i++){const l=cuts[i-1],h=cuts[i];if(h-l<1e-7)continue;const p=[a[0]+dx*l,a[1]+dz*l],q=[a[0]+dx*h,a[1]+dz*h],bp=typeof base==='function'?base(...p):base,bq=typeof base==='function'?base(...q):base,yp=Math.max(bp,roofAt(...p)),yq=Math.max(bq,roofAt(...q));if(!Number.isFinite(yp+yq)||Math.max(yp-bp,yq-bq)<1e-6)continue;const pts=[[p[0],bp,p[1]],[q[0],bq,q[1]],[q[0],yq,q[1]],[p[0],yp,p[1]]];for(const ids of[[0,1,2],[0,2,3]]){const t=ids.map(k=>pts[k]);if(Math.hypot(...M.cross(M.sub(t[1],t[0]),M.sub(t[2],t[0])))>1e-8)g.tri(...t,t.map(v=>[v[0]+v[2],v[1]]));}}
   b.mesh(key,g,0,0,0,1,1,1,C.brick,18,1.85);
  }
  function roofMesh(facets){
   const geo=new G.Geometry(),emit=points=>{const t=points.map(p=>p.map(Math.fround));if(Math.hypot(...M.cross(M.sub(t[1],t[0]),M.sub(t[2],t[0])))>1e-10)geo.tri(...t,t.map(p=>[p[0],p[2]]));};
   const tri=(a,b,c)=>{if(M.cross(M.sub(b,a),M.sub(c,a))[1]<0)[b,c]=[c,b];const len=Math.max(Math.hypot(...M.sub(b,a)),Math.hypot(...M.sub(c,a)),Math.hypot(...M.sub(c,b))),n=Math.max(1,Math.ceil(len/.42)),point=(i,j)=>a.map((v,k)=>v+(b[k]-v)*i/n+(c[k]-v)*j/n);for(let i=0;i<n;i++)for(let j=0;j<n-i;j++){emit([point(i,j),point(i+1,j),point(i,j+1)]);if(j<n-i-1)emit([point(i+1,j),point(i+1,j+1),point(i,j+1)]);}};
   for(let i=0;i<facets.length;i++){let ps=[facets[i].p];for(let j=0;j<facets.length;j++)if(i!==j)ps=ps.flatMap(p=>upperPieces(p,facets[j]));for(const p of ps)for(let k=1;k<p.length-1;k++)if(Math.hypot(...M.cross(M.sub(p[k],p[0]),M.sub(p[k+1],p[0])))>1e-7)tri(p[0],p[k],p[k+1]);}
   return geo;
  }
  const win=(b,x,low,high,w,lights=2)=>{const h=high-low,y=(high+low)/2;b.box(x,y,-.008,w-.10,h-.10,.04,C.glass,5,.75);for(const s of[-1,1]){b.box(x+s*(w/2-.045),y,.04,.09,h,.11,C.wood,20,.9);b.box(x,y+s*(h/2-.045),.04,w,.09,.11,C.wood,20,.9);}for(let i=1;i<lights;i++)b.box(x-w/2+w*i/lights,y,.065,.048,h-.1,.08,C.trim,20,.95);for(const yy of[low+h*.34,low+h*.70])b.box(x,yy,.065,w-.12,.045,.08,C.trim,20,.95);b.box(x,low-.065,.04,w+.20,.13,.25,C.stone,10,.92);};
  const wall=(b,a,c,openings=[],bottom=H.floor,top=H.eave)=>{const len=Math.hypot(c[0]-a[0],c[1]-a[1]);[a,c]=[c,a];openings=openings.map(o=>({...o,x:len-o.x}));roofBand(b,a,c,top,'802-wall-roof-band-'+a.join(',')+'-'+c.join(','));b.local(a[0],0,a[1],-Math.atan2(c[1]-a[1],c[0]-a[0]),()=>{const cuts=[0,len,...openings.flatMap(o=>[o.x-o.w/2,o.x+o.w/2])].sort((a,b)=>a-b);for(let i=1;i<cuts.length;i++){const lo=cuts[i-1],hi=cuts[i],mid=(lo+hi)/2;if(hi-lo<EPS)continue;let low=bottom;for(const o of[...openings.filter(o=>mid>o.x-o.w/2&&mid<o.x+o.w/2).sort((a,b)=>a.low-b.low),{low:top,high:top}]){if(o.low>low)b.box(mid,(low+o.low)/2,-.12,hi-lo,o.low-low,.24,C.brick,18,.6);low=Math.max(low,o.high);}}for(const o of openings)if(!o.door)win(b,o.x,o.low,o.high,o.w,o.lights||2);b.box(len/2,top-.06,.015,len,.13,.17,C.wood,20,1.9);});};
  const dormer=(b,x0,x1,z0,z1,top,front)=>{
   const edges=[[[x0,z0],[x1,z0]],[[x1,z0],[x1,z1]],[[x1,z1],[x0,z1]],[[x0,z1],[x0,z0]]],fi=front?2:0;
   for(let j=0;j<4;j++)if(j!==fi)roofBand(b,edges[j][1],edges[j][0],(x,z)=>baseHeight(x,z)-.015,'802-dormer-cheek-'+front+'-'+j);
   const z=front?z1:z0,r=front?0:Math.PI,x=(x0+x1)/2,w=x1-x0,low=Math.max(baseHeight(x0,z),baseHeight(x1,z))-.015,bottom=Math.max(low,top-.74),g=new G.Geometry(),a=edges[fi][1],c=edges[fi][0],n=Math.ceil(w/.12);
   for(let i=0;i<n;i++){const p=[a[0]+(c[0]-a[0])*i/n,z],q=[a[0]+(c[0]-a[0])*(i+1)/n,z];g.quad([p[0],Math.min(bottom,baseHeight(...p)-.015),z],[q[0],Math.min(bottom,baseHeight(...q)-.015),z],[q[0],bottom,z],[p[0],bottom,z]);}
   b.mesh('802-dormer-front-base-'+front,g,0,0,0,1,1,1,C.brick,18,2);roofBand(b,a,c,top,'802-dormer-front-roof-band-'+front);
   b.local(x,0,z,r,()=>{b.box(0,top-.075,-.12,w,.15,.24,C.brick,18,2);for(const s of[-1,1])b.box(s*(w/2-.09),(bottom+top)/2,-.12,.18,top-bottom,.24,C.brick,18,2);win(b,0,bottom+.06,top-.12,w-.36,front?3:2);});
  };
  function house(b){
   b.id=802;const front=3.65,bay=5.65,w=(x,w=1.38)=>({x,w,low:.90,high:2.48});
   b.box(-.75,.23,-1.025,11.4,.46,9.35,C.stone,10,.12);b.box(-2.85,.23,4.65,5.8,.46,2.0,C.stone,10,.12);
   wall(b,[-6.45,-5.70],[4.95,-5.70],[w(2.1),w(5.7),w(9.3)]);wall(b,[4.95,-5.70],[4.95,front],[w(2.0),w(5.0),w(7.8)]);
   wall(b,[4.95,front],[.05,front],[w(1.25,1.80),{x:3.65,w:1.24,low:H.floor,high:2.54,door:true}]);
   wall(b,[.05,front],[.05,bay],[]);wall(b,[.05,bay],[-5.75,bay],[{x:2.9,w:4.65,low:1.00,high:2.50,lights:5}]);
   wall(b,[-5.75,bay],[-5.75,front],[]);wall(b,[-5.75,front],[-6.45,front],[]);wall(b,[-6.45,front],[-6.45,-5.70],[w(2.0),w(5.0),w(7.8)]);
   const entryX=1.30;b.box(entryX,1.46,front-.42,1.10,2.04,.075,'#343b37',20,.8);
   for(const s of[-1,1])b.box(entryX+s*.67,1.49,front-.19,.10,2.14,.48,C.wood,20,.9);b.box(entryX,2.54,front-.19,1.44,.10,.48,C.wood,20,.9);
   b.box(entryX,.39,4.00,1.60,.12,.72,C.stone,10,.2);b.box(entryX,.27,4.53,1.72,.30,.38,C.stone,10,.2);b.box(entryX,.14,4.91,1.88,.28,.38,C.stone,10,.2);
   b.heritagePlaque('65',2.20,2.25,front+.03,.32,.28);
   const facets=roofFacets();b.mesh('802-registered-roof',roofMesh(facets),0,0,0,1,1,1,C.roof,19,2);
   dormer(b,1.08,3.07,.58,2.77,4.15,true);dormer(b,-.09,1.29,-4.49,-2.96,4.03,false);
   const tile=b.geo('802-eave-roll',()=>{const t=new G.Geometry();for(let i=0;i<8;i++){const a=i*Math.PI/8,c=(i+1)*Math.PI/8;t.quad([Math.cos(a)*.075,Math.sin(a)*.035,-.14],[Math.cos(c)*.075,Math.sin(c)*.035,-.14],[Math.cos(c)*.075,Math.sin(c)*.035,.14],[Math.cos(a)*.075,Math.sin(a)*.035,.14]);}return t;});
   for(const [x0,x1,z]of[[-6.95,5.45,-6.2],[.45,5.45,4.15]]){b.box((x0+x1)/2,H.eave-.07,z,x1-x0,.14,.14,C.wood,20,1.9);for(let x=x0+.14;x<x1-.10;x+=.24)b.mesh('802-eave-roll',tile,x,H.eave+.014,z,1,1,1,C.roof,19,2.06);}
   for(const x of[-6.95,5.45])b.box(x,H.eave-.07,-1.025,.14,.14,10.35,C.wood,20,1.9);
   b.beam([-6.15,H.eave,5.94],[-2.85,4.42,5.94],.055,C.wood,20,1.98);b.beam([-2.85,4.42,5.94],[.45,H.eave,5.94],.055,C.wood,20,1.98);
   b.beam([-2.85,4.44,1.3],[-2.85,4.44,5.94],.045,C.roof,19,2.1);b.beam([-1.775,H.ridge+.018,-1.025],[.275,H.ridge+.018,-1.025],.065,C.roof,19,2.1);
   for(const x of[-6.36,4.86])b.heritageDrain(x,.42,3.58,2.45);
   return facets;
  }
  A.render=function(b,f,add){if(f.properties.pickId!==802||f.properties.id!=='manual/yannan-65')return previous.call(this,b,f,add);const fr=Adapter.frame(f.geometry),prior=b.id;b.id=802;try{b.local(fr.centre[0],0,fr.centre[1],fr.r,()=>house(b));}finally{b.id=prior;}return{id:f.properties.id,strategy:'yannan65-registered-historical',frame:fr,height:5.183,fitted:true,photoEpoch:'2022-2024',currentRestorationUnverified:true};};
  Y.Building802Details={house,roofFacets,roofMesh,baseHeight,roofAt,H};
 })();

 // --- Yannan 803 ---
 (function(){
  const previous=A.render;
  function gable(original,roofDepth,wallDepth,rise,left){
   const out=new G.Geometry();out.v.push(...original.v);
   for(const [lo,hi]of[[-.5,0],[0,.5]]){const lower=z=>[0,1-2*Math.abs(z),z],upper=z=>[0,.09/rise+1-2*Math.abs(z)*wallDepth/roofDepth,z],points=[lower(lo),lower(hi),upper(hi),upper(lo)],uv=points.map(p=>[p[2]+.5,p[1]]);if(!left){points.reverse();uv.reverse();}out.tri(points[0],points[1],points[2],[uv[0],uv[1],uv[2]]);out.tri(points[0],points[2],points[3],[uv[0],uv[2],uv[3]]);}
   return out;
  }
  function trimBox(original,cut,side){
   const out=new G.Geometry();
   for(let i=0;i<original.v.length;i+=24){const input=[0,8,16].map(k=>original.v.slice(i+k,i+k+8)),poly=[];for(let j=0;j<3;j++){const p=input[j],q=input[(j+1)%3],dp=side*(p[0]-cut),dq=side*(q[0]-cut);if(dp>=0)poly.push(p);if((dp>=0)!==(dq>=0)){const t=dp/(dp-dq);poly.push(p.map((v,k)=>v+(q[k]-v)*t));}}for(let j=1;j<poly.length-1;j++)for(const v of[poly[0],poly[j],poly[j+1]])out.v.push(...v);}
   if(cut>-.5&&cut<.5){const points=[[cut,-.5,-.5],[cut,-.5,.5],[cut,.5,.5],[cut,.5,-.5]];if(side<0)points.reverse();const uv=points.map(p=>[p[2]+.5,p[1]+.5]);out.tri(...points.slice(0,3),uv.slice(0,3));out.tri(points[0],points[2],points[3],[uv[0],uv[2],uv[3]]);}
   return out;
  }
  function closeBodyCuts(b,f,result,records){
   const bb=[Infinity,Infinity,Infinity,-Infinity,-Infinity,-Infinity];
   for(const rec of records){const local=[Infinity,Infinity,Infinity,-Infinity,-Infinity,-Infinity];for(let i=0;i<rec.g.v.length;i+=8)for(let j=0;j<3;j++){local[j]=Math.min(local[j],rec.g.v[i+j]);local[j+3]=Math.max(local[j+3],rec.g.v[i+j]);}const corners=[];for(const x of[local[0],local[3]])for(const y of[local[1],local[4]])for(const z of[local[2],local[5]])corners.push(M.apply(rec.m,[x,y,z,1]));if(Math.max(...corners.map(v=>v[1]))<Math.min(4,Math.max(1.3,f.properties.height*.08)))continue;for(const v of corners)for(let j=0;j<3;j++){bb[j]=Math.min(bb[j],v[j]);bb[j+3]=Math.max(bb[j+3],v[j]);}}
   const root=M.multiply(M.transform([result.frame.centre[0],0,result.frame.centre[1]],result.scale,result.frame.r),M.transform([-(bb[0]+bb[3])/2,0,-(bb[2]+bb[5])/2],[1,1,1],0));
   records.filter(r=>r.k==='box'&&r.p[0]===18&&r.p[3]===.6).forEach((rec,index)=>{
    const m=M.multiply(root,rec.m),inv=M.inverse(m);
    const cap=addRoomCutCap(b,f,inv,m,-.5,.5,-.5,.5,-.5,.5,(g,pts,ex,ez,len,du,dv)=>{
     const span=Math.hypot(du,dv),uv=[[0,0],[span,0],[span,1],[0,1]];
     if(F.inside([(pts[0][0]+pts[1][0])/2-ez/len*.003,(pts[0][2]+pts[1][2])/2+ex/len*.003],f.geometry)){pts.reverse();uv.reverse();}
     g.tri(pts[0],pts[1],pts[2],uv.slice(0,3));g.tri(pts[0],pts[2],pts[3],[uv[0],uv[2],uv[3]]);
    });
    if(cap.v.length){const origin=[Math.fround(result.frame.centre[0]),0,Math.fround(Math.floor(result.frame.centre[1]/.24)*.24)];for(let i=0;i<cap.v.length;i+=8){cap.v[i]-=origin[0];cap.v[i+2]-=origin[2];}b.e.add('yannan803-room-cut-'+index,cap,M.transform(origin,[1,1,1],0),rec.c,[rec.p[0],803,0,rec.p[3]],rec.uv);}
   });
  }
  A.render=function(b,f,add){
   if(f.properties.pickId!==803||f.properties.id!=='manual/yannan-64')return previous.call(this,b,f,add);
   const oldRoof=b.heritageRoof,own=Object.hasOwn(b,'heritageRoof');
   b.heritageRoof=function(x,y,z,w,d,h,...rest){const oldMesh=this.mesh,meshOwn=Object.hasOwn(this,'mesh');this.mesh=function(k,g,xx,yy,zz,sx,sy,sz,...args){if(k==='heritage-gable-wall'){const left=xx<0;g=gable(g,d,sz,h,left);k='yannan803-gable-joint-'+(left?'west':'east')+'-'+d+'-'+h;}return oldMesh.call(this,k,g,xx,yy,zz,sx,sy,sz,...args);};try{return oldRoof.call(this,x,y,z,w,d,h,...rest);}finally{if(meshOwn)this.mesh=oldMesh;else delete this.mesh;}};
   const oldWindow=b.heritageWindow,windowOwn=Object.hasOwn(b,'heritageWindow');
   b.heritageWindow=function(x,y,z,w,h,r=0,...rest){if(r!==0||z<0||Math.abs(x)>2)return oldWindow.call(this,x,y,z,w,h,r,...rest);const oldMesh=this.mesh,meshOwn=Object.hasOwn(this,'mesh');this.mesh=function(k,g,xx,yy,zz,sx,sy,sz,...args){const centre=this.world([xx,yy,zz]),side=x<0?-1:1,cut=(side*.745-centre[0])/sx;if(k==='box'&&side*(centre[0]-side*sx/2)<.745){g=trimBox(g,cut,side);if(!g.v.length)return;k='yannan803-window-trim-'+side+'-'+cut;}return oldMesh.call(this,k,g,xx,yy,zz,sx,sy,sz,...args);};try{return oldWindow.call(this,x,y,z,w,h,r,...rest);}finally{if(meshOwn)this.mesh=oldMesh;else delete this.mesh;}};
   const oldRender=Adapter.render,records=[];
   Adapter.render=function(builder,feature,method,source,options){
    const wrapped=(bb,p,w,d)=>{const emit=bb.e.add;bb.e.add=function(k,g,m,c,params,uv){records.push({k,g,m:Array.from(m),c,p:Array.from(params),uv});return emit.call(this,k,g,m,c,params,uv);};try{return typeof method==='function'?method(bb,p,w,d):bb[method](p,w,d);}finally{bb.e.add=emit;}};
    return oldRender.call(this,builder,feature,wrapped,source,options);
   };
   try{const result=previous.call(this,b,f,add);closeBodyCuts(b,f,result,records);return result;}finally{Adapter.render=oldRender;if(windowOwn)b.heritageWindow=oldWindow;else delete b.heritageWindow;if(own)b.heritageRoof=oldRoof;else delete b.heritageRoof;}
  };
  Y.Yannan803Details={gable};
 })();

 installCanopy(492,'way/1101754970','128-east-west-roof-bands','128-east-west-roof-ends','492','Canopy492');

 // --- Football 488 ---
 (function(){
  const prior=Y.Sports32.render,ID='way/1101754966',WIDTH=.13;
  function halfway(f){
   const center=f.properties.centre,ring=f.geometry.coordinates[0].map(p=>[center[0]+(p[0]-center[0])*.92,center[1]+(p[1]-center[1])*.92]),edges=ring.slice(1).map((p,i)=>({i,a:ring[i],b:p,length:Math.hypot(p[0]-ring[i][0],p[1]-ring[i][1])})),long=edges.slice().sort((a,b)=>b.length-a.length).slice(0,2),mid=e=>e.a.map((x,i)=>(x+e.b[i])/2),a=mid(long[0]),b=mid(long[1]),delta=b.map((x,i)=>x-a[i]),length=Math.hypot(...delta),d=delta.map(x=>x/length),n=[-d[1],d[0]],point=(t,s)=>[a[0]+d[0]*t+n[0]*s,a[1]+d[1]*t+n[1]*s];
   let poly=[point(-1,-WIDTH/2),point(length+1,-WIDTH/2),point(length+1,WIDTH/2),point(-1,WIDTH/2)];
   const v=G.ribbon(ring,WIDTH,.23,false).v;
   for(const e of edges){
    const at=k=>[v[e.i*48+k],v[e.i*48+k+2]],pairs=[[at(0),at(8)],[at(40),at(16)]],dist=pair=>Math.hypot((pair[0][0]+pair[1][0])/2-center[0],(pair[0][1]+pair[1][1])/2-center[1]);
    const [p,q]=dist(pairs[0])<dist(pairs[1])?pairs[0]:pairs[1],cross=r=>(q[0]-p[0])*(r[1]-p[1])-(q[1]-p[1])*(r[0]-p[0]),sign=Math.sign(cross(center));
    poly=BK.clipFn(poly,r=>sign*cross(r),-1,0);
   }
   const out=new G.Geometry();for(let i=1;i<poly.length-1;i++){const ps=[poly[0],poly[i],poly[i+1]].map(p=>[p[0],.23,p[1]]);if(M.cross(M.sub(ps[1],ps[0]),M.sub(ps[2],ps[0]))[1]<0)ps.reverse();out.tri(...ps);}return out;
  }
  Y.Sports32.render=function(b,f){const result=prior.call(this,b,f);if(f.properties.id!==ID||f.properties.pickId!==488)return result;if(result)throw Error('488 acquired a new court layout; review halfway integration');b.e.add('football488-halfway-line',halfway(f),M.identity(),'#e8e9d7',[10,488,0,0]);return result;};
  Y.Football488={halfway};
 })();

 // --- Building 1108, Bell 1109, Statues 1111/1112/1113/1114/1115/1116/1117/1118 & Changchun 853/855/856/868 ---
 const TAU=2*Math.PI,P=Y.Builder.prototype,H31=Y.Heritage31;
 function serifPlaque(b,bagKey,prefix,color,z,lines){
  const bag=b[bagKey]??=new Map(),ctx=b.ctx,family='"Songti SC","Noto Serif CJK SC","Times New Roman",serif';
  for(const [text,x,y,w,h]of lines){const key=prefix+text;let e=bag.get(key);
   if(!e){const k=b.nSigns++,px=k%8*512,py=Math.floor(k/8)*128;ctx.save();ctx.clearRect(px,py,512,128);ctx.beginPath();ctx.rect(px+8,py+8,496,112);ctx.clip();ctx.textAlign='left';ctx.textBaseline='alphabetic';ctx.font='400 80px '+family;let m=ctx.measureText(text),sz=Math.min(80,80*448/Math.max(m.width,1));ctx.font='400 '+sz+'px '+family;m=ctx.measureText(text);const lf=m.actualBoundingBoxLeft??0,rt=m.actualBoundingBoxRight??m.width,as=m.actualBoundingBoxAscent??sz*.8,ds=m.actualBoundingBoxDescent??sz*.2,iw=lf+rt,ih=as+ds;ctx.fillStyle=color;ctx.fillText(text,px+(512-iw)/2+lf,py+(128-ih)/2+as);ctx.restore();const pad=8,l=(512-iw)/2-pad,t=(128-ih)/2-pad,cw=iw+2*pad,ch=ih+2*pad;e={uv:[(px+l)/4096,1-(py+t+ch)/4096,cw/4096,ch/4096],w:w*cw/iw,h:h*ch/ih,ink:[iw,ih],cell:[px,py],crop:[l,t,cw,ch]};bag.set(key,e);b.signs.set(key,e.uv);}
   b.mesh('plane',b.geo('plane',G.plane),x,y,z,e.w,e.h,1,'#ffffff',8,.85,0,e.uv);
  }
 }
 for(const [pick,id,fl]of[[853,'way/849765886',6],[868,'way/849765885',6]]){const prev=A.render;A.render=function(b,f,add){return f.properties.pickId===pick&&f.properties.id===id?prev.call(this,b,{...f,properties:{...f.properties,floors:fl}},add):prev.call(this,b,f,add);};}
 {const prev=H31.render;
  function soffitClosure(roof,slab,root){const inv=M.inverse(root),rm=M.multiply(inv,roof.m),sm=M.multiply(inv,slab.m),x=sm[12],z=sm[14],hx=Math.hypot(sm[0],sm[1],sm[2])/2,hz=Math.hypot(sm[8],sm[9],sm[10])/2,base=sm[13]+Math.hypot(sm[4],sm[5],sm[6])/2-.002,geo=new G.Geometry(),seen=new Set(),ring=[[x-hx,z-hz],[x+hx,z-hz],[x+hx,z+hz],[x-hx,z+hz],[x-hx,z-hz]];
   for(let i=0;i<roof.g.v.length;i+=24){const vs=[0,8,16].map(k=>M.apply(rm,[...roof.g.v.slice(i+k,i+k+3),1]).slice(0,3));for(let j=1;j<ring.length;j++){const a=ring[j-1],b=ring[j],dx=b[0]-a[0],dz=b[1]-a[1],ll=dx*dx+dz*dz,side=p=>dx*(p[2]-a[1])-dz*(p[0]-a[0]),hits=[];for(let k=0;k<3;k++){const p=vs[k],q=vs[(k+1)%3],dp=side(p),dq=side(q);if(Math.abs(dp)<1e-7)hits.push(p);if(dp*dq<-1e-14){const t=dp/(dp-dq);hits.push(p.map((v,n)=>v+(q[n]-v)*t));}}const ord=hits.map(p=>({p,t:((p[0]-a[0])*dx+(p[2]-a[1])*dz)/ll})).sort((a,b)=>a.t-b.t);if(ord.length<2)continue;const lo=ord[0],hi=ord.at(-1),s=Math.max(0,lo.t),e=Math.min(1,hi.t);if(e-s<1e-8)continue;const at=t=>[a[0]+dx*t,lo.p[1]+(hi.p[1]-lo.p[1])*(t-lo.t)/(hi.t-lo.t),a[1]+dz*t],p=at(s),q=at(e),key=[p,q].map(p=>p.map(v=>v.toFixed(6)).join(',')).sort().join('|');if(seen.has(key))continue;seen.add(key);if(Math.min(p[1],q[1])<=base)continue;const ps=[[q[0],base,q[2]],[p[0],base,p[2]],p,q];for(const ids of[[0,1,2],[0,2,3]]){const t=ids.map(k=>ps[k].map((v,n)=>Math.fround(v-sm[12+n])));if(Math.hypot(...M.cross(M.sub(t[1],t[0]),M.sub(t[2],t[0])))>=1e-9)geo.tri(...t,t.map(v=>[Math.abs(dx)>Math.abs(dz)?v[0]:v[2],v[1]]));}}}
   return{geo,centre:[sm[12],sm[13],sm[14]],ring,base};
  }
  H31.render=function(b,f){if(f.properties.pickId!==1108||f.properties.id!=='heritage/temple-gate')return prev.call(this,b,f);const method=b.lakeTempleGate,owned=Object.hasOwn(b,'lakeTempleGate');
   b.lakeTempleGate=function(p,w,d){const add=this.e.add,root=M.transform([...this.origin],[1,1,1],this.rotation);let roof,slab;this.e.add=function(k,g,m,c,a,uv){if(k==='v9-roof-hipgable')roof={g,m:Array.from(m)};if(k==='box'&&c==='#464b46'&&a[0]===20)slab={g,m:Array.from(m),c};return add.call(this,k,g,m,c,a,uv);};try{method.call(this,p,w,d);}finally{this.e.add=add;}
    if(roof&&slab){const seal=soffitClosure(roof,slab,root);if(seal.geo.v.length)this.mesh('1108-original-roof-soffit-contact',seal.geo,...seal.centre,1,1,1,slab.c,20,1.92);}
    const rim='#c7c5b5',g=new G.Geometry(),edge=w/2-.205,lower=1.15,upper=4.425,cut=.36;
    for(const s of[-1,1])for(const uc of[false,true]){const y=uc?upper:lower,dy=uc?-cut:cut,ps=[[s*edge,y,d/2+.071],[s*(edge-cut),y,d/2+.071],[s*edge,y+dy,d/2+.071]];if(M.cross(M.sub(ps[1],ps[0]),M.sub(ps[2],ps[0]))[2]<0)ps.reverse();g.tri(...ps,ps.map(p=>[p[0],p[1]]));}
    this.mesh('1108-pale-chamfer-corners',g,0,0,0,1,1,1,rim,10,.67);for(const s of[-1,1])for(const[lo,hi]of[[1.14,1.575],[4.225,4.425]])this.box(s*(w/2-.115),(lo+hi)/2,d/2+.02,.18,hi-lo,.10,rim,10,.66);for(const edge of[-1,1])this.box(w/2+.012,2.7825,edge*(d/2-.10),.10,3.285,.20,rim,10,.66);
   };try{return prev.call(this,b,f);}finally{if(owned)b.lakeTempleGate=method;else delete b.lakeTempleGate;}
  };Y.Building1108Details={soffitClosure};
 }
 {const prev=H31.render,tube=(g,pts,r,n=5)=>{const rings=[],normals=[];for(let i=0;i<pts.length;i++){const d=M.norm(M.sub(pts[Math.min(pts.length-1,i+1)],pts[Math.max(0,i-1)])),s=M.norm(M.cross(d,Math.abs(d[1])>.95?[1,0,0]:[0,1,0])),v=M.cross(d,s),nn=Array.from({length:n},(_,j)=>M.add(M.mul(s,Math.cos(j*TAU/n)),M.mul(v,Math.sin(j*TAU/n))));normals.push(nn);rings.push(nn.map(q=>M.add(pts[i],M.mul(q,r))));}for(let i=1;i<rings.length;i++)for(let j=0;j<n;j++){const k=(j+1)%n;g.tri(rings[i-1][j],rings[i-1][k],rings[i][k],undefined,[normals[i-1][j],normals[i-1][k],normals[i][k]]);g.tri(rings[i-1][j],rings[i][k],rings[i][j],undefined,[normals[i-1][j],normals[i][k],normals[i][j]]);}return g;};
  function fittedRelief(shell){const g=new G.Geometry(),tris=[];for(let i=0;i<shell.v.length;i+=24){const a=shell.v.slice(i,i+3),b=shell.v.slice(i+8,i+11),c=shell.v.slice(i+16,i+19);tris.push({a,e:M.sub(b,a),f:M.sub(c,a)});}
   const pt=(a,y)=>{const cs=Math.cos(a),sn=Math.sin(a),o=[2*cs,y,2*sn],d=[-cs,0,-sn];let near=Infinity;for(const t of tris){const h=M.cross(d,t.f),det=M.dot(t.e,h);if(Math.abs(det)<1e-10)continue;const s=M.sub(o,t.a),u=M.dot(s,h)/det;if(u<-1e-8||u>1+1e-8)continue;const q=M.cross(s,t.e),v=M.dot(d,q)/det;if(v<-1e-8||u+v>1+1e-8)continue;const n=M.dot(t.f,q)/det;if(n>0&&n<near)near=n;}if(!Number.isFinite(near))throw Error('Bell1109 relief misses original shell');const r=2-near+.006;return[r*cs,y,r*sn];};
   for(const y of[.38,.65,1.53,1.73,1.89])tube(g,Array.from({length:129},(_,j)=>pt(j*TAU/128,y)),.012);for(let i=0;i<12;i++)for(const s of[-1,1])tube(g,Array.from({length:20},(_,j)=>{const t=j/19;return pt(i*TAU/12+s*(.035+.09*Math.sin(t*8)),.78+t*.68);}),.010);return g;
  }
  H31.render=function(b,f){if(f.properties.pickId!==1109||f.properties.id!=='heritage/bell-pavilion')return prev.call(this,b,f);const orig=b.e.add;let shell;b.e.add=function(k,g,m,c,p,uv){if(k==='v10-hollow-bell')shell=g;if(k==='v10-bell-relief'&&shell)g=b.geo('bell1109-fitted-relief',()=>fittedRelief(shell));return orig.call(this,k==='v10-bell-relief'?'bell1109-fitted-relief':k,g,m,c,p,uv);};try{return prev.call(this,b,f);}finally{b.e.add=orig;}};Y.Bell1109={fittedRelief};
 }
 {const orig=H31.render;H31.render=function(b,f){if(f.properties.pickId!==1111||f.properties.id!=='node/2773008893')return orig.call(this,b,f);const prior=b.liDazhao33,own=Object.hasOwn(b,'liDazhao33');b.liDazhao33=function(){const beam=this.beam,ownB=Object.hasOwn(this,'beam');this.beam=function(a,b,r){if(r===.027&&Math.abs(a[0])===.17&&a[1]===.60&&a[2]===.13&&b[0]===Math.sign(a[0])*.12&&b[1]===.48&&b[2]===.17)return;return beam.apply(this,arguments);};let res;try{res=prior.apply(this,arguments);}finally{if(ownB)this.beam=beam;else delete this.beam;}const key='li1111-standing-collar',geo=this.geo(key,()=>{const g=new G.Geometry(),N=64,st=Math.PI/2+.10,en=Math.PI/2+TAU-.10,pt=(a,up,inn)=>[(inn?.166:.184)*Math.cos(a),up?.661-.052*Math.max(0,Math.sin(a)):.485,(inn?.141:.160)*Math.sin(a)];for(let i=0;i<N;i++){const a=st+(en-st)*i/N,c=st+(en-st)*(i+1)/N,A=pt(a,false,false),B=pt(c,false,false),C=pt(c,true,false),D=pt(a,true,false),E=pt(a,false,true),F=pt(c,false,true),H=pt(c,true,true),I=pt(a,true,true);g.quad(A,D,C,B).quad(E,F,H,I).quad(D,I,H,C).quad(A,B,F,E);if(i===0)g.quad(A,E,I,D);if(i===N-1)g.quad(B,C,H,F);}return g;});this.mesh(key,geo,0,1.9,0,1,1,1,'#68715b',10);return res;};try{return orig.call(this,b,f);}finally{if(own)b.liDazhao33=prior;else delete b.liDazhao33;}};
 }
 {const orig=P.cervantes33;P.cervantes33=function(){const res=orig.apply(this,arguments);if(this.id===1112){const key='statue1112-bronze-foot-contact';this.mesh(key,this.geo(key,()=>G.box()),0,1.205,0,.86,.024,.70,'#68715b',10);}return res;};}
 {const prev=P.cervantes33,interp=(rows,y)=>{let i=1;while(i<rows.length-1&&y>rows[i][0])i++;const a=rows[i-1],b=rows[i],t=Math.max(0,Math.min(1,(y-a[0])/(b[0]-a[0])));return a.map((x,k)=>x+(b[k]-x)*t);};
  const surf=(pt,rows,cols=40,dbl=false)=>{const g=new G.Geometry(),nm=(u,v)=>{const e=1e-5,du=M.sub(pt(Math.min(1,u+e),v),pt(Math.max(0,u-e),v)),dv=M.sub(pt(u,v+e),pt(u,v-e));return M.norm(M.cross(du,dv));};for(let j=0;j<rows;j++)for(let k=0;k<cols;k++){const u=j/rows,U=(j+1)/rows,v=k/cols,V=(k+1)/cols,a=pt(u,v),b=pt(U,v),c=pt(U,V),d=pt(u,V),na=nm(u,v),nb=nm(U,v),nc=nm(U,V),nd=nm(u,V);g.tri(a,b,c,undefined,[na,nb,nc]).tri(a,c,d,undefined,[na,nc,nd]);if(dbl)g.tri(d,c,b,undefined,[nd.map(x=>-x),nc.map(x=>-x),nb.map(x=>-x)]).tri(d,b,a,undefined,[nd.map(x=>-x),nb.map(x=>-x),na.map(x=>-x)]);}return g;};
  function garment(key){
   if(key==='cerv33-draped-cloak')return surf((u,v)=>{const a=-.15+v*(Math.PI+.30),hem=.77+.12*v+.06*Math.sin(3*Math.PI*v),sh=1.68+.06*Math.sin(Math.PI*v),r=.28+.29*Math.pow(1-u,.9),fd=.020*Math.sin(5*Math.PI*v+.3*u)*Math.pow(1-u,1.2);return[Math.cos(a)*(r+fd)-.19,hem+(sh-hem)*u,-Math.sin(a)*(.10+.20*(1-u))+fd+.07*u];},26,32,true);
   if(key==='cerv33-doublet-rounded')return surf((u,v)=>{const a=v*TAU,y=.84+u*.94,p=interp([[.84,.30,.18],[.98,.285,.18],[1.13,.205,.17],[1.40,.255,.205],[1.60,.31,.19],[1.73,.23,.16],[1.78,.17,.13]],y),hem=(.105*Math.abs(Math.cos(a))-.025*Math.max(0,Math.sin(a)))*Math.pow(1-u,8),fd=.006*Math.sin(4*a)*Math.sin(u*Math.PI)*Math.max(0,Math.sin(a));return[p[1]*Math.cos(a),y+hem,p[2]*Math.sin(a)+fd];},26);
   const leg=key.match(/^cerv34-leg-(-?1)$/);if(leg){const s=Number(leg[1]);return surf((u,v)=>{const a=v*TAU,y=.09+u*.94,p=interp([[.09,.087,.09,s*.17,.05],[.35,.095,.095,s*.15,.01],[.55,.110,.115,s*.145,0],[.62,.115,.12,s*.145,0],[.76,.181,.163,s*.15,0],[.89,.173,.17,s*.145,0],[1.03,.135,.14,s*.13,0]],y),fd=.011*Math.sin(a*7+.5*y)*Math.max(0,Math.sin(a))*Math.sin(Math.PI*Math.max(0,Math.min(1,(y-.60)/.43)));return[p[3]+(p[1]+fd)*Math.cos(a),y,p[4]+(p[2]+fd)*Math.sin(a)];},24);}
   const slv=key.match(/^cerv34-sleeve-(-?1)$/);return slv?surf((u,v)=>{const s=Number(slv[1]),a=v*TAU,y=1.12+u*.57,p=interp([[1.12,.125,.125,s*.43,.055],[1.22,.14,.15,s*.42,.035],[1.40,.15,.16,s*.35,.01],[1.58,.16,.17,s*.28,0],[1.69,.115,.13,s*.24,-.01]],y),fd=.014*Math.sin(a*5+u*5)*Math.sin(u*Math.PI)*Math.max(0,Math.sin(a));return[p[3]+(p[1]+fd)*Math.cos(a),y,p[4]+(p[2]+fd)*Math.sin(a)];},16):null;
  }
  P.cervantes33=function(){if(this.id!==1112)return prev.apply(this,arguments);const mesh=this.mesh;this.mesh=function(key,g,...a){if(key==='cerv33-draped-cloak'||key==='cerv33-doublet-rounded'||/^cerv34-(leg|sleeve)-(-?1)$/.test(key)){const rv=key+'-photo1112';return mesh.call(this,rv,this.geo(rv,()=>garment(key)),...a);}if(key==='sphereSmooth'&&a[0]===0&&a[2]===.18&&a[3]===.015&&a[4]===.017&&a[6]==='#66715b')a[2]=interp([[.84,.18],[.98,.18],[1.13,.17],[1.40,.205],[1.60,.19],[1.73,.16],[1.78,.13]],a[1])[1]+.010;return mesh.call(this,key,g,...a);};try{return prev.apply(this,arguments);}finally{this.mesh=mesh;}};
 }
 {const prior=P.democracyScience33,SCALE=(2.57-.26)/(560-116),anchor=[650,116],sphereX=(675-anchor[0])*SCALE;
  const Dleft=[[500,560],[483,474],[469,390],[463,313],[474,252],[497,218],[531,208],[566,234],[609,271],[648,306],[670,322],[630,326],[625,370],[602,414],[567,447],[525,529],[500,560]],Dright=[[557,557],[550,471],[535,402],[526,347],[527,293],[533,258],[545,239],[574,259],[613,303],[646,331],[655,334],[610,326],[606,365],[587,399],[546,422],[543,529],[557,557]];
  const Sleft=[[663,158],[680,206],[691,259],[696,311],[689,351],[665,385],[627,407],[577,432],[596,476],[644,517],[697,547],[750,558],[798,550],[842,533]],Sright=[[697,157],[722,203],[751,254],[774,307],[790,354],[795,400],[778,445],[752,472],[745,491],[758,513],[784,526],[810,528],[826,523],[837,524]],Sfold=[[662,156],[685,203],[706,254],[724,306],[739,356],[741,395],[729,425],[727,447],[743,486],[759,514],[785,530],[809,535],[827,529],[840,528]];
  const curve=(pts,t)=>{const s=t*(pts.length-1),i=Math.min(pts.length-2,Math.floor(s)),u=s-i,p=[-1,0,1,2].map(k=>pts[Math.max(0,Math.min(pts.length-1,i+k))]);return[0,1].map(k=>.5*(2*p[1][k]+(-p[0][k]+p[2][k])*u+(2*p[0][k]-5*p[1][k]+4*p[2][k]-p[3][k])*u*u+(-p[0][k]+3*p[1][k]-3*p[2][k]+p[3][k])*u*u*u));};
  function band(a,b,kind){const g=new G.Geometry(),N=160,W=12,dp=.025,at=(i,j,bk=false)=>{const t=i/N,u=j/W,p=curve(a,t),q=curve(b,t),x=p[0]+(q[0]-p[0])*u,y=p[1]+(q[1]-p[1])*u;if(kind==='d')return[(x-anchor[0])*SCALE,2.57+(anchor[1]-y)*SCALE,-.13+.10*Math.sin(Math.PI*t)-(bk?dp:0)];const fd=curve(Sfold,t),lf=j<=8,fr=lf?j/8:(j-8)/4,ed=lf?p:fd,en=lf?fd:q,wv=Math.sin(Math.PI*t),lt=.24*wv,ft=.04+.13*Math.sin(t*TAU),z=lf?ft+lt*fr:ft+lt*(1-fr)-.10*wv*fr,X=ed[0]+(en[0]-ed[0])*fr,Y=ed[1]+(en[1]-ed[1])*fr;return[(X-anchor[0])*SCALE,2.57+(anchor[1]-Y)*SCALE,z-(bk?dp:0)];};
   for(let i=0;i<N;i++)for(let j=0;j<W;j++)g.quad(at(i,j),at(i,j+1),at(i+1,j+1),at(i+1,j)).quad(at(i,j,true),at(i+1,j,true),at(i+1,j+1,true),at(i,j+1,true));for(let i=0;i<N;i++)g.quad(at(i,0),at(i+1,0),at(i+1,0,true),at(i,0,true)).quad(at(i,W),at(i,W,true),at(i+1,W,true),at(i+1,W));
   if(kind==='s'){for(let j=0;j<W;j++)g.quad(at(0,j),at(0,j,true),at(0,j+1,true),at(0,j+1)).quad(at(N,j),at(N,j+1),at(N,j+1,true),at(N,j,true));const ft=[(551-anchor[0])*SCALE,.26,-.12],rr=[ft[0],ft[1],ft[2]-dp],fr=N*7/13,to=N*11/13,st=[fr];for(let i=Math.ceil(fr);i<to;i++)st.push(i);st.push(to);for(let i=1;i<st.length;i++)g.tri(ft,at(st[i-1],0),at(st[i],0)).tri(rr,at(st[i],0,true),at(st[i-1],0,true));const nk=[(554-anchor[0])*SCALE,2.57+(anchor[1]-420)*SCALE,-.13],nkB=[nk[0],nk[1],nk[2]-dp];g.tri(ft,nk,at(fr,0)).tri(rr,at(fr,0,true),nkB).quad(nk,nkB,at(fr,0,true),at(fr,0)).quad(ft,rr,nkB,nk).quad(ft,at(to,0),at(to,0,true),rr);}
   return g;
  }
  P.democracyScience33=function(...a){if(this.id!==1113)return prior.apply(this,a);this.cyl(0,0,0,1.18,.26,'#bcb9aa',8,1,10);for(const[kind,x,y]of[['d',Dleft,Dright],['s',Sleft,Sright]]){const k='ds1113-photo-'+kind;this.mesh(k,this.geo(k,()=>band(x,y,kind)),0,0,0,1,1,1,'#a5aea9',29);}this.sphere(sphereX,2.57,0,.29,.29,.29,'#8c8e79',29,0,true);};
  Y.Sculpture1113Fit={scale:SCALE,anchor,Dleft,Dright,Sleft,Sright,Sfold,curve};
 }
 {const prev=P.grabau33,lines=[['葛利普教授之墓',0,1.17,1.30,.19],['1870',-.52,1.57,.31,.18],['1946',.52,1.57,.31,.18],['In Memory of Professor',0,.86,1.42,.14],['AMADEUS WILLIAM GRABAU',0,.68,1.78,.14]];
  P.grabau33=function(...a){if(this.id!==1114)return prev.apply(this,a);const ltr=this.lettering;this.lettering=function(t,...p){return t==='葛利普教授之墓'||t==='1870 — 1946'?undefined:ltr.call(this,t,...p);};try{prev.apply(this,a);}finally{this.lettering=ltr;}serifPlaque(this,'grabau1114Labels','grabau1114-inscription-','#a59050',.042,lines);};Y.Grabau1114={lines};
 }
 {const prior=P.southwestStele33;P.southwestStele33=function(...a){const v=prior.apply(this,a);if(this.id!==1115)return v;const key='southwest1115-seated-joint',g=this.geo(key,()=>{const q=new G.Geometry(),r=[[-.54,-.19],[.54,-.19],[.54,.19],[-.54,.19]];for(let i=0;i<4;i++){const x=r[i],y=r[(i+1)%4];q.quad([x[0],.555,x[1]],[x[0],.56,x[1]],[y[0],.56,y[1]],[y[0],.555,y[1]]);}return q;});this.mesh(key,g,0,0,0,1,1,1,'#b5bdb7',10);return v;};}
 {const prev=A.render,ID='way/849765888';
  function circular(b,x,y,z,r){b.local(x,y,z,r,()=>{const rK='building855-round-stair-surround',gK='building855-round-stair-glass',N=64;b.mesh(rK,b.geo(rK,()=>{const g=new G.Geometry(),pt=(a,R,z)=>[Math.cos(a)*R,Math.sin(a)*R,z];for(let i=0;i<N;i++){const a=i*TAU/N,c=(i+1)*TAU/N;g.quad(pt(a,.34,.065),pt(c,.34,.065),pt(c,.26,.065),pt(a,.26,.065)).quad(pt(a,.26,.004),pt(c,.26,.004),pt(c,.34,.004),pt(a,.34,.004)).quad(pt(a,.34,.004),pt(c,.34,.004),pt(c,.34,.065),pt(a,.34,.065)).quad(pt(a,.26,.065),pt(c,.26,.065),pt(c,.26,.004),pt(a,.26,.004));}return g;}),0,0,0,1,1,1,'#dedfd7',24,.7);b.mesh(gK,b.geo(gK,()=>{const g=new G.Geometry();for(let i=0;i<N;i++){const a=i*TAU/N,c=(i+1)*TAU/N;g.tri([0,0,.012],[Math.cos(a)*.261,Math.sin(a)*.261,.012],[Math.cos(c)*.261,Math.sin(c)*.261,.012]);}return g;}),0,0,0,1,1,1,'#546f71',5,.7);});}
  A.render=function(b,f,add){if(f.properties.id!==ID)return prev(b,f,add);const ring=f.geometry.coordinates[0],sg=F.area(ring)>0?1:-1,pts=[[5,1],[8,2],[8,7]].map(([i,k])=>{const a=ring[i],c=ring[i+1],l=Math.hypot(c[0]-a[0],c[1]-a[1]),ux=(c[0]-a[0])/l,uz=(c[1]-a[1])/l,t=(k+.5)*l/Math.floor(l/3.6);return[a[0]+ux*t+uz*sg*.045,a[1]+uz*t-ux*sg*.045];}),win=b.window,lowT=.55+(f.properties.height-.55)/6;let rep=0;b.window=function(x,y,z,w,h,r,...rest){if(y>lowT&&pts.some(p=>Math.hypot(x-p[0],z-p[1])<.001)){rep++;return circular(this,x,y,z,r);}return win.call(this,x,y,z,w,h,r,...rest);};try{const res=prev(b,f,add);return{...res,observedNorthCircularWindows:rep,entranceVerified:false};}finally{b.window=win;}};
 }
 {const prior=A.render,solid=(ol,z0,z1)=>{const out=new G.Geometry(),fl=G.polygon(ol);for(let i=0;i<fl.v.length;i+=24){const p=[0,8,16].map(k=>[fl.v[i+k],fl.v[i+k+2]]);for(const z of[z0,z1]){const q=p.map(v=>[v[0],v[1],z]);if(z===z1)q.reverse();out.tri(...q,q.map(v=>[v[0]+.5,v[1]+.5]));}}const area=ol.reduce((s,p,i)=>s+p[0]*ol[(i+1)%ol.length][1]-ol[(i+1)%ol.length][0]*p[1],0);for(let i=0;i<ol.length;i++){const a=ol[i],b=ol[(i+1)%ol.length],q=[[a[0],a[1],z1],[a[0],a[1],z0],[b[0],b[1],z0],[b[0],b[1],z1]];if(area<0)q.reverse();out.quad(...q);}return out;};
  A.render=function(b,f,add){if(f.properties.pickId!==856||f.properties.id!=='way/849765889')return prior.call(this,b,f,add);const emit=b.e.add,ent=new Map();b.e.add=function(k,g,m,c,p,uv){let mt;if((mt=/^133-north-entry-(\d+)-glass-box$/.exec(k))){ent.set(mt[1],Array.from(m));const sh=[[-.5,-.5],[.5,-.5]];for(let i=0;i<=40;i++){const x=.81-1.62*i/40;sh.push([x/1.62,(1.6+Math.sqrt(.85*.85-x*x)-1.08)/2.04]);}g=b.geo('856-arched-door-glass',()=>solid(sh,-.5,.5));k='856-entry-'+mt[1]+'-arched-glass';}else if((mt=/^133-north-entry-(\d+)-horizontal-box$/.exec(k))&&m[13]>2){const src=ent.get(mt[1]);if(src){const sh=[],lo=Math.acos(.81/.85),hi=Math.PI-lo;for(let i=0;i<=40;i++){const a=lo+(hi-lo)*i/40;sh.push([.8775*Math.cos(a)/1.72,(1.6+.8775*Math.sin(a)-2.10)/.055]);}for(let i=40;i>=0;i--){const a=lo+(hi-lo)*i/40;sh.push([.8225*Math.cos(a)/1.72,(1.6+.8225*Math.sin(a)-2.10)/.055]);}g=b.geo('856-arched-door-head',()=>solid(sh,-.5,.5));k='856-entry-'+mt[1]+'-arched-head';}}else if((mt=/^133-north-entry-(\d+)-vertical-box$/.exec(k))){const src=ent.get(mt[1]);if(src){const ux=src[0]/1.62,uz=src[2]/1.62,dx=(m[12]-src[12])*ux+(m[14]-src[14])*uz,top=1.6+Math.sqrt(Math.max(0,.85*.85-dx*dx));m=new Float32Array(m);m[5]=top-.01;m[13]=(top+.01)/2;k='856-entry-'+mt[1]+'-fitted-jamb';}}return emit.call(this,k,g,m,c,p,uv);};try{return prior.call(this,b,f,add);}finally{b.e.add=emit;}};
 }
 {const old=H31.render,rows=[[0,.57,.45],[.12,.59,.45],[.30,.49,.37],[.62,.43,.31],[1.10,.40,.28],[1.43,.40,.28],[1.72,.30,.23],[1.81,.17,.15],[1.86,.05,.05]],white='#d1d3c7';
  const prof=y=>{let i=1;while(i<rows.length-1&&rows[i][0]<y)i++;const p=rows[i-1],q=rows[i],t=(y-p[0])/(q[0]-p[0]);return[p[1]+(q[1]-p[1])*t,p[2]+(q[2]-p[2])*t];};
  const pt=(a,y)=>{const[rx,rz]=prof(y),r=(.035+.035*(1-y/1.22))*Math.max(0,Math.sin(a))*Math.min(1,y/.05)*Math.max(0,Math.min(1,(1.22-y)/.14))*(1-Math.cos(9*(a-.17-.022*Math.sin((y-.08)/.078*.4))))/2;return[(rx-r)*Math.cos(a),y,(rz-r)*Math.sin(a)];};
  const front=(x,y)=>pt(Math.acos(Math.max(-.999,Math.min(.999,x/prof(y)[0]))),y)[2];
  function ribbon(b,key,path,w){const geo=b.geo(key,()=>{const g=new G.Geometry(),pts=[];for(let i=0;i<path.length;i++){const[x,y]=path[i],lo=path[Math.max(0,i-1)],hi=path[Math.min(path.length-1,i+1)],dx=hi[0]-lo[0],dy=hi[1]-lo[1],L=Math.hypot(dx,dy),nx=-dy/L*w/2,ny=dx/L*w/2;pts.push([[-1,1].map(s=>{const X=x+s*nx,H=y+s*ny;return[X,H,front(X,H)+.020];}),[-1,1].map(s=>{const X=x+s*nx,H=y+s*ny;return[X,H,front(X,H)-.012];})]);}for(let i=1;i<pts.length;i++){const[a,b]=pts[i-1],[c,d]=pts[i];g.quad(a[0],c[0],c[1],a[1]).quad(b[1],d[1],d[0],b[0]).quad(a[1],c[1],d[1],b[1]).quad(b[0],d[0],c[0],a[0]);}let[a,b]=pts[0];g.quad(a[1],b[1],b[0],a[0]);[a,b]=pts.at(-1);return g.quad(a[0],b[0],b[1],a[1]);});b.mesh(key,geo,0,.39,0,1,1,1,white,10);}
  H31.render=function(b,f){if(f.properties.pickId!==1116||f.properties.id!=='node/8190814095')return old.call(this,b,f);const prior=b.laozi33,own=Object.hasOwn(b,'laozi33');
   b.laozi33=function(){const emit=this.e.add,box=this.box,ownB=Object.hasOwn(this,'box'),self=this;this.box=function(x,y,z,w,h,d){if(x===0&&y===1.17&&z===.40&&w===.62&&h===.055&&d===.025)return;return box.apply(this,arguments);};
    this.e.add=function(k,g,m,c,p,uv){if(k==='lao34-robe'){k='lao1116-folded-robe';g=self.geo(k,()=>{const g=new G.Geometry(),hs=[...new Set([...rows.map(r=>r[0]),...Array.from({length:89},(_,i)=>i*1.86/88)])].sort((a,b)=>a-b),N=96,nm=(a,y)=>{const da=1e-4,dy=1e-5;return M.norm(M.cross(M.sub(pt(a,Math.min(1.86,y+dy)),pt(a,Math.max(0,y-dy))),M.sub(pt(a+da,y),pt(a-da,y))));};for(let j=1;j<hs.length;j++)for(let i=0;i<N;i++){const a=i*TAU/N,c=(i+1)*TAU/N,y=hs[j-1],h=hs[j],A=pt(a,y),B=pt(a,h),C=pt(c,h),D=pt(c,y);g.tri(A,B,C,[[a,y],[a,h],[c,h]],[nm(a,y),nm(a,h),nm(c,h)]).tri(A,C,D,[[a,y],[c,h],[c,y]],[nm(a,y),nm(c,h),nm(c,y)]);}return g;});}return emit.call(this,k,g,m,c,p,uv);};
    let res;try{res=prior.apply(this,arguments);}finally{this.e.add=emit;if(ownB)this.box=box;else delete this.box;}
    const line=(a,b,n=30)=>Array.from({length:n+1},(_,i)=>a.map((v,k)=>v+(b[k]-v)*i/n)),crv=kn=>{const p=[];for(let j=1;j<kn.length;j++)p.push(...line(kn[j-1],kn[j],14).slice(j===1?0:1));return p;};
    ribbon(this,'lao1116-left-cross-lapel',line([-.235,1.68],[.225,1.19]),.060);ribbon(this,'lao1116-right-cross-lapel',line([.225,1.66],[-.21,1.20]),.065);ribbon(this,'lao1116-front-left-drape',crv([[-.43,.18],[-.33,.30],[-.27,.55],[-.14,.82],[-.045,1.08]]),.075);ribbon(this,'lao1116-front-right-drape',crv([[.40,.21],[.32,.27],[.22,.49],[.18,.75],[.055,1.075]]),.070);ribbon(this,'lao1116-curved-sash',line([-.35,1.17],[.35,1.17],42),.058);
    this.local(0,.39,0,0,()=>{const ch=(pts,r)=>{for(let j=1;j<pts.length;j++)this.beam(pts[j-1],pts[j],r,white,10);};for(const s of[-1,1]){const pts=[];for(let i=0;i<=24;i++){const a=TAU*i/24,x=s*(.041+.043*Math.sin(a)),y=1.11+.057*Math.cos(a);pts.push([x,y,front(x,y)+.033]);}ch(pts,.014);const tail=[];for(let j=0;j<=16;j++){const t=j/16,x=s*(.025+.027*t+.008*Math.sin(t*5)),y=1.075-.25*t;tail.push([x,y,front(x,y)+.025]);}ch(tail,.014);}this.sphere(0,1.158,front(0,1.158)+.032,.035,.027,.025,white,10,0,true);});return res;
   };try{return old.call(this,b,f);}finally{if(own)b.laozi33=prior;else delete b.laozi33;}
  };
 }
 {const orig=P.martyrs33,faces=[{key:'front',z:.787,outline:[[-4.35,.16],[1.20,.16],[-3.75,3.15],[-4.50,2.45]],left:-4.5,right:1.2,top:3.15,color:'#a99b78'},{key:'rear',z:-.208,outline:[[.05,.16],[4.50,.16],[1.85,2.13],[.90,1.65]],left:.05,right:4.5,top:2.13,color:'#9d9375'}];
  const clip=(poly,ol)=>{for(let i=0;i<ol.length;i++){const a=ol[i],b=ol[(i+1)%ol.length],cr=p=>(b[0]-a[0])*(p[1]-a[1])-(b[1]-a[1])*(p[0]-a[0]),nx=[];for(let j=0;j<poly.length;j++){const p=poly[j],q=poly[(j+1)%poly.length],u=cr(p),v=cr(q);if(u>=0)nx.push(p);if((u>=0)!==(v>=0)){const t=u/(u-v);nx.push([p[0]+t*(q[0]-p[0]),p[1]+t*(q[1]-p[1])]);}}poly=nx;if(!poly.length)break;}return poly;};
  const lines=[['北京大学',-3.42,2.20,1.35,.27],['革命烈士纪念碑',-2.75,1.56,2.13,.28],['陈云敬书',-1.30,1.00,.87,.17]],plaques=[[1.54,.44],[2.35,.46],[1.02,.30]];
  P.martyrs33=function(){if(this.id!==1117)return orig.apply(this,arguments);const ltr=this.lettering;this.lettering=function(t,...a){return t==='北京大学'||t==='革命烈士纪念碑'?undefined:ltr.call(this,t,...a);};let res;try{res=orig.apply(this,arguments);}finally{this.lettering=ltr;}
   for(const f of faces){const key='martyrs1117-masonry-'+f.key,g=this.geo(key,()=>{const g=new G.Geometry(),add=(x0,y0,x1,y1)=>{const p=clip([[x0,y0],[x1,y0],[x1,y1],[x0,y1]],f.outline);for(let i=1;i<p.length-1;i++)g.tri([p[0][0],p[0][1],0],[p[i][0],p[i][1],0],[p[i+1][0],p[i+1][1],0]);};for(let row=0,y=.16;y<f.top;row++,y+=.44){if(row)add(f.left,y-.004,f.right,y+.004);for(let x=f.left+.36+(row%2)*.43;x<f.right;x+=.86)add(x-.004,y+.004,x+.004,Math.min(y+.436,f.top));}return g;});this.mesh(key,g,0,0,f.z,1,1,1,f.color,10);}
   for(let i=0;i<lines.length;i++){const[,x,y]=lines[i],[w,h]=plaques[i];this.mesh('martyrs1117-plaque',this.geo('martyrs1117-plaque',G.box),x,y,.789,w,h,.008,'#554638',10);}serifPlaque(this,'martyrs1117Labels','martyrs1117-inscription-','#d7c48a',.799,lines);return res;
  };Y.Martyrs1117={lines,plaques};
 }
 {const prior=P.halfmoonStele33;
  function ear(side){const ctrl=[[.49,2.205],[.625,2.20],[.677,2.145],[.675,2.04],[.654,1.89],[.63,1.76],[.565,1.73],[.525,1.77],[.505,1.91],[.49,2.02]],ring=[];for(let i=0;i<ctrl.length;i++)for(let j=0;j<8;j++){const t=j/8,p=[-1,0,1,2].map(k=>ctrl[(i+k+ctrl.length)%ctrl.length]);ring.push([0,1].map(k=>.5*(2*p[1][k]+(-p[0][k]+p[2][k])*t+(2*p[0][k]-5*p[1][k]+4*p[2][k]-p[3][k])*t*t+(-p[0][k]+3*p[1][k]-3*p[2][k]+p[3][k])*t*t*t)));}if(side<0){for(const p of ring)p[0]*=-1;ring.reverse();}const out=new G.Geometry(),fl=G.polygon(ring);for(let i=0;i<fl.v.length;i+=24){const ps=[0,8,16].map(k=>[fl.v[i+k],fl.v[i+k+2]]);for(const z of[.15,-.15]){const vs=ps.map(p=>[p[0],p[1],z]);if(z>0)vs.reverse();out.tri(...vs,vs.map(p=>[p[0],p[1]]));}}const area=ring.reduce((s,p,i)=>s+p[0]*ring[(i+1)%ring.length][1]-ring[(i+1)%ring.length][0]*p[1],0);for(let i=0;i<ring.length;i++){const a=ring[i],b=ring[(i+1)%ring.length],ps=[[a[0],a[1],.15],[a[0],a[1],-.15],[b[0],b[1],-.15],[b[0],b[1],.15]];if(area<0)ps.reverse();out.quad(...ps);}return out;}
  function crownRing(){const ring=[[-.70,2.18]];for(const[b,c,d]of[[[-.77,2.18],[-.79,2.27],[-.77,2.37]],[[-.78,2.46],[-.70,2.51],[-.62,2.49]],[[-.64,2.58],[-.55,2.65],[-.46,2.62]],[[-.43,2.72],[-.34,2.77],[-.24,2.72]],[[-.20,2.79],[-.08,2.79],[0,2.79]]]){const a=ring.at(-1);for(let j=1;j<=20;j++){const t=j/20,u=1-t;ring.push([0,1].map(k=>u*u*u*a[k]+3*u*u*t*b[k]+3*u*t*t*c[k]+t*t*t*d[k]));}}for(const p of ring.slice(0,-1).reverse())ring.push([-p[0],p[1]]);return ring;}
  function extrude(ring){const g=new G.Geometry(),fl=G.polygon(ring);for(let i=0;i<fl.v.length;i+=24)for(const z of[-.165,.165]){const ps=[0,8,16].map(k=>[fl.v[i+k],fl.v[i+k+2],z]);if(M.cross(M.sub(ps[1],ps[0]),M.sub(ps[2],ps[0]))[2]*z<0)ps.reverse();g.tri(...ps,ps.map(p=>[p[0],p[1]]));}const area=ring.reduce((s,p,i)=>s+p[0]*ring[(i+1)%ring.length][1]-ring[(i+1)%ring.length][0]*p[1],0);for(let i=0;i<ring.length;i++){const a=ring[i],b=ring[(i+1)%ring.length],ps=[[a[0],a[1],.165],[a[0],a[1],-.165],[b[0],b[1],-.165],[b[0],b[1],.165]];if(area<0)ps.reverse();g.quad(...ps);}return g;}
  function relief(ring){const g=new G.Geometry(),rib=(path,w,cl=false)=>{const n=path.length,ed=path.map((p,i)=>{const a=path[cl?(i+n-1)%n:Math.max(0,i-1)],b=path[cl?(i+1)%n:Math.min(n-1,i+1)],dx=b[0]-a[0],dy=b[1]-a[1],L=Math.hypot(dx,dy);return[-1,1].map(s=>[p[0]-s*dy/L*w/2,p[1]+s*dx/L*w/2]);}),at=(p,z)=>[...p,z];for(let i=0;i<(cl?n:n-1);i++){const a=ed[i],b=ed[(i+1)%n];g.quad(at(a[0],.172),at(b[0],.172),at(b[1],.172),at(a[1],.172)).quad(at(a[1],.164),at(b[1],.164),at(b[0],.164),at(a[0],.164)).quad(at(a[1],.172),at(b[1],.172),at(b[1],.164),at(a[1],.164)).quad(at(a[0],.164),at(b[0],.164),at(b[0],.172),at(a[0],.172));}if(!cl){const a=ed[0],b=ed.at(-1);g.quad(at(a[1],.172),at(a[1],.164),at(a[0],.164),at(a[0],.172)).quad(at(b[0],.172),at(b[0],.164),at(b[1],.164),at(b[1],.172));}};rib(ring.map(p=>[p[0]*.94,2.48+(p[1]-2.48)*.90]),.012,true);for(const s of[-1,1])for(const[x,y,r]of[[.66,2.365,.061],[.29,2.615,.060]]){const pts=[];for(let j=0;j<=44;j++){const t=j/44,a=-.1+t*Math.PI*1.65,rd=r*(1-.77*t);pts.push([s*(x+Math.cos(a)*rd),y+Math.sin(a)*rd]);}if(s<0)pts.reverse();rib(pts,.012);}return g;}
  P.halfmoonStele33=function(...a){if(this.id!==1118)return prior.apply(this,a);const mesh=this.mesh,sp=this.sphere,oM=Object.hasOwn(this,'mesh'),oS=Object.hasOwn(this,'sphere');this.mesh=function(key){return key==='halfmoon33-cap'?undefined:mesh.apply(this,arguments);};this.sphere=function(x,y,z,rx,ry,rz,col){return col==='#a1aa90'&&z===.174&&rx===.11&&ry===.07&&rz===.025?undefined:sp.apply(this,arguments);};let val;try{val=prior.apply(this,a);}finally{if(oM)this.mesh=mesh;else delete this.mesh;if(oS)this.sphere=sp;else delete this.sphere;}const ring=crownRing();for(const[k,mk]of[['halfmoon1118-curved-cloud-crown',()=>extrude(ring)],['halfmoon1118-shallow-cloud-relief',()=>relief(ring)]])this.mesh(k,this.geo(k,mk),0,0,0,1,1,1,'#b2b5a1',10);for(const s of[-1,1]){const k='halfmoon1118-hanging-ear-'+s;this.mesh(k,this.geo(k,()=>ear(s)),0,0,0,1,1,1,'#b2b5a1',10);}return val;};
 }
})(YY);
