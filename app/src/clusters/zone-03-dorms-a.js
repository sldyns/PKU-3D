/* Consolidated offline zone: Dorms & North/Central Campus A (006-007, 017-024, 028-030, 033-034, 037-039, 051-052) */
;
(function(Y){'use strict';
 const F=Y.Footprints,G=Y.Geo,A=Y.Architecture30,BK=Y.BuilderKit,CK=Y._CK;
 const mkPolyBox=(id,vertex,pieces,f,name,box,base,top,color,mat,add,capCol,capMat,botCap=false)=>{
  const g=new G.Geometry(),cap=capCol?new G.Geometry():null;
  for(const p of pieces(f,box)){
   for(let i=0;i<p.length;i++){const a=p[i],c=p[(i+1)%p.length];g.quad(vertex(a[0],base,a[1]),vertex(c[0],base,c[1]),vertex(c[0],top,c[1]),vertex(a[0],top,a[1]));}
   for(let i=1;i<p.length-1;i++){
    if(cap){cap.tri(...[p[0],p[i],p[i+1]].map(q=>vertex(q[0],top,q[1])));if(botCap&&base>0)g.tri(...[p[0],p[i],p[i+1]].map(q=>vertex(q[0],base,q[1])).reverse());}
    else{g.tri(...[p[0],p[i],p[i+1]].map(q=>vertex(q[0],top,q[1])));if(base>0)g.tri(...[p[0],p[i+1],p[i]].map(q=>vertex(q[0],base,q[1])));}
   }
  }
  add(name,g,color,mat,id);if(cap)add(name+'-cap',cap,capCol,capMat,id);
 };
 const mkHipRoofs=(b,f,id,world,pieces,prefix,C,eave,roofSpecs,add)=>{
  const vertex=(u,y,v)=>{const p=world(u,v);return[p[0],y,p[1]];};
  for(const q of roofSpecs){
   const a=q.axis,c=1-a,box=q.box,amin=box[a],amax=box[a+2],cmin=box[c],cmax=box[c+2],cmid=(cmin+cmax)/2,hip=(cmax-cmin)*.42,r0=amin+hip,r1=amax-hip;
   const xyz=(u,v)=>a===0?[u,v]:[v,u],height=p=>{const along=p[a],across=p[c],t=Math.min(1,Math.max(0,Math.min((along-amin)/hip,(amax-along)/hip,1-Math.abs(across-cmid)/((cmax-cmin)/2))));return eave+q.rise*t;};
   const surfaces=[{p:[xyz(amin,cmin),xyz(amax,cmin),xyz(r1,cmid),xyz(r0,cmid)]},{p:[xyz(r0,cmid),xyz(r1,cmid),xyz(amax,cmax),xyz(amin,cmax)]},{p:[xyz(amin,cmin),xyz(r0,cmid),xyz(amin,cmax)]},{p:[xyz(r1,cmid),xyz(amax,cmin),xyz(amax,cmax)]}];
   const mesh=new G.Geometry(),seams=new G.Geometry();
   for(const sf of surfaces){
    for(const tri of pieces(f,box)){
     let p=tri;const poly=sf.p,sign=Math.sign(F.area([...poly,poly[0]]));
     for(let i=0;i<poly.length&&p.length;i++){
      const aa=poly[i],cc=poly[(i+1)%poly.length],out=[],d=s=>sign*((cc[0]-aa[0])*(s[1]-aa[1])-(cc[1]-aa[1])*(s[0]-aa[0]));
      for(let j=0;j<p.length;j++){const s=p[j],e=p[(j+1)%p.length],ds=d(s),de=d(e),si=ds>=-1e-8,ei=de>=-1e-8;if(si)out.push(s);if(si!==ei){const t=ds/(ds-de);out.push(s.map((x,k)=>x+t*(e[k]-x)));}}
      p=out;
     }
     for(let j=1;j<p.length-1;j++)mesh.tri(...[p[0],p[j],p[j+1]].map(q=>vertex(q[0],height(q),q[1])));
    }
   }
   add(prefix+'-hip-roof-'+q.name,mesh,C.roof,2,id);
   for(let s=amin+.2;s<amax;s+=.45){
    const rr=box.slice();rr[a]=s-.025;rr[a+2]=s+.025;
    for(let j=0;j<24;j++){rr[c]=cmin+(cmax-cmin)*j/24;rr[c+2]=cmin+(cmax-cmin)*(j+1)/24;for(const p of pieces(f,rr))for(let k=1;k<p.length-1;k++)seams.tri(...[p[0],p[k],p[k+1]].map(q=>vertex(q[0],height(q)+.035,q[1])));}
   }
   add(prefix+'-roof-tile-seams-'+q.name,seams,C.tile,2,id);
  }
 };

 // --- 006: Jin Guang Life Sciences Building ---
 {const prev=A.render,ID='relation/13059308',R=Math.atan2(1.632,46.955),O=[354.793,68],world=BK.world(O,R),local=BK.local(O,R),pieces=(f,box)=>BK.pieces(f,box,local);
  const C={brick:'#777a76',glass:'#94adb4',frame:'#d2d9d3',beam:'#e1e2d7',roof:'#626a69',red:'#8c5756',metal:'#b9c4c3'},H={wall:15.2,gallery:18.5,eave:18.9,ridge:25};
  function entranceApproach(road){
   if(!road||road.geometry.type!=='LineString')return null;
   const line=road.geometry.coordinates,half=road.properties.width/2;
   const edge=line.map((p,i)=>{const a=line[Math.max(0,i-1)],c=line[Math.min(line.length-1,i+1)],dx=c[0]-a[0],dz=c[1]-a[1],len=Math.hypot(dx,dz);return[p[0]+dz/len*half,p[1]-dx/len*half];});
   const front=[world(3.6,61.403),world(24.4,61.403)],mid=world(14,61.403);let best=null;
   for(let i=1;i<edge.length;i++){const a=edge[i-1],c=edge[i],dx=c[0]-a[0],dz=c[1]-a[1],len2=dx*dx+dz*dz;if(!len2)continue;const project=p=>{const t=Math.max(0,Math.min(1,((p[0]-a[0])*dx+(p[1]-a[1])*dz)/len2));return[a[0]+t*dx,a[1]+t*dz];},q=project(mid),distance=Math.hypot(q[0]-mid[0],q[1]-mid[1]);if(!best||distance<best.distance)best={distance,roadEdge:front.map(project),front};}
   return best;
  }
  function render(b,f,add){const id=f.properties.pickId;b.id=id;
   const vertex=(u,y,v)=>{const p=world(u,v);return[p[0],y,p[1]];};
   const block=(name,box,base,top,color=C.brick)=>mkPolyBox(id,vertex,pieces,f,'006-'+name,box,base,top,color,24,add,C.roof,22);
   const frame=(u,v,r,fn)=>{const p=world(u,v);b.local(p[0],0,p[1],R+r,fn);};
   const boundary=(a,c,fn)=>{const dx=c[0]-a[0],dz=c[1]-a[1];b.local(a[0],0,a[1],Math.atan2(-dz,dx),()=>fn(Math.hypot(dx,dz)));};
   const win=(x,y,w=2.65,h=1.7,z=.11)=>{b.box(x,y,z,w+.16,h+.16,.16,C.frame,29);b.box(x,y,z+.105,w,h,.045,C.glass,28);b.box(x,y,z+.14,.065,h,.045,C.frame,29);b.box(x,y-.14,z+.14,w,.055,.045,C.frame,29);};
   block('four-storey-source',[-3,-3,68,62],7.8,H.wall);block('entrance-west-solid',[-3,-3,4,62],0,7.8);block('entrance-east-solid',[24,-3,68,62],0,7.8);block('entrance-recess-back',[4,-3,24,52.8],0,7.8);
   block('north-fifth',[2.7,3,62,27.7],H.wall,H.gallery);block('west-fifth',[2.7,27.7,9.7,50.1],H.wall,H.gallery);block('east-fifth',[35.65,27.7,47.7,50.1],H.wall,H.gallery);block('south-fifth',[2.7,50.1,47.7,55.25],H.wall,H.gallery);
   const pg=F.polygons(f.geometry)[0];
   for(let ri=0;ri<pg.length;ri++){const ring=pg[ri],positive=F.area(ring)>0;for(let i=1;i<ring.length;i++){let a=ring[i-1],c=ring[i];if(positive===(ri===0))[a,c]=[c,a];const la=local(a),lc=local(c),south=ri===0&&la[1]>58&&lc[1]>58,east=ri===0&&la[0]>50&&lc[0]>50&&Math.abs(la[1]-lc[1])>30;
    boundary(a,c,len=>{if(len<3)return;const n=Math.max(1,Math.round(len/(south?3.65:4.4))),step=(len-1.3)/n,edgeU=x=>la[0]+(lc[0]-la[0])*x/len,cut=south?[4,24].map(u=>(u-la[0])*len/(lc[0]-la[0])).sort((a,b)=>a-b):[],solidSegments=south?[[0,Math.max(0,Math.min(len,cut[0]))],[Math.max(0,Math.min(len,cut[1])),len]].filter(p=>p[1]-p[0]>1e-6):[[0,len]];
     for(let j=0;j<4;j++){for(let k=0;k<n;k++){const x=.65+(k+.5)*step,w=Math.min(2.65,step-.5);if(south&&j<2&&edgeU(x+w/2+.08)>4&&edgeU(x-w/2-.08)<24)continue;if(east&&x<8){if(j>1&&k===1)for(const sx of[-.95,0,.95])for(const yy of[-.48,.48])win(x+sx,1.8+j*3.8+yy,.45,.43);continue;}win(x,1.8+j*3.8,w,1.75);}
      if(ri===0){const yy=3.8*(j+1)-.2;if(south&&yy<7.8){for(const[lo,hi]of solidSegments){const tip=.65+(n-1)*step,aa=Math.max(lo,cut[1]),cc=Math.min(hi,tip);if(cc>aa)b.mesh('006-south-shelf176',b.geo('box',G.box),(aa+cc)/2,yy,.43,cc-aa,.20,1.0,C.frame,24);}}else b.box(len/2,yy,.14,len-.2,.12,.44,C.frame,24);}}
     for(let j=1;j<30;j++){if(south&&j*.5<7.8){for(const[lo,hi]of solidSegments)b.box((lo+hi)/2,j*.5,.012,hi-lo,.011,.017,'#858782',24);}else b.box(len/2,j*.50,.012,len-.05,.011,.017,'#858782',24);}
     if(east&&b.lettering)b.lettering('金光生命科学大楼',3.5,12.8,.26,6.1,.55,0,'#e4e8df');
    });}}
   const gallery=(u,v,angle,len)=>frame(u,v,angle,()=>{for(const y of[15.55,15.95,16.35])b.box(len/2,y,.12,len,.06,.075,C.frame,29);const n=Math.max(1,Math.round(len/5.5));for(let i=0;i<=n;i++){const x=i*len/n;b.box(x,15.95,.12,.055,.88,.085,C.frame,29);b.box(x,16.85,-.12,.43,3.3,.48,C.brick,24);}});
   gallery(1,58.403,0,50.1);gallery(-.45,5,-Math.PI/2,45);
   frame(2.7,5,-Math.PI/2,()=>{for(let i=0;i<9;i++)win(2.3+i*4.8,16.85,2.9,1.95,.08);});
   boundary(pg[0][8],pg[0][9],len=>{for(const yy of[15.55,15.95,16.35])b.box(len/2,yy,.12,len,.06,.075,C.frame,29);for(let i=0;i<=10;i++)b.box(i*len/10,16.85,-.1,.43,3.3,.48,C.brick,24);});
   frame(61.5,3,Math.PI,()=>{for(let i=0;i<11;i++)win(2.5+i*4.8,16.85,2.9,1.95,.08);});
   frame(2.7,55.25,0,()=>{for(let i=0;i<6;i++)win(2.5+i*4.8,16.85,3.6,1.95,.08);});
   boundary(pg[0][3],pg[0][4],len=>{for(const y of[15.55,15.95,16.35])b.box(len/2,y,.12,len,.06,.075,C.frame,29);for(let i=0;i<=8;i++){b.box(i*len/8,15.95,.12,.055,.88,.085,C.frame,29);b.box(i*len/8,16.85,-.16,.43,3.3,.48,C.brick,24);}});
   frame(47.7,55.1,Math.PI/2,()=>{for(let i=0;i<7;i++)win(2.5+i*4.8,16.85,3.1,1.95,.08);});
   const roofSpecs=[],slope=(name,axis,start,end,eave,ridge,eaveY,ridgeY,glazed)=>roofSpecs.push({name,axis,start,end,eave,ridge,eaveY,ridgeY,glazed});
   const half=(poly,fn,pos)=>{const out=[];for(let i=0;i<poly.length;i++){const a=poly[i],c=poly[(i+1)%poly.length],fa=fn(a),fc=fn(c),ai=pos?fa>=-1e-9:fa<=1e-9,ci=pos?fc>=-1e-9:fc<=1e-9;if(ai)out.push(a);if(ai!==ci){const t=fa/(fa-fc);out.push(a.map((v,j)=>v+t*(c[j]-v)));}}return out;};
   const roofHeight=(r,p)=>r.eaveY+(r.ridgeY-r.eaveY)*((r.axis==='u'?p[1]:p[0])-r.eave)/(r.ridge-r.eave);
   function visible(poly,self){let parts=[poly];for(const other of roofSpecs){if(other===self)continue;const axis=other.axis==='u'?0:1,t=1-axis,lo=Math.min(other.eave,other.ridge),hi=Math.max(other.eave,other.ridge),planes=[p=>p[axis]-other.start,p=>other.end-p[axis],p=>p[t]-lo,p=>hi-p[t],p=>roofHeight(other,p)-roofHeight(self,p)],next=[];for(const orig of parts){let rest=orig;for(const fn of planes){if(rest.length<3)break;if(rest.map(fn).every(v=>Math.abs(v)<1e-8))continue;const outside=half(rest,fn,false);if(outside.length>=3)next.push(outside);rest=half(rest,fn,true);}}parts=next;if(!parts.length)break;}return parts;}
   function renderSlope(spec){const {name,axis,start,end,eave,ridge,eaveY,ridgeY,glazed}=spec,to=(s,t,y)=>axis==='u'?vertex(s,y,t):vertex(t,y,s),h=t=>eaveY+(ridgeY-eaveY)*(t-eave)/(ridge-eave),g=new G.Geometry(),strips=new G.Geometry(),panes=new G.Geometry(),rebates=new G.Geometry(),count=Math.max(2,Math.round((end-start)/3.75));
    const emit=(s0,s1,t0,t1,delta,geo)=>{const uv=(s,t)=>axis==='u'?[s,t]:[t,s];for(let poly of visible([uv(s0,t0),uv(s1,t0),uv(s1,t1),uv(s0,t1)],spec)){if(F.area([...poly,poly[0]])>0)poly=poly.slice().reverse();for(let i=1;i<poly.length-1;i++)geo.tri(...[poly[0],poly[i],poly[i+1]].map(p=>vertex(p[0],roofHeight(spec,p)+delta,p[1])));}};
    emit(start,end,eave,ridge,0,g);add('006-'+name,g,C.roof,22,id);
    for(let s=start+.3;s<end;s+=.45)emit(s-.018,s+.018,eave,ridge,.035,strips);
    function awning(s,w,bottom,hinge,angle){const pitch=(ridgeY-eaveY)/(ridge-eave),length=Math.hypot(1,pitch),cos=Math.cos(angle),sin=Math.sin(angle),point=(x,t,off)=>{const d=(hinge-t)*Math.sign(ridge-eave)*length;return to(x,hinge+(t-hinge)*cos-d*sin*pitch/length,h(hinge)+(h(t)-h(hinge))*cos+d*sin/length+off);},fc=(mesh,l,r,lo,hi,off)=>mesh.quad(point(l,lo,off),point(l,hi,off),point(r,hi,off),point(r,lo,off));emit(s-w/2,s+w/2,bottom,hinge,.082,rebates);const l=s-w/2,r=s+w/2,band=(hinge-bottom)*.055;fc(strips,l,r,bottom,bottom+band,.10);fc(strips,l,r,hinge-band,hinge,.10);fc(strips,l,l+.045,bottom+band,hinge-band,.10);fc(strips,r-.045,r,bottom+band,hinge-band,.10);fc(panes,l+.045,r-.045,bottom+band,hinge-band,.10);}
    if(glazed)for(let i=0;i<count;i++){const s=start+(i+.5)*(end-start)/count,w=Math.min(1.5,(end-start)/count*.48),t0=eave+(ridge-eave)*.12,t1=eave+(ridge-eave)*.90,fg=count-1-i;emit(s-w/2-.07,s+w/2+.07,t0,t1,.06,strips);for(let j=0;j<4;j++){const a=t0+(t1-t0)*(j+.035)/4,c=t0+(t1-t0)*(j+.965)/4;if(name==='east-outer'&&j===0&&fg>=1&&fg<=3)awning(s,w,a,c,[10,14,19][fg-1]*Math.PI/180);else emit(s-w/2,s+w/2,a,c,.09,panes);}}
    if(rebates.v.length)add('006-east-outer-awning-rebates',rebates,'#374044',24,id);
    add('006-'+name+'-seams-frames',strips,C.frame,29,id);if(glazed)add('006-'+name+'-rooflights',panes,C.glass,28,id);
   }
   const gable=(name,axis,at,a,ridge,c,flip=false)=>{const g=new G.Geometry(),pt=(s,y)=>axis==='u'?vertex(at,y,s):vertex(s,y,at),pts=[pt(a,H.eave),pt(ridge,H.ridge),pt(c,H.eave)];g.tri(...(flip?pts.reverse():pts));add('006-'+name,g,C.brick,24,id);};
   slope('south-outer','u',.8,35.6,60.3,54.7,H.eave,H.ridge,true);slope('south-inner','u',.8,35.6,50.10,54.7,H.eave,H.ridge,false);gable('south-west-gable','u',.8,50.1,54.7,60.3,true);
   slope('east-outer','v',18.6,58.4,53.3,44.2,H.eave,H.ridge,true);slope('east-inner','v',18.6,58.4,35.65,44.2,H.ridge,H.ridge,false);
   for(const[nm,flip]of[['east-south-solid-gable',false],['east-north-solid-gable',true]]){const g=new G.Geometry(),p=[[35.65,H.wall],[53.3,H.wall],[53.3,H.eave],[44.2,H.ridge],[35.65,H.ridge]];for(let i=1;i<p.length-1;i++)g.tri(...(flip?[p[0],p[i+1],p[i]]:[p[0],p[i],p[i+1]]).map(q=>vertex(q[0],q[1],flip?18.6:58.4)));add('006-'+nm,g,C.brick,24,id);}
   block('north-flat-deck',[-1.2,-1.2,66.0,18.6],H.gallery,18.85,C.brick);block('west-flat-deck',[-1.2,18.6,9.7,50.1],H.gallery,18.85,C.brick);
   frame(-.45,50.1,-Math.PI/2,()=>b.box(15.75,18.68,1.58,31.5,.34,3.15,C.brick,24));
   const parapet=(u0,v0,u1,v1)=>{const uc=(u0+u1)/2,vc=(v0+v1)/2,uw=u1-u0,vw=v1-v0;for(const[u,v,r,w]of[[uc,v0,0,uw],[uc,v1,0,uw],[u0,vc,Math.PI/2,vw],[u1,vc,Math.PI/2,vw]])frame(u,v,r,()=>{b.box(0,19.26,0,w,.82,.34,C.brick,24);b.box(0,19.73,0,w+.08,.12,.42,'#5b6260',24);});};
   parapet(2.8,.4,61.6,18.4);parapet(-.2,18.4,9.5,49.8);
   const hvac=(u,v,w,d,h=1.45,ang=0)=>frame(u,v,ang,()=>{b.box(0,18.92,0,w+.32,.14,d+.32,'#6f7570',24);b.box(0,18.99+h/2,0,w,h,d,'#aeb5b0',24);b.box(0,18.99+h+.07,0,w+.06,.10,d+.06,'#8d9692',29);b.box(0,18.99+h*.55,d/2+.02,w*.78,h*.56,.04,'#606967',29);});
   for(const q of[[14.5,7.2,5.6,2.8,1.5],[23.5,7.2,5.6,2.8,1.5],[34.5,8.0,6.2,3.1,1.65],[45.5,7.4,5.4,2.7,1.45],[54.8,9.2,4.4,3.4,1.35]])hvac(...q,0);
   frame(34.5,12.2,0,()=>b.box(0,19.35,0,38.0,.75,.95,'#98a19d',29));
   for(const v of[24.5,32.5,41.5])hvac(4.8,v,3.2,4.4,1.3,Math.PI/2);
   frame(6.8,33.0,Math.PI/2,()=>b.box(0,19.30,0,22.0,.65,.75,'#98a19d',29));
   for(const spec of roofSpecs)renderSlope(spec);
   frame(.8,60.3,0,()=>{b.box(17.4,18.68,-2.45,34.8,.26,4.9,C.beam,24);b.box(17.4,18.94,.04,34.8,.13,.16,C.red,24);for(let x=.6;x<34.8;x+=2.0)b.box(x,18.18,-2.4,.24,.75,4.9,C.beam,24);});
   frame(53.3,58.4,Math.PI/2,()=>{b.box(19.9,18.68,-2.65,39.8,.26,5.3,C.beam,24);b.box(19.9,18.94,.04,39.8,.13,.16,C.red,24);for(let x=.6;x<39.8;x+=2.0)b.box(x,18.18,-2.65,.24,.75,5.3,C.beam,24);});
   frame(50.6,18.256,0,()=>{for(const yy of[15.55,15.95,16.35])b.box(7.55,yy,.12,15.1,.06,.075,C.frame,29);for(let i=0;i<4;i++)b.box(.2+i*4.9,16.85,-.12,.43,3.3,.48,C.brick,24);b.box(7.55,18.67,-1.7,15.1,.24,3.5,C.beam,24);for(let i=0;i<8;i++)b.box(.6+i*1.9,18.18,-1.7,.24,.75,3.5,C.beam,24);});
   frame(14.0,58.403,0,()=>{const glass='#819b9e',metal='#b9c4c3',back=-3.3,panel=(x,y,z,w,h,d=.045)=>b.box(x,y,z,w,h,d,glass,28),bar=(x,y,z,w,h,d=.09)=>b.box(x,y,z,w,h,d,metal,29),door=(x,z,w=2.5)=>{for(const side of[-1,1]){const cx=x+side*w/4,leaf=w/2;panel(cx,1.57,z,leaf-.08,2.82);for(const dx of[-leaf/2+.03,leaf/2-.03])bar(cx+dx,1.57,z+.035,.045,2.9);bar(cx,.18,z+.035,leaf-.06,.12);bar(cx,2.99,z+.035,leaf-.06,.08);const hx=x+side*.14;b.beam([hx,1.12,z+.12],[hx,1.68,z+.12],.016,metal,29);for(const y of[1.18,1.62])b.beam([hx,y,z+.02],[hx,y,z+.12],.012,metal,29);}};
    const rearDoors=[[.41,2.91],[3.75,6.25]],doorBays=[[-6.1,-3.6],...rearDoors],cuts=[-9.9,...doorBays.flat(),9.9];
    for(let i=1;i<cuts.length;i++){const a=cuts[i-1],c=cuts[i];if(!doorBays.some(q=>q[0]===a&&q[1]===c)){panel((a+c)/2,1.57,back,c-a,2.9);for(const y of[.8,1.55,2.3])bar((a+c)/2,y,back+.06,c-a,.045);}}
    panel(0,5.015,back,19.8,3.99);for(let i=0;i<=12;i++){const x=-9.9+i*1.65,inD=doorBays.some(([a,c])=>x>a&&x<c);bar(x,inD?5.015:3.525,back+.06,.045,inD?3.99:6.97);}
    for(const y of[3.02,3.8,4.6,5.4,6.2,7.01])bar(0,y,back+.06,19.8,.045);for(const[a,c]of rearDoors)door((a+c)/2,back+.06,c-a);
    const left=-7.5,right=-.9,front=.35,top=4.85,entry=-4.85,entryW=2.5;
    for(const[a,c]of[[left,entry-entryW/2],[entry+entryW/2,right]]){panel((a+c)/2,1.57,front,c-a,2.9);for(const y of[.8,1.55,2.3])bar((a+c)/2,y,front+.035,c-a,.045);}
    panel((left+right)/2,3.955,front,right-left,1.79);for(const x of[left,entry-entryW/2,entry+entryW/2,right])bar(x,2.485,front,.065,4.73);
    for(const y of[3.06,3.95,top])bar((left+right)/2,y,front,right-left,.065);
    for(const x of[left,right]){panel(x,2.485,(front+back)/2,.045,4.73,front-back);for(const y of[.8,1.55,2.3,3.06,3.95,top])bar(x,y,(front+back)/2,.065,.045,front-back);}
    bar((left+right)/2,top+.04,(front+back)/2,right-left,.08,front-back);door(entry,front);
    for(let i=0;i<=6;i++){const x=-10+i*3.33;b.box(x,3.65,2.15,.55,7.3,.6,C.metal,24);for(const y of[2.45,4.9])b.box(x,y,2.454,.55,.022,.014,'#86928f',29);}
    b.box(0,7.25,1.2,20.8,1.0,3.0,C.metal,24);for(let i=0;i<9;i++)b.box(0,5.5+i*.14,1.35,20.2,.055,2.8,C.frame,29);
    b.box(0,.06,-1.3,20.8,.12,8.6,C.frame,10);b.noPlant(0,-1.3,20.8,8.6);if(b.lettering)b.lettering('生命科学学院',0,7.35,2.74,9.0,.63,0,'#5e5841');
   });
   const approach=entranceApproach(Y.CAMPUS?.features.find(q=>q.properties.id==='way/33457409'));
   if(approach){const outline=[approach.front[0],approach.front[1],approach.roadEdge[1],approach.roadEdge[0]];add('006-south-entry-approach',F.surface({type:'Polygon',coordinates:[[...outline,outline[0]]]},.12),'#c1c2b8',7,id);const xs=outline.map(p=>p[0]),zs=outline.map(p=>p[1]),lo=[Math.min(...xs),Math.min(...zs)],hi=[Math.max(...xs),Math.max(...zs)];b.noPlant((lo[0]+hi[0])/2,(lo[1]+hi[1])/2,hi[0]-lo[0],hi[1]-lo[1]);}
   frame(34.8,58.403,0,()=>{for(let j=0;j<4;j++){b.box(0,1.9+j*3.8,.2,.8,2.5,.16,'#59625f',24);for(let i=0;i<12;i++)b.box(0,.75+j*3.8+i*.20,.33,1.05,.055,.17,C.frame,29);}});
   return{strategy:'building006-v46',floors:6,sourceOutline:true,openFifthGallery:true,heightFitted:true,orientationInferred:true};
  }
  A.render=function(b,f,add){return f.properties.id===ID?render(b,f,add):prev(b,f,add);};Y.Building006={id:ID,render,world,local,pieces,heights:H,entranceApproach};
 }

 // --- 007: Guanghua School of Management New Building ---
 {const prev=A.render,ID='relation/13068022',R=Math.atan2(3.288,68.708),O=[116.26,258.2],world=BK.world(O,R),local=BK.local(O,R),pieces=(f,box)=>BK.pieces(f,box,local);
  const C={brick:'#858480',stone:'#d2ccc4',glass:'#829595',frame:'#dce1d9',roof:'#686e6e',rock:'#74766d'},H={low:11.4,main:19,ridge:22.1,bridgeBase:4.3,bridgeTop:7.9};
  function render(b,f,add){const id=f.properties.pickId;b.id=id;
   const vertex=(u,y,v)=>{const p=world(u,v);return[p[0],y,p[1]];};
   const block=(name,box,base,top,color=C.brick)=>{const ps=pieces(f,box);mkPolyBox(id,vertex,()=>ps,f,'007-'+name,box,base,top,color,color===C.glass?28:color===C.brick?30:24,add,C.roof,22,true);return ps;};
   const frame=(u,v,ang,fn)=>{const p=world(u,v);b.local(p[0],0,p[1],R+ang,fn);};
   const win=(x,y,w,h,z=.09)=>{b.box(x,y,z,w+.15,h+.15,.14,C.frame,29);b.box(x,y,z+.09,w,h,.035,C.glass,28);for(const t of[-.25,0,.25])if(w>2||t===0)b.box(x+w*t,y,z+.12,.055,h,.055,C.frame,29);b.box(x,y-h*.18,z+.12,w,.055,.055,C.frame,29);};
   for(const q of[['north-low',[-5,-5,24,16.25],0,H.low,C.stone],['north-main',[24,-5,75,16.25],0,H.main],['south-low-core',[-5,45.3,56.65,65.5],0,H.low,C.brick],['south-front-west',[-5,65.5,9.5,70],0,H.low,C.stone],['south-colonnade-lintel',[9.5,65.5,49.5,70],7.4,H.low,C.stone],['south-front-east',[49.5,65.5,56.65,70],0,H.low,C.stone],['east-core-upper',[28,16.25,69,45.3],3.65,H.main],['east-core-back',[59.4,16.25,66.6,45.3],0,3.65],['west-entry-north-solid',[28,16.25,59.4,27.1],0,3.65],['west-entry-south-solid',[28,32.1,59.4,45.3],0,3.65],['east-entry-header-strip',[66.6,16.25,69,45.3],3.5,3.65],['east-core-entry-north',[66.6,16.25,69,27.2],0,3.5],['east-core-entry-south',[66.6,33.8,69,45.3],0,3.5],['east-core-south',[56.65,45.3,69,70],0,H.main],['east-front-north',[69,16.25,75,24],0,H.main],['east-entry-lintel',[69,24,75,37],7.6,H.main],['east-front-south',[69,37,75,70],0,H.main]])block(...q);
   const bridge=block('glass-bridge',[0,16.25,28,45.3],H.bridgeBase,H.bridgeTop,C.glass);
   const q=[[24.5,-1.6],[72.1,-1.6],[72.1,67.4],[59.2,67.4],[59.2,14.8],[24.5,14.8]],v=(p,y)=>vertex(p[0],y,p[1]),e=q.map(p=>v(p,19.2)),elbow=v([65.65,6.6],22.1),west=v([32.0,6.6],22.1),south=v([65.65,59.5],22.1),roof=new G.Geometry();
   roof.quad(e[0],e[1],elbow,west);roof.quad(e[1],e[2],south,elbow);roof.tri(e[2],e[3],south);roof.quad(e[3],e[4],elbow,south);roof.quad(e[4],e[5],west,elbow);roof.tri(e[5],e[0],west);
   add('007-main-L-roof',roof,C.roof,2,id);
   const bridgeRoof=new G.Geometry();for(const p of bridge)for(let i=1;i<p.length-1;i++)bridgeRoof.tri(...[p[0],p[i],p[i+1]].map(pt=>v(pt,8.0+.55*Math.max(0,1-Math.abs(pt[0]-25.1)/2.7))));
   add('007-sloped-glass-bridge-roof',bridgeRoof,C.glass,28,id);
   for(const u of[22.74,27.50])frame(u,16.4,u<25?-Math.PI/2:Math.PI/2,()=>{const sg=u<25?1:-1;for(let j=0;j<15;j++)b.box(sg*(.8+j*1.88),6.1,.035,.065,3.5,.10,C.frame,29);b.box(sg*14.4,5.0,.03,28.8,.10,.10,C.frame,29);b.box(sg*14.4,7.6,.03,28.8,.09,.1,C.frame,29);});
   for(const vv of[18.7,42.7])frame(25.1,vv,0,()=>b.box(0,2.15,0,.55,4.3,.55,C.stone,24));
   for(const[u,vv]of[[0,13.93],[11.94,16.23]])frame(u,vv,0,()=>{for(let j=0;j<3;j++){for(let i=0;i<2;i++)win(2.8+i*5.4,2+j*3.8,4.3,2.35);b.box(5.8,3.8*(j+1)-.12,.04,11.6,.24,.24,C.stone,24);}});
   frame(22.5,45.6,Math.PI,()=>{for(let j=0;j<3;j++){for(let i=0;i<4;i++)win(2.2+i*5.5,2+j*3.8,4.45,2.35);b.box(11.4,3.8*(j+1)-.12,.02,23,.24,.24,C.stone,24);}});
   const boundary=(a,c,fn)=>{const dx=c[0]-a[0],dz=c[1]-a[1];b.local(a[0],0,a[1],Math.atan2(-dz,dx),()=>fn(Math.hypot(dx,dz)));};
   const courtWindows=(len,high=false)=>{b.box(len/2,5.7,.055,len-.10,11.4,.14,C.stone,24);const n=Math.max(1,Math.floor(len/4.8)),step=(len-1.3)/n,w=Math.min(4.1,step-.6);for(let j=0;j<3;j++){for(let i=0;i<n;i++)win(.65+(i+.5)*step,2+j*3.8,w,2.35);b.box(len/2,3.8*(j+1)-.12,.08,len-.12,.24,.18,C.stone,24);}if(high){b.box(len/2,17.1,.055,len-.10,3.8,.14,C.stone,24);for(let i=0;i<n;i++){const x=.65+(i+.5)*step;win(x,13.45,Math.min(1.65,w),1.45);win(x,17.2,Math.min(2.3,w),1.8);}}};
   const inner=F.polygons(f.geometry)[0][1],sourceOuter=F.polygons(f.geometry)[0][0],courtOuter=[sourceOuter[23],sourceOuter[22],sourceOuter[21],sourceOuter[20],inner[0],inner[5],inner[4],inner[3],inner[2],inner[1],sourceOuter[19],sourceOuter[18],sourceOuter[23]].map(local);
   const lawns=[[4,21,18.5,40.5],[34,23,48,38]],rect=([a,c,d,e])=>[[a,c],[d,c],[d,e],[a,e],[a,c]],court=[courtOuter,...lawns.map(rect)],brickFloor=new G.Geometry(),stoneBands=new G.Geometry();
   const bandU=[2.5,20.5,25.1,30.5,51.5,55.4],bandV=[18.4,42.7],halfBand=.12,cuts=(min,max,bs)=>[min,...bs.flatMap(x=>[x-halfBand,x+halfBand]),max].sort((a,b)=>a-b),us=cuts(-3,60,bandU),vs=cuts(13,46,bandV);
   for(const tri of F.capTriangles(court))for(let i=1;i<us.length;i++)for(let j=1;j<vs.length;j++){let poly=tri;for(const[axis,k,g]of[[0,us[i-1],true],[0,us[i],false],[1,vs[j-1],true],[1,vs[j],false]])if(poly.length)poly=BK.clip(poly,axis,k,g);if(poly.length<3||Math.abs(F.area([...poly,poly[0]]))<1e-8)continue;const midU=(us[i-1]+us[i])/2,midV=(vs[j-1]+vs[j])/2,mesh=bandU.some(x=>Math.abs(midU-x)<halfBand)||bandV.some(x=>Math.abs(midV-x)<halfBand)?stoneBands:brickFloor;for(let k=1;k<poly.length-1;k++){const pts=[poly[0],poly[k],poly[k+1]];mesh.tri(...pts.map(([u,v])=>vertex(u,.12,v)),pts.map(([u,v])=>[u,v*.5]));}}
   add('007-court-brick',brickFloor,'#966653',31,id);add('007-court-bands',stoneBands,'#c9c4b5',10,id);
   for(const[u0,v0,u1,v1]of lawns)frame((u0+u1)/2,(v0+v1)/2,0,()=>{b.box(0,.085,0,u1-u0,.11,v1-v0,'#647b48',0);for(const x of[-(u1-u0)/2,(u1-u0)/2])b.box(x,.135,0,.14,.11,v1-v0+.14,C.stone,10);for(const z of[-(v1-v0)/2,(v1-v0)/2])b.box(0,.135,z,u1-u0-.14,.11,.14,C.stone,10);});
   frame(27,30,0,()=>b.noPlant(0,0,60,33));boundary(inner[0],inner[5],len=>courtWindows(len,true));boundary(inner[2],inner[1],len=>courtWindows(len));
   for(const[a,c]of[[inner[3],inner[2]],[inner[4],inner[3]]])boundary(a,c,len=>{for(let j=0;j<5;j++)win(len/2,2+j*3.8,Math.min(.9,len-.9),1.65);});
   const quietEnd=(a,c,floors=3)=>boundary(a,c,len=>{const n=Math.max(1,Math.floor(len/4.3)),step=(len-.8)/n;if(floors===5)b.box(len/2,17.1,.055,len-.1,3.8,.14,C.stone,24);for(let i=0;i<n;i++)for(let j=0;j<floors;j++)win(.4+(i+.5)*step,2+j*3.8,Math.min(2.5,step-.6),2.0);});
   quietEnd(sourceOuter[0],sourceOuter[23]);quietEnd(sourceOuter[18],sourceOuter[17]);
   const southAt=u=>{const a=sourceOuter[15],c=sourceOuter[14],aa=local(a),cc=local(c),t=(u-aa[0])/(cc[0]-aa[0]);return[a[0]+t*(c[0]-a[0]),a[1]+t*(c[1]-a[1])];};
   quietEnd(southAt(1.7),southAt(9.25));quietEnd(southAt(49.75),southAt(56.4));quietEnd(southAt(56.9),southAt(73.05),5);
   for(const[u,v0,v1]of[[24,-2.9,16.15],[56.65,45.55,68.45]])boundary(world(u,v0),world(u,v1),len=>{b.box(len/2,17.1,.055,len-.1,3.8,.14,C.stone,24);const n=Math.max(1,Math.floor(len/4.3)),step=(len-.8)/n;for(let i=0;i<n;i++){const x=.4+(i+.5)*step;win(x,13.45,2.1,1.9);win(x,17.2,2.3,1.8);}});
   frame(56.45,29.6,-Math.PI/2,()=>{
    for(const x of[-7.65,7.65])b.box(x,1.825,-.24,10.3,3.65,.42,C.stone,24);b.box(0,4.25,-.24,25.6,1.2,.42,C.stone,24);b.box(0,10.925,-.24,25.6,.95,.42,C.stone,24);
    for(const[lo,hi]of[[-12.8,-5.45],[-3.25,-2.4],[2.4,3.25],[5.45,12.8]])b.box((lo+hi)/2,7.65,-.24,hi-lo,5.6,.42,C.stone,24);
    b.box(0,17.1,-.24,25.6,3.8,.42,C.stone,24);for(const x of[-6.0,6.0])b.cyl(x,.12,-.10,.42,11.15,C.stone,20,1,24);
    const doorFrame='#48524e',doorGlass='#657a74',base=.18,top=3.65,z=.075,bay=4.9/4;
    for(let i=0;i<4;i++){const x=-2.45+(i+.5)*bay;b.box(x,(base+3.23)/2,z,bay-.08,3.23-base-.07,.045,doorGlass,28);b.box(x,(3.23+top)/2,z,bay-.075,top-3.23-.07,.045,doorGlass,28);}
    for(const x of[-2.45,-bay,bay,2.45])b.box(x,(base+top)/2,z+.025,.065,top-base,.10,doorFrame,29);for(const x of[-.03,.03])b.box(x,(base+3.23)/2,z+.025,.045,3.23-base,.10,doorFrame,29);
    b.box(0,(3.23+top)/2,z+.025,.065,top-3.23,.10,doorFrame,29);for(const y of[base,3.23,top])b.box(0,y,z+.025,4.9,.075,.10,doorFrame,29);
    for(const x of[-.16,.16]){b.beam([x,1.1,z+.13],[x,1.62,z+.13],.015,doorFrame,29);for(const y of[1.15,1.57])b.beam([x,y,z+.025],[x,y,z+.13],.012,doorFrame,29);}
    b.box(0,.15,-1.13,4.9,.06,3.66,C.stone,10);b.noPlant(0,-1.13,4.9,3.66);for(const x of[-9,-4.7,4.7,9])win(x,2.2,2.2,2.9,.04);
    const hallHighWindow=(x,width,divs)=>{const low=4.85,high=10.45,zz=-.13,ys=Array.from({length:6},(_,i)=>low+(high-low)*i/5),xs=divs.map(t=>x+t*width);for(let i=1;i<xs.length;i++)for(let j=1;j<ys.length;j++)b.box((xs[i-1]+xs[i])/2,(ys[j-1]+ys[j])/2,zz,xs[i]-xs[i-1]-.055,ys[j]-ys[j-1]-.055,.035,C.glass,28);for(const xx of xs)b.box(xx,7.65,zz+.045,.055,high-low,.065,C.frame,29);for(const yy of ys)b.box(x,yy,zz+.045,width+.055,.055,.065,C.frame,29);for(const xx of[x-width/2-.05,x+width/2+.05])b.box(xx,7.65,-.13,.10,high-low+.20,.22,C.stone,24);b.box(x,high+.05,-.13,width,.10,.22,C.stone,24);b.box(x,low-.09,-.02,width+.25,.18,.38,C.stone,24);};
    hallHighWindow(0,4.8,[-.5,-.38,-.13,.13,.38,.5]);for(const x of[-4.35,4.35])hallHighWindow(x,2.2,[-.5,-.25,.25,.5]);
    for(const x of[-10.2,10.2])for(const yy of[5.9,9.3])win(x,yy,.85,1.3,.04);for(let j=0;j<11;j++)win(-12.5+j*2.5,17.2,1.9,1.8,.02);for(let j=0;j<10;j++)win(-11.5+j*2.5,13.5,1.1,1.15,.02);
   });
   frame(73.20,30.5,Math.PI/2,()=>{
    for(const x of[-4.8,4.8]){b.cyl(x,.28,-.25,.70,7.1,C.stone,24,1,24);b.cyl(x,.28,-.25,.79,.42,C.stone,24,1,24);}
    for(const yy of[6.55,7.55])b.box(0,yy,-.05,12.8,.55,1.35,C.stone,24);
    const base=.415,z=-4.02,width=6.2,bay=width/6,leafH=2.85,transom=.85,fc='#c3c3ab',gl='#566e6c',bar=(x,y,zz,w,h,d=.095)=>b.box(x,y,zz,w,h,d,fc,29);
    for(let i=0;i<6;i++){const x=-width/2+(i+.5)*bay;b.box(x,base+leafH+transom/2,z,bay-.07,transom-.07,.045,gl,28);if(i===0||i===5)b.box(x,base+leafH/2,z,bay-.07,leafH-.06,.045,gl,28);}
    for(let i=0;i<=6;i++)bar(-width/2+i*bay,base+leafH+transom/2,z,.065,transom);for(const x of[-width/2,-2*bay,2*bay,width/2])bar(x,base+leafH/2,z,.065,leafH);for(const y of[base,base+leafH,base+leafH+transom])bar(0,y,z,width,.07);
    for(let i=1;i<=4;i++){const centre=-width/2+(i+.5)*bay,side=i>=3?-1:1,hinge=centre-side*bay/2,ang=i===3?-1.12:0;b.local(hinge,base,z,ang,()=>{const cx=side*bay/2,w=bay-.035;b.box(cx,leafH/2,0,w-.075,leafH-.10,.045,gl,28);for(const dx of[-w/2,w/2])bar(cx+dx,leafH/2,.025,.045,leafH);for(const y of[.055,leafH-.04])bar(cx,y,.025,w,.08);const hx=cx+side*(w/2-.13);b.beam([hx,1.05,.12],[hx,1.62,.12],.017,fc,29);for(const y of[1.1,1.57])b.beam([hx,y,.02],[hx,y,.12],.013,fc,29);});}
    const signBase=base+leafH+transom;b.box(0,signBase+.61,z-.015,width+.15,1.22,.18,'#bdac77',24);
    if(b.lettering)b.lettering('光华管理学院',0,signBase+.61,z+.09,width-.22,.76,0,'#61482e');
    const upperBase=signBase+1.22,upperTop=6.27;for(let i=0;i<6;i++){const x=-width/2+(i+.5)*bay;b.box(x,(upperBase+upperTop)/2,z,bay-.06,upperTop-upperBase,.045,gl,28);bar(x-bay/2,(upperBase+upperTop)/2,z,.055,upperTop-upperBase);}
    bar(width/2,(upperBase+upperTop)/2,z,.055,upperTop-upperBase);b.box(0,(.12+base)/2,-3.4125,12.5,base-.12,6.375,C.stone,10);for(let j=0;j<3;j++)b.box(0,.10+j*.11,1.0-j*.40,12.5,.19,.85,C.stone,10);b.noPlant(0,-2.5875,12.5,8.025);
   });
   frame(29,68.2,0,()=>{b.box(0,7.65,-1.05,39,.65,2.6,C.stone,24);
    for(let i=0;i<7;i++){const x=-18+i*6;b.box(x,3.76,-.12,1.53,7.28,1.53,'#b7b4ab',24);for(let c=0;c<10;c++)b.box(x,.12+(c+.5)*.728,-.12,1.55,.719,1.55,C.stone,24);b.box(x,7.13,-1.02,1.55,.54,3.35,C.stone,24);}
    const southGlazing=(x,base,top,width,rails)=>{const z=-2.48,h=top-base;b.box(x,(base+top)/2,z,width,h,.04,C.glass,28);for(const dx of[-width/2,0,width/2])b.box(x+dx,(base+top)/2,z+.055,.065,h+.09,.095,C.frame,29);for(const y of[base,...rails,top])b.box(x,y,z+.055,width+.08,.065,.095,C.frame,29);b.box(x,base-.10,z-.02,width+.27,.17,.31,C.stone,24);for(const dx of[-width/2-.10,width/2+.10])b.box(x+dx,(base+top)/2,z-.025,.12,h+.27,.20,C.stone,24);};
    for(let i=0;i<6;i++){const x=-15+i*6;southGlazing(x,.42,3.48,2.65,[1.10,1.79,2.48,3.00]);southGlazing(x,4.55,6.95,2.65,[6.40]);}
    b.box(0,3.9,-2.3,38,.3,.18,C.stone,24);const floorRing=[[-27.6,.45],[-19.5,.45],[-19.5,-2.7],[20.5,-2.7],[20.5,.45],[27.65,.45],[27.65,3],[-27.6,3],[-27.6,.45]],floor=new G.Geometry();
    for(const tri of F.capTriangles([floorRing]))floor.tri(...tri.map(([x,z])=>[x,.12,z]),tri.map(([x,z])=>[x,z*.5]));
    b.mesh('007-south-portico-floor',floor,0,0,0,1,1,1,'#966653',31);for(let i=0;i<7;i++)b.box(-18+i*6,.123,1.83,.24,.006,2.34,'#c9c4b5',10);b.noPlant(0,.15,55.3,5.7);for(let i=0;i<8;i++)win(-18+i*5.1,9.65,2.4,1.8,.46);
   });
   const outer=F.polygons(f.geometry)[0][0].map(local);
   for(let i=1;i<outer.length;i++){const a=outer[i-1],c=outer[i];if(Math.max(a[1],c[1])>.5||c[0]-a[0]<3)continue;const len=c[0]-a[0],n=Math.max(1,Math.floor(len/4));frame(c[0],(a[1]+c[1])/2,Math.PI,()=>{for(let k=0;k<n;k++){const x=(k+.5)*len/n,floors=c[0]-x<24?3:5;for(let j=0;j<floors;j++)win(x,2+j*3.8,Math.min(2.3,len/n*.7),2);}});}
   frame(73.35,67.0,Math.PI/2,()=>{for(let i=0;i<13;i++){const vv=67-(i+.5)*4.9;for(let j=0;j<5;j++){if(vv>23&&vv<38&&j<2)continue;win((i+.5)*4.9,2+j*3.8,2.3,2.0);}}});
   frame(9.7,30.5,-Math.PI/2,()=>{const profile=[[-4,0],[-3.9,1.5],[-3.1,2.75],[-1.2,3.3],[1.2,3.12],[3.15,2.6],[4,.15]],g=new G.Geometry();for(const s of[-1,1])for(let i=1;i<profile.length-1;i++)g.tri(...[profile[0],profile[i],profile[i+1]].map(([x,y])=>[x,y,s*1.15]));for(let i=0;i<profile.length;i++){const a=profile[i],c=profile[(i+1)%profile.length];g.quad([a[0],a[1],-1.15],[c[0],c[1],-1.15],[c[0],c[1],1.15],[a[0],a[1],1.15]);}b.mesh('007-gandang-stone',g,0,.04,0,1,1,1,C.rock,10);if(b.lettering){b.lettering('敢',-1.55,2.05,1.18,1.0,.85,0,'#c4a850');b.lettering('当',-1.55,1.12,1.18,1.0,.85,0,'#c4a850');}});
   return{strategy:'building007-v46',floors:5,lowFloors:3,bridgeBase:4.3,sourceOutline:true};
  }
  A.render=function(b,f,add){return f.properties.id===ID?render(b,f,add):prev(b,f,add);};Y.Building007={id:ID,render,world,local,pieces,heights:H};
 }

 // --- 017: Dormitory 017 ---
 {const prev=A.render,ID='way/226704234',O=[-384.257,-45.935],R=Math.atan2(1.499,58.279),W=58.298,D=21.830,mid=W/2,world=BK.world(O,R),local=BK.local(O,R),pieces=(f,box)=>BK.pieces(f,box,local);
  const C={wall:'#daddcf',stone:'#a9b1a7',red:'#743f34',frame:'#77483a',glass:'#788d80',roof:'#737d70',tile:'#909b8b',green:'#287368',blue:'#357292',gold:'#c3b773'},H={wall:8.70,eave:9.85,ridge:14.2,top:15.2},entrance={side:null,unplaced:true};
  function ridgeEnd(){const outline=[[-.38,0]],line=p=>outline.push(p),curve=(a,b,c)=>{const p=outline.at(-1);for(let i=1;i<=16;i++){const t=i/16,u=1-t;outline.push([0,1].map(k=>u*u*u*p[k]+3*u*u*t*a[k]+3*u*t*t*b[k]+t*t*t*c[k]));}};
   line([.38,0]);line([.40,.14]);line([.23,.29]);curve([.19,.47],[.37,.66],[.40,.86]);curve([.43,1.01],[.25,1.06],[.18,.90]);curve([.12,.79],[.10,.70],[.01,.65]);curve([-.09,.62],[-.13,.73],[-.12,.81]);line([-.09,.97]);line([-.20,1.03]);line([-.29,.98]);curve([-.26,.77],[-.35,.68],[-.36,.49]);curve([-.36,.34],[-.39,.28],[-.47,.20]);line([-.38,.11]);line([-.38,0]);
   const g=new G.Geometry(),back=-.18,front=.18;for(const t of F.capTriangles([outline])){g.tri(...[...t].reverse().map(([x,y])=>[x,y,front]));g.tri(...t.map(([x,y])=>[x,y,back]));}
   const ring=outline.slice(0,-1),ns=ring.map((a,i)=>{const c=ring[(i+1)%ring.length];return Y.M.norm([c[1]-a[1],a[0]-c[0],0]);}),join=(a,c)=>Y.M.dot(a,c)>.866?Y.M.norm(Y.M.add(a,c)):a;
   for(let i=0;i<ring.length;i++){const j=(i+1)%ring.length,a=ring[i],c=ring[j],n=ns[i],na=join(n,ns[(i+ring.length-1)%ring.length]),nb=join(n,ns[j]),p=[a[0],a[1],back],q=[c[0],c[1],back],r=[c[0],c[1],front],s=[a[0],a[1],front];g.tri(p,q,r,undefined,[na,nb,nb]);g.tri(p,r,s,undefined,[na,nb,na]);}
   return g;
  }
  function windowLattice(){const g=new G.Geometry(),bx=(x,y,w,h)=>{const l=x-w/2,r=x+w/2,bt=y-h/2,t=y+h/2,z=.024;g.quad([l,bt,z],[r,bt,z],[r,t,z],[l,t,z]);g.quad([r,bt,0],[l,bt,0],[l,t,0],[r,t,0]);g.quad([l,bt,0],[r,bt,0],[r,bt,z],[l,bt,z]);g.quad([l,t,z],[r,t,z],[r,t,0],[l,t,0]);g.quad([l,bt,0],[l,bt,z],[l,t,z],[l,t,0]);g.quad([r,bt,z],[r,bt,0],[r,t,0],[r,t,z]);};
   for(const r of[.34,.19]){for(const y of[-r,r])bx(0,y,2*r+.035,.035);for(const x of[-r,r])bx(x,0,.035,2*r-.035);}for(const s of[-1,1]){bx(s*.419,0,.162,.035);bx(0,s*.419,.035,.162);bx(s*.265,0,.15,.035);bx(0,s*.265,.035,.15);}return g;
  }
  function render(b,f,add){const id=f.properties.pickId;b.id=id;const vertex=(u,y,v)=>{const p=world(u,v);return[p[0],y,p[1]];};
   mkPolyBox(id,vertex,pieces,f,'017-original-ring-body',[-1,-1,61,24],0,H.wall,C.wall,24,add);
   const x0=-1.4,x1=W+1.4,z0=-1.4,z1=D+1.4,zm=D/2,g0=7,g1=W-7,roofY=v=>{const t=Math.max(0,1-Math.abs(v-zm)/(zm-z0));return 9.63+4.57*Math.pow(t,1.25)+.22*Math.pow(1-t,10);};
   const faces=[{name:'north',p:[[x0,z0],[x1,z0],[g1,zm],[g0,zm]],axis:1,y:p=>roofY(p[1])},{name:'south',p:[[g0,zm],[g1,zm],[x1,z1],[x0,z1]],axis:1,y:p=>roofY(p[1])},{name:'west',p:[[x0,z0],[g0,zm],[x0,z1]],axis:0,y:p=>roofY(z0+(p[0]-x0)/(g0-x0)*(zm-z0))},{name:'east',p:[[g1,zm],[x1,z0],[x1,z1]],axis:0,y:p=>roofY(z0+(x1-p[0])/(x1-g1)*(zm-z0))}];
   for(const q of faces){const mesh=new G.Geometry(),ax=q.axis,lo=Math.min(...q.p.map(p=>p[ax])),hi=Math.max(...q.p.map(p=>p[ax]));for(let j=0;j<32;j++){const p=BK.clip(BK.clip(q.p,ax,lo+(hi-lo)*j/32,true),ax,lo+(hi-lo)*(j+1)/32,false);for(let i=1;i<p.length-1;i++)mesh.tri(...[p[0],p[i],p[i+1]].map(pt=>vertex(pt[0],q.y(pt),pt[1])));}add('017-hip-roof-'+q.name,mesh,C.roof,25,id);Y.RoofTiles.render(b,q,{origin:O,rotation:R,key:'017',color:C.tile,eaveHigh:q.name==='south'||q.name==='east',offset:.1});}
   b.local(O[0],0,O[1],R,()=>{
    CK.group(b,'017-','ridge-and-end-ornaments',()=>{b.box(mid,14.27,zm,g1-g0+.3,.22,.38,C.tile,25);for(const[x,s]of[[g0,1],[g1,-1]])b.mesh('017-ridge-end',b.geo('017-ridge-end',ridgeEnd),x,14.27,zm,1,.90,1,C.tile,25,0,s<0?Math.PI:0);for(const east of[false,true])for(const south of[false,true])for(let j=0;j<24;j++){const t=j/24,tt=(j+1)/24,x=east?x1-(x1-g1)*t:x0+(g0-x0)*t,xx=east?x1-(x1-g1)*tt:x0+(g0-x0)*tt,v=south?z1-(z1-zm)*t:z0+(zm-z0)*t,vv=south?z1-(z1-zm)*tt:z0+(zm-z0)*tt;b.beam([x,roofY(v)+.06,v],[xx,roofY(vv)+.06,vv],.13,C.tile,25);}});
    const lattice=(x,y,z,w,h)=>{const cnt=w<2.5?2:w>3.2?4:3,sp=w/cnt,top=y+h/2,tr=top-.65;b.box(x,y,z,w,h,.07,C.glass,5);for(let i=0;i<=cnt;i++)b.box(x-w/2+i*sp,y,z+.07,.065,h+.08,.11,C.frame,20);for(const yy of[y-h/2,y+.10,tr,top])b.box(x,yy,z+.07,w+.10,.065,.11,C.frame,20);for(let i=0;i<cnt;i++)b.mesh('017-window-transom-grid',b.geo('017-window-transom-grid',windowLattice),x-w/2+(i+.5)*sp,(top+tr)/2,z+.095,sp-.065,.65-.065,1,C.frame,20);};
    const breaks=[.35,8.10,15.85,23.60,34.70,42.45,50.20,W-.35];
    for(const north of[true,false])b.local(north?W:0,0,north?0:D,north?Math.PI:0,()=>{
     CK.group(b,'017-',(north?'north':'south')+'-two-storey-windows',()=>{for(let i=1;i<breaks.length;i++){const a=breaks[i-1],c=breaks[i],sp=c-a;if(i===4){if(!north){const mx=(a+c)/2;lattice(mx,6.52,.02,3.35,3.03);for(const x of[a+1.65,c-1.65])for(const y of[2.40,6.52])lattice(x,y,.02,2.35,3.03);b.box(mx,1.72,.04,3.10,3.20,.14,C.red,20);b.box(mx,1.68,.12,2.50,2.80,.08,C.frame,20);b.box(mx,1.68,.15,2.25,2.60,.04,C.glass,5);for(let k=0;k<3;k++){const h=.16*(3-k);b.box(mx,h/2,.95+k*.36,4.20,h,.38,C.stone,24);}}else for(const y of[2.40,6.52]){for(const x of[a+1.65,c-1.65])lattice(x,y,.02,2.35,3.03);lattice((a+c)/2,y,.02,3.35,3.03);}}else for(const x of[a+sp*.265,a+sp*.735])for(const y of[2.40,6.52])lattice(x,y,.02,sp*.36,3.03);}});
     CK.group(b,'017-',(north?'north':'south')+'-continuous-red-columns',()=>{for(const x of breaks)b.cyl(x,.70,.18,.30,8.57,C.red,20,1,20);});
     CK.group(b,'017-','white-waist-plinth',()=>{b.box(mid,4.48,.065,W,.94,.17,C.wall,24);for(const y of[4.0,4.96])b.box(mid,y,.13,W,.09,.22,'#c8d2c9',24);b.box(mid,.36,.035,W,.72,.11,C.stone,24);});
     CK.group(b,'017-','painted-eave',()=>{b.box(mid,8.84,.2,W+.6,.56,.7,C.green,20);b.box(mid,9.26,.28,W+.9,.24,.9,C.red,20);for(let i=1;i<breaks.length;i++){const a=breaks[i-1],c=breaks[i],x=(a+c)/2,w=c-a-.55;b.box(x,8.86,.58,w,.34,.08,C.blue,20);for(const yy of[8.67,9.05])b.box(x,yy,.64,w,.045,.055,C.gold,9);b.box(x,8.86,.65,w*.56,.17,.06,'#c9d6be',24);for(const s of[-1,1]){b.box(x+s*w*.36,8.86,.65,.45,.20,.055,C.green,20);b.box(x+s*w*.36,8.86,.69,.18,.10,.045,C.gold,9);}}for(const x of breaks){b.box(x,9.05,.48,.61,.32,.64,C.green,20);b.box(x,9.30,.57,.92,.18,.85,C.blue,20);b.box(x,9.04,.81,.27,.18,.05,C.gold,9);}for(let x=.2;x<W;x+=.40){b.box(x,9.57,.67,.15,.15,1.37,C.red,20);b.box(x,9.57,1.37,.16,.14,.09,C.gold,9);}});
    });
   });
   const ring=F.polygons(f.geometry)[0][0],pos=F.area(ring)>0;for(let i=1;i<ring.length;i++){let a=ring[i-1],c=ring[i];if(pos)[a,c]=[c,a];const aa=local(a),cc=local(c);if(Math.abs(aa[1]-cc[1])<1)continue;const dx=c[0]-a[0],dz=c[1]-a[1],len=Math.hypot(dx,dz);b.local(a[0],0,a[1],Math.atan2(-dz,dx),()=>CK.group(b,'017-','short-ends',()=>{for(let j=0;j<3;j++)for(const y of[2.4,6.52]){const x=(j+.5)*len/3;b.box(x,y,.04,2.35,3.03,.09,C.glass,5);for(const xx of[x-1.18,x,x+1.18])b.box(xx,y,.11,.08,3.14,.10,C.frame,20);for(const yy of[y-1.515,y+.85,y+1.515])b.box(x,yy,.11,2.45,.08,.10,C.frame,20);}b.box(len/2,4.48,.06,len,.94,.17,C.wall,24);b.box(len/2,.36,.03,len,.72,.11,C.stone,24);b.box(len/2,8.84,.20,len,.56,.70,C.green,20);b.box(len/2,9.26,.28,len,.24,.9,C.red,20);for(let x=.2;x<len;x+=.4)b.box(x,9.57,.67,.15,.15,1.37,C.red,20);}));}
   return{strategy:'building017-v46',floors:null,visibleStoreys:2,sourceOutline:true,hipRoof:true,continuousColumns:true,entranceUnplaced:true,possibleRoofLevel:true,dimensionFitted:true};
  }
  A.render=function(b,f,add){return f.properties.id===ID?render(b,f,add):prev(b,f,add);};Y.Building017={id:ID,render,world,local,pieces,heights:H,entrance,windowLattice,ridgeEnd};
 }

 // --- 018: PKU Archives ---
 {const prev=A.render,ID='way/226704412',O=[-297.137,-83.953],R=Math.atan2(-35.342,.111),W=35.3422,D=19.088,mid=W/2,world=BK.world(O,R),local=BK.local(O,R),pieces=(f,box)=>BK.pieces(f,box,local);
  const C={wall:'#d5d9cd',stone:'#acb6ae',red:'#883e31',frame:'#864231',glass:'#70877d',roof:'#798374',tile:'#929d8b',green:'#387b70',blue:'#407b91',gold:'#b8b279'},H={wall:8.35,upper:10.35,eave:10.65,ridge:15.25,top:16.1};
  function entranceApproach(road){
   if(!road||road.geometry.type!=='LineString'||!(road.properties.width>0))return null;
   const ribbon=G.ribbon(road.geometry.coordinates,road.properties.width,.12).v,u0=mid-1.9,u1=mid+1.9,start=D+2.30;let best=null;
   for(let i=0;i<ribbon.length;i+=48)for(const[j,k]of[[0,8],[40,16]]){const a=local([ribbon[i+j],ribbon[i+j+2]]),c=local([ribbon[i+k],ribbon[i+k+2]]),du=c[0]-a[0];if(Math.abs(du)<1e-8)continue;const t0=(u0-a[0])/du,t1=(u1-a[0])/du;if(Math.min(t0,t1)<0||Math.max(t0,t1)>1)continue;const v0=a[1]+t0*(c[1]-a[1]),v1=a[1]+t1*(c[1]-a[1]);if(Math.min(v0,v1)<=start||Math.max(v0,v1)>start+12)continue;if(!best||v0+v1<best.v0+best.v1)best={v0,v1};}
   return best?{front:[world(mid-3.725,start),world(mid+3.725,start)],roadEdge:[world(u0,best.v0),world(u1,best.v1)]}:null;
  }
  let transomMesh;
  function transom(){if(transomMesh)return transomMesh;const g=new G.Geometry(),bar=(x,y,w,h)=>{const a=x-w/2,c=x+w/2,d=y-h/2,e=y+h/2,z=.5;g.quad([a,d,z],[c,d,z],[c,e,z],[a,e,z]);g.quad([c,d,-z],[a,d,-z],[a,e,-z],[c,e,-z]);g.quad([a,d,-z],[c,d,-z],[c,d,z],[a,d,z]);g.quad([a,e,z],[c,e,z],[c,e,-z],[a,e,-z]);g.quad([a,d,-z],[a,d,z],[a,e,z],[a,e,-z]);g.quad([c,d,z],[c,d,-z],[c,e,-z],[c,e,z]);};const t=.055;for(const r of[.47,.29]){for(const x of[-r,r])bar(x,0,t,2*r+t);for(const y of[-r,r])bar(0,y,2*r-t,t);}for(const x of[-.38,.38])bar(x,0,.18,t);for(const y of[-.38,.38])bar(0,y,t,.18);return(transomMesh=g);}
  function render(b,f,add){const id=f.properties.pickId;b.id=id;const vertex=(u,y,v)=>{const p=world(u,v);return[p[0],y,p[1]];};
   const upperPanels=(left,right,plane,name)=>CK.group(b,'018-',name,()=>{const bottom=8.62,top=10.05,cnt=Math.max(1,Math.round((right-left)/1.3)),step=(right-left)/cnt;b.box((left+right)/2,(bottom+top)/2,plane-.055,right-left,top-bottom,.11,C.red,20);for(const y of[bottom,top])b.box((left+right)/2,y,plane+.025,right-left+.08,.09,.10,C.frame,20);for(let j=0;j<cnt;j++){const x=left+(j+.5)*step,w=step-.12;b.box(x,9.335,plane+.013,w,1.19,.055,'#633a30',20);for(const xx of[x-w/2,x+w/2])b.box(xx,9.335,plane+.058,.045,1.26,.075,C.red,20);const iw=w-.25,ih=.93;for(const xx of[x-iw/2,x+iw/2])b.box(xx,9.335,plane+.087,.016,ih,.014,C.gold,20);for(const yy of[9.335-ih/2,9.335+ih/2])b.box(x,yy,plane+.087,iw,.016,.014,C.gold,20);}});
   const block=(name,box,base,top,col=C.wall)=>mkPolyBox(id,vertex,pieces,f,'018-'+name,box,base,top,col,24,add);
   block('body-north',[-1,-1,mid-1.8,D+1],0,H.wall);block('body-south',[mid+1.8,-1,W+1,D+1],0,H.wall);block('entry-back',[mid-1.8,-1,mid+1.8,D-1.2],0,H.wall);block('entry-lintel',[mid-1.8,D-1.2,mid+1.8,D+1],3.94,H.wall);block('upper-inset-shell',[2.2,.95,W-2.2,D-.95],8.52,H.upper,'#737b6c');
   for(const[a,c]of[[0,2.2],[W-2.2,W]])block('upper-end-pier-'+a,[a,-1,c,D+1],8.52,H.upper);
   block('upper-sill',[-1,-1,W+1,D+1],8.35,8.52,C.red);
   const x0=-1.35,x1=W+1.35,z0=-1.35,z1=D+1.35,zm=D/2,g0=5,g1=W-5,roofY=v=>{const t=Math.max(0,1-Math.abs(v-zm)/(zm-z0));return 10.38+4.87*Math.pow(t,1.35)+.27*Math.pow(1-t,10);},cut=z0+.6*(zm-z0),far=D-cut,shoulder=roofY(cut);
   const faces=[{name:'east-long',p:[[x0,z0],[x1,z0],[g1,cut],[g1,zm],[g0,zm],[g0,cut]],axis:1,y:p=>roofY(p[1])},{name:'west-long',p:[[g0,zm],[g1,zm],[g1,far],[x1,z1],[x0,z1],[g0,far]],axis:1,y:p=>roofY(p[1])},{name:'north-lower-hip',p:[[x0,z0],[g0,cut],[g0,far],[x0,z1]],axis:0,y:p=>roofY(z0+(p[0]-x0)/(g0-x0)*(cut-z0))},{name:'south-lower-hip',p:[[g1,cut],[x1,z0],[x1,z1],[g1,far]],axis:0,y:p=>roofY(z0+(x1-p[0])/(x1-g1)*(cut-z0))}];
   for(const q of faces){const mesh=new G.Geometry(),ax=q.axis,lo=Math.min(...q.p.map(p=>p[ax])),hi=Math.max(...q.p.map(p=>p[ax]));for(let j=0;j<30;j++){const p=BK.clip(BK.clip(q.p,ax,lo+(hi-lo)*j/30,true),ax,lo+(hi-lo)*(j+1)/30,false);if(p.length<3)continue;for(const tri of F.capTriangles([[...p,p[0]]])){if(F.area([...tri,tri[0]])>0)tri.reverse();mesh.tri(...tri.map(pt=>vertex(pt[0],q.y(pt),pt[1])));}}add('018-roof-envelope-'+q.name,mesh,C.roof,25,id);Y.RoofTiles.render(b,q,{origin:O,rotation:R,key:'018',color:C.tile,eaveHigh:q.name==='west-long'||q.name==='south-lower-hip',offset:.10});}
   b.local(O[0],0,O[1],R,()=>{
    for(const[u,dir]of[[g0,-1],[g1,1]])CK.group(b,'018-','raised-gable-'+(dir<0?'north':'south'),()=>{
     const fc=new G.Geometry(),ol=[[cut,shoulder],[far,shoulder]];for(let j=1;j<32;j++)ol.push([far-(far-cut)*j/32,roofY(far-(far-cut)*j/32)]);
     for(const t of F.capTriangles([[...ol,ol[0]]]))for(const s of[-1,1]){const q=t.map(([v,y])=>[u+s*.07,y,v]);if(Y.M.cross(Y.M.sub(q[1],q[0]),Y.M.sub(q[2],q[0]))[0]*s<0)q.reverse();fc.tri(...q);}
     for(let j=0;j<ol.length;j++){const a=ol[j],c=ol[(j+1)%ol.length];fc.quad([u-.07,a[1],a[0]],[u+.07,a[1],a[0]],[u+.07,c[1],c[0]],[u-.07,c[1],c[0]]);}
     b.mesh('018-gable-panel',fc,0,0,0,1,1,1,C.red,20);
     const x=u+dir*.105,margin=.25;for(let v=cut+margin;v<far-margin;v+=.23){const top=roofY(v)-.20;if(top>shoulder+.12)b.box(x,(top+shoulder+.12)/2,v,.035,top-shoulder-.12,.027,C.gold,20);}
     for(let y=shoulder+.15;y<H.ridge-.20;y+=.23){let a=cut,e=zm;for(let j=0;j<24;j++){const v=(a+e)/2;if(roofY(v)<y+.20)a=v;else e=v;}const v=Math.max(cut+margin,e);if(v<zm)b.box(x,y,zm,.035,.027,D-2*v,C.gold,20);}
     for(let j=0;j<32;j++){const a=cut+(far-cut)*j/32,c=cut+(far-cut)*(j+1)/32;b.beam([u+dir*.14,roofY(a)-.02,a],[u+dir*.14,roofY(c)-.02,c],.14,C.red,20);}
     b.box(u+dir*.14,shoulder+.04,zm,.15,.16,far-cut+.15,C.red,20);
    });
    CK.group(b,'018-','roof-ridge',()=>{b.box(mid,15.31,zm,g1-g0+.3,.16,.30,C.tile,25);for(const x of[g0,g1]){b.box(x,15.61,zm,.22,.46,.25,C.tile,25);b.sphere(x,15.94,zm,.17,.15,.17,C.tile,25,0,true);}});
    const win=(x,y,z,w,h)=>{b.box(x,y,z,w,h,.075,C.glass,5);for(const xx of[x-w/2,x-w/6,x+w/6,x+w/2])b.box(xx,y,z+.07,.055,h+.09,.11,C.frame,20);for(const yy of[y-h/2,y-.12,y+h/2-.52,y+h/2])b.box(x,yy,z+.07,w+.10,.055,.11,C.frame,20);const cnt=w<2?3:6,cell=(w-.16)/cnt;for(let j=0;j<cnt;j++)b.mesh('018-transom-grid',transom(),x-w/2+.08+(j+.5)*cell,y+h/2-.26,z+.10,cell-.06,.40,.035,C.frame,20);};
    for(const east of[true,false])b.local(east?W:0,0,east?0:D,east?Math.PI:0,()=>{
     const pos=[4.35,9.68,15.0,20.32,25.65,30.98];
     CK.group(b,'018-',(east?'east':'west')+'-tall-windows',()=>{for(const x of pos)for(const y of[2.28,6.14])if(east||y>3||Math.abs(x-mid)>4)win(x,y,.025,3.58,2.97);});
     CK.group(b,'018-','white-bands-and-piers',()=>{if(east)b.box(mid,.38,.025,W,.76,.10,C.stone,24);else for(const s of[-1,1])b.box(mid+s*(W/4+.9),.38,.025,W/2-1.8,.76,.10,C.stone,24);if(east)b.box(mid,4.15,.055,W,.63,.16,C.wall,24);else for(const s of[-1,1])b.box(mid+s*(W/4+1.7),4.15,.055,W/2-3.4,.63,.16,C.wall,24);for(const x of[1.18,W-1.18])b.box(x,4.3,.09,1.65,8.0,.14,C.wall,24);for(const y of[3.82,4.48])if(east)b.box(mid,y,.13,W,.075,.14,'#bdc8bd',24);else for(const s of[-1,1])b.box(mid+s*(W/4+1.7),y,.13,W/2-3.4,.075,.14,'#bdc8bd',24);});
     CK.group(b,'018-','cross-level-red-posts',()=>{for(const x of[1.45,6.98,12.31,17.65,22.98,28.31,33.89])if(!east&&Math.abs(x-mid)<.1)b.box(x,7.56,.16,.25,5.32,.24,C.red,20);else b.box(x,5.30,.16,.25,9.84,.24,C.red,20);});
     upperPanels(2.2,W-2.2,-.84,(east?'east':'west')+'-upper-wood-panels');
     CK.group(b,'018-','painted-deep-eave',()=>{b.box(mid,8.42,.24,W,.34,.46,C.blue,20);for(let x=1.1;x<W;x+=2.2){b.box(x,8.43,.51,1.67,.17,.06,C.green,20);b.box(x,8.43,.55,1.21,.035,.05,C.gold,9);}b.box(mid,10.22,.24,W+.7,.22,.70,C.red,20);b.box(mid,10.44,.37,W+.9,.15,.88,C.green,20);for(let x=.2;x<W;x+=.38){b.box(x,10.54,.62,.14,.14,1.40,C.red,20);b.box(x,10.54,1.33,.15,.14,.07,C.gold,9);}});
    });
    b.local(0,0,D,0,()=>CK.group(b,'018-','west-entry',()=>{const pl=-.22,pane=(l,r,bt,tp)=>{b.box((l+r)/2,(bt+tp)/2,pl-.065,r-l,tp-bt,.045,'#344540',5);for(let x=l+.13;x<r-.02;x+=.20)b.box(x,(bt+tp)/2,pl,.017,tp-bt,.035,C.frame,20);for(const sl of[-.70,.70]){const h=tp-bt,lo=Math.min(l,l-sl*h),hi=Math.max(r,r-sl*h);for(let x=Math.ceil(lo/.20)*.20;x<hi;x+=.20){const a=(l-x)/sl,c=(r-x)/sl,lw=Math.max(0,Math.min(a,c)),hg=Math.min(h,Math.max(a,c));if(hg-lw>.02)b.beam([x+sl*lw,bt+lw,pl],[x+sl*hg,bt+hg,pl],.012,C.frame,20);}}};
     for(const[l,r]of[[mid-1.68,mid-1.13],[mid-1.11,mid-.01],[mid+.01,mid+1.11],[mid+1.13,mid+1.68]]){const x=(l+r)/2,w=r-l;for(const e of[l+.04,r-.04])b.box(e,2.30,pl,.08,3.16,.13,C.red,20);b.box(x,.99,pl-.01,w-.08,.54,.11,C.red,20);for(const y of[1.28,3.02,3.87])b.box(x,y,pl,w,.10,.14,C.red,20);pane(l+.08,r-.08,1.34,2.96);pane(l+.08,r-.08,3.08,3.81);}
     for(const x of[mid-1.77,mid+1.77])b.box(x,2.32,pl,.12,3.24,.23,C.red,20);b.box(mid,3.94,pl,3.66,.13,.25,C.red,20);b.box(mid,.66,-.60,3.6,.12,1.20,C.stone,24);
     for(const s of[-1,1]){const x=mid+s*2.60;b.box(x,2.31,.03,1.08,3.12,.08,C.glass,5);for(const xx of[x-.58,x+.58])b.box(xx,2.31,.11,.09,3.30,.13,C.frame,20);for(const yy of[.72,2.99,3.9])b.box(x,yy,.11,1.25,.09,.14,C.frame,20);for(const yy of[1.86,3.45])b.mesh('018-entry-side-window-fret',transom(),x,yy,.14,.98,yy<3?2.08:.68,.034,C.frame,20);b.box(mid+s*1.97,3.71,.25,.13,.37,.16,'#414b43',9);b.box(mid+s*1.97,3.72,.39,.18,.27,.20,'#bec5b0',5);for(const y of[3.54,3.90])b.box(mid+s*1.97,y,.39,.24,.055,.25,'#414b43',9);}
     b.box(mid+.09,2.97,pl+.10,.32,.034,.055,'#68736a',9);b.box(mid+.25,2.97,pl+.12,.025,.10,.06,'#68736a',9);b.box(mid,4.48,.14,3.45,.65,.16,C.red,20);b.sign('北京大学档案馆',mid,4.48,.24,3.15,.46);
     const uv=b.signs.get('北京大学档案馆_false'),px=uv[0]*4096,py=(1-uv[1])*4096-128;b.ctx.fillStyle=C.red;b.ctx.fillRect(px,py,512,128);b.ctx.fillStyle='#657c70';b.ctx.font='600 60px "Noto Serif CJK SC","Songti SC",serif';b.ctx.textAlign='center';b.ctx.textBaseline='middle';b.ctx.fillText('北京大学档案馆',px+256,py+65);
     for(const[nr,fr,tp]of[[0,1.22,.72],[1.22,1.58,.54],[1.58,1.94,.36],[1.94,2.30,.18]])b.box(mid,tp/2,(nr+fr)/2,7.45,tp,fr-nr,C.stone,24);
    }));
   });
   const approach=entranceApproach(Y.CAMPUS?.features.find(q=>q.properties.id==='way/240825494'));
   if(approach){const ol=[approach.front[0],approach.front[1],approach.roadEdge[1],approach.roadEdge[0]],m=new G.Geometry(),v=ol.map((p,i)=>[p[0],i<2?.025:.12,p[1]]);m.quad(v[0],v[3],v[2],v[1]);add('018-west-entry-approach',m,'#aeb0a2',7,id);}
   const ring=F.polygons(f.geometry)[0][0],pos=F.area(ring)>0;for(let i=1;i<ring.length;i++){let a=ring[i-1],c=ring[i];if(pos)[a,c]=[c,a];const aa=local(a),cc=local(c);if(Math.abs(aa[0]-cc[0])>1)continue;const dx=c[0]-a[0],dz=c[1]-a[1],len=Math.hypot(dx,dz);b.local(a[0],0,a[1],Math.atan2(-dz,dx),()=>{upperPanels(2.2,len-2.2,.10,'short-end-upper-wood-panels');CK.group(b,'018-','short-end-fitted',()=>{for(const x of[len*.30,len*.70])for(const y of[2.28,6.14]){b.box(x,y,.035,3.25,2.97,.08,C.glass,5);for(const xx of[x-1.63,x,x+1.63])b.box(xx,y,.10,.055,3.06,.11,C.frame,20);for(const yy of[y-1.485,y+1.485,y+.95])b.box(x,yy,.10,3.35,.055,.11,C.frame,20);}b.box(len/2,4.15,.055,len,.63,.16,C.wall,24);b.box(len/2,8.42,.24,len,.34,.46,C.blue,20);b.box(len/2,10.22,.24,len,.22,.70,C.red,20);});});}
   return{strategy:'building018-v46',floors:3,basementFloors:1,visibleTallWindowTiers:2,sourceOutline:true,atriumCoverUnverified:true,interiorUnmodeled:true,hipAndGableObserved:true,roofDimensionsFitted:true,entranceInferred:true,dimensionFitted:true};
  }
  A.render=function(b,f,add){return f.properties.id===ID?render(b,f,add):prev(b,f,add);};Y.Building018={id:ID,entrance:{side:'west',inferred:true,u:mid,v:D,threshold:.72},render,world,local,pieces,transom,entranceApproach,heights:H};
 }

 // --- Shared 6-storey dorm helper for 019, 020, 021, 022, 023, 024, 037, 038 ---
 function stdDoorSteps(b,q,stone,w=q.width,s=q.outward){
  if(q.axis===0){b.box(q.u,.15,q.v+s*.35,w+.25,.3,.7,stone,24);b.box(q.u,.075,q.v+s*.88,w+.25,.15,.38,stone,24);}
  else{b.box(q.u+s*.35,.15,q.v,.7,.3,w+.25,stone,24);b.box(q.u+s*.88,.075,q.v,.38,.15,w+.25,stone,24);}
 }
 const DORM6_C_A={wall:'#a4aba2',frame:'#ccd1c6',glass:'#657b78',roof:'#7b847d',tile:'#969e93',stone:'#a8afa5',door:'#526762'};
 const DORM6_C_B={wall:'#858b87',frame:'#e4e5dc',glass:'#718b91',roof:'#727e78',tile:'#929e96',stone:'#a8afa5',door:'#526762'};

 // 019
 {const prev=A.render,ID='way/240825539',O=[-189.870,674.301],R=Math.atan2(2.409,57.135),world=BK.world(O,R),local=BK.local(O,R),pieces=(f,box)=>BK.pieces(f,box,local);
  const C=DORM6_C_A,H={floor:3.1,wall:18.6,eave:18.78,ridge:22.6},entrances=[{number:38,u:28.632,v:24.10},{number:39,u:28.636,v:46.70}];
  function render(b,f,add){const id=f.properties.pickId;b.id=id;add('019-source-roof-deck',F.surface(f.geometry,H.wall),C.roof,24,id);
   mkHipRoofs(b,f,id,world,pieces,'019',C,H.eave,[{name:'38-north',box:[0,0,57.186,18.503],axis:0,rise:3.82},{name:'39-south',box:[-9.35,51.861,56.406,69.387],axis:0,rise:3.82},{name:'central-connector',box:[28.638,19.63,47.205,50.50],axis:1,rise:3.30}],add);
   const m38=x=>(x-166)/(1424-166)*57.186,m39=x=>-9.35+(x-165)/(1480-165)*(56.406+9.35),cells=xs=>xs.slice(1).map((x,i)=>[xs[i],x]);
   const n38=cells([166,240,315,390,463,537,611,685,759,833,905,980,1050,1127,1200,1274,1347,1424].map(m38)),s38=cells([166,242,315,390,463,537,611,685,759,832,905,980,1050,1127,1200,1274,1347,1424].map(m38));
   const n39=cells([165,232,298,364,429,495,562,628,693,759,825,891,956,1022,1088,1155,1220,1286,1350,1416,1480].map(m39)),s39=n39;
   const ring=F.polygons(f.geometry)[0][0],pos=F.area(ring)>0;
   for(let i=1;i<ring.length;i++){let a=ring[i-1],c=ring[i];if(pos)[a,c]=[c,a];const la=local(a),lc=local(c),dx=c[0]-a[0],dz=c[1]-a[1],len=Math.hypot(dx,dz),du=lc[0]-la[0],dv=lc[1]-la[1],hz=Math.abs(du)>Math.abs(dv);let face='minor-return',src=[];
    if(hz&&Math.abs(la[1])<.1){face='38-north';src=n38;}else if(hz&&la[1]>17.8&&la[1]<18.6){face='38-south';src=s38;}else if(hz&&la[1]>51.7&&la[1]<52.2){face='39-north';src=n39;}else if(hz&&la[1]>69.2){face='39-south';src=s39;}else if(!hz&&la[0]>28&&la[0]<48&&Math.min(la[1],lc[1])>17){face=la[0]<35?'connector-west':'connector-east';src=cells([18.02,21.5,25.4,29.0,32.7,36.0,39.7,43.4,47.1,51.86]);}else if(!hz&&len>10){face=la[1]<20?'38-end':'39-end';src=cells([Math.min(la[1],lc[1]),(la[1]+lc[1])/2,Math.max(la[1],lc[1])]);}
    const poss=src.map(([s,e])=>{const ax=hz?0:1,d=hz?du:dv,t0=(s-la[ax])/d*len,t1=(e-la[ax])/d*len;return[Math.min(t0,t1)+.16,Math.max(t0,t1)-.16];}).filter(([s,e])=>s>.12&&e<len-.12&&e-s>.4).sort((a,c)=>a[0]-c[0]);
    b.local(a[0],0,a[1],Math.atan2(-dz,dx),()=>CK.group(b,'019-','facade-'+face,()=>{const panel=(x0,x1,y0,y1)=>{if(x1>x0&&y1>y0)b.box((x0+x1)/2,(y0+y1)/2,-.035,x1-x0,y1-y0,.07,C.wall,24);};
     for(let fl=0;fl<6;fl++){const base=fl*H.floor;let ops=poss.map(([s,e])=>({s,e,bottom:base+.84,top:base+2.70,door:false}));
      if(face==='connector-west'&&fl===0)for(const door of entrances){const x=(door.v-la[1])/dv*len;if(x>1.5&&x<len-1.5){ops=ops.filter(q=>q.e<x-1.35||q.s>x+1.35);ops.push({s:x-1.2,e:x+1.2,bottom:.60,top:2.86,door:true});}}
      ops.sort((a,c)=>a.s-c.s);let cur=0;
      for(const q of ops){panel(cur,q.s,base,base+H.floor);panel(q.s,q.e,base,q.bottom);panel(q.s,q.e,q.top,base+H.floor);const w=q.e-q.s,h=q.top-q.bottom,y=(q.top+q.bottom)/2,x=(q.s+q.e)/2,d=q.door?.34:.55;for(const xx of[q.s,q.e])b.box(xx,y,-d/2,.045,h,d,C.frame,24);for(const yy of[q.bottom,q.top])b.box(x,yy,-d/2,w,.045,d,C.frame,24);b.box(x,y,-d,w-.08,h-.06,.055,q.door?C.door:C.glass,5);for(const xx of[q.s+.05,x,q.e-.05])b.box(xx,y,-d+.05,.045,h,.07,C.frame,6);for(const yy of[q.bottom+.035,q.top-.035])b.box(x,yy,-d+.05,w,.055,.07,C.frame,6);if(!q.door)b.box(x,base+1.95,-d+.055,w,.035,.07,C.frame,6);cur=q.e;}
      panel(cur,len,base,base+H.floor);b.box(len/2,base+3.04,.025,len,.12,.16,C.frame,24);
     }b.box(len/2,H.wall+.04,.035,len,.16,.18,C.frame,24);
    }));
   }
   b.local(O[0],0,O[1],R,()=>{for(const q of entrances)CK.group(b,'019-','entrance-'+q.number,()=>{const s=q.number===38?1:-1,v=q.v,sl=(u0,u1,v0,v1,h)=>b.box((u0+u1)/2,h/2,v+(v0+v1)*s/2,u1-u0,h,v1-v0,C.stone,24);sl(27.06,28.64,-1.25,1.25,.60);sl(24.87,26.09,-.61,.61,.30);for(let k=0;k<3;k++)sl(24.87,26.09,-1.93+k*.44,-1.93+(k+1)*.44,.10*(k+1));for(let k=0;k<3;k++)sl(26.09+k*.97/3,26.09+(k+1)*.97/3,-.61,.61,.40+k*.10);const rail=[[24.89,.10,v-s*1.70],[24.89,.30,v-s*.59],[24.89,.30,v+s*.59],[26.09,.30,v+s*.59],[27.06,.60,v+s*.59]];for(const[u,h,vv]of rail)b.cyl(u,h,vv,.026,.83,'#6c7870',8,1,6);for(let i=1;i<rail.length;i++){const a=rail[i-1],c=rail[i];b.beam([a[0],a[1]+.83,a[2]],[c[0],c[1]+.83,c[2]],.027,'#6c7870',6);}});});
   return{strategy:'building019-v46',floors:6,sourceOutline:true,northWing:38,southWing:39,connectorShared:true,threeRoofBars:true,seventhStoreyUnmodeled:true,dimensionFitted:true};
  }
  A.render=function(b,f,add){return f.properties.id===ID?render(b,f,add):prev(b,f,add);};Y.Building019={id:ID,render,world,local,pieces,heights:H,entrances};
 }

 // 020
 {const prev=A.render,ID='way/240825542',O=[-287.691,678.410],R=Math.atan2(1.255,33.299),world=BK.world(O,R),local=BK.local(O,R),pieces=(f,box)=>BK.pieces(f,box,local);
  const C=DORM6_C_A,H={floor:3.1,wall:18.6,eave:18.78,ridge:22.6},entrances=[{number:40,u:41.69,v:24.1,face:'40-west',axis:1},{number:41,u:24.7,v:51.066,face:'41-north',axis:0},{number:42,u:10.72,v:21.0,face:'42-east',axis:1}];
  function render(b,f,add){const id=f.properties.pickId;b.id=id;add('020-source-roof-deck',F.surface(f.geometry,H.wall),C.roof,24,id);
   mkHipRoofs(b,f,id,world,pieces,'020',C,H.eave,[{name:'42-north',box:[0,0,33.326,17.59],axis:0,rise:3.82},{name:'42-west-stem',box:[-7.375,17.59,10.729,49.76],axis:1,rise:3.30},{name:'40-north',box:[42.946,-.541,87.402,17.562],axis:0,rise:3.82},{name:'40-east-stem',box:[41.658,17.562,60.086,49.807],axis:1,rise:3.30},{name:'41-south',box:[-5.714,51.047,74.002,68.775],axis:0,rise:3.82}],add);
   const cells=(lo,hi,n)=>Array.from({length:n},(_,i)=>[lo+(hi-lo)*i/n,lo+(hi-lo)*(i+1)/n]),ring=F.polygons(f.geometry)[0][0],pos=F.area(ring)>0;
   for(let i=1;i<ring.length;i++){let a=ring[i-1],c=ring[i];if(pos)[a,c]=[c,a];const la=local(a),lc=local(c),dx=c[0]-a[0],dz=c[1]-a[1],len=Math.hypot(dx,dz),du=lc[0]-la[0],dv=lc[1]-la[1],hz=Math.abs(du)>Math.abs(dv),mx=(la[0]+lc[0])/2,mv=(la[1]+lc[1])/2;let face='minor-return',src=[];
    if(hz&&mv<1){face=mx<40?'42-north':'40-north';src=mx<40?cells(0,33.326,9):cells(42.946,87.402,12);}else if(hz&&mv>68){face='41-south';src=cells(-5.714,74.002,22);}else if(hz&&mv>50&&mv<52){face='41-north';src=cells(-5.714,74.002,22);}else if(hz&&mv>15&&mv<18){face=mx<40?'42-south':'40-south';src=mx<40?cells(0,33.326,9):cells(42.946,87.402,12);}else if(!hz&&mv>18&&mv<50&&len>20){face=mx<0?'42-west':mx<20?'42-east':mx<50?'40-west':'40-east';src=cells(17.6,49.4,9);}else if(!hz&&len>10){face=mv>50?'41-end':mx<40?'42-end':'40-end';src=cells(Math.min(la[1],lc[1]),Math.max(la[1],lc[1]),2);}
    const poss=src.map(([s,e])=>{const ax=hz?0:1,d=hz?du:dv,t0=(s-la[ax])/d*len,t1=(e-la[ax])/d*len;return[Math.min(t0,t1)+.16,Math.max(t0,t1)-.16];}).filter(([s,e])=>s>.12&&e<len-.12&&e-s>.4).sort((a,c)=>a[0]-c[0]);
    b.local(a[0],0,a[1],Math.atan2(-dz,dx),()=>CK.group(b,'020-','facade-'+face,()=>{const panel=(x0,x1,y0,y1)=>{if(x1>x0&&y1>y0)b.box((x0+x1)/2,(y0+y1)/2,-.035,x1-x0,y1-y0,.07,C.wall,24);};
     for(let fl=0;fl<6;fl++){const base=fl*H.floor;let ops=poss.map(([s,e])=>({s,e,bottom:base+.84,top:base+2.70,door:false}));
      if(fl===0)for(const door of entrances.filter(q=>q.face===face)){const x=(door.axis===0?(door.u-la[0])/du:(door.v-la[1])/dv)*len;if(x>1.5&&x<len-1.5){ops=ops.filter(q=>q.e<x-1.35||q.s>x+1.35);ops.push({s:x-1.2,e:x+1.2,bottom:.60,top:2.86,door:true});}}
      ops.sort((a,c)=>a.s-c.s);let cur=0;
      for(const q of ops){panel(cur,q.s,base,base+H.floor);panel(q.s,q.e,base,q.bottom);panel(q.s,q.e,q.top,base+H.floor);const w=q.e-q.s,h=q.top-q.bottom,y=(q.top+q.bottom)/2,x=(q.s+q.e)/2,d=q.door?.34:.55;for(const xx of[q.s,q.e])b.box(xx,y,-d/2,.045,h,d,C.frame,24);for(const yy of[q.bottom,q.top])b.box(x,yy,-d/2,w,.045,d,C.frame,24);b.box(x,y,-d,w-.08,h-.06,.055,q.door?C.door:C.glass,5);for(const xx of[q.s+.05,x,q.e-.05])b.box(xx,y,-d+.05,.045,h,.07,C.frame,6);for(const yy of[q.bottom+.035,q.top-.035])b.box(x,yy,-d+.05,w,.055,.07,C.frame,6);if(!q.door)b.box(x,base+1.95,-d+.055,w,.035,.07,C.frame,6);cur=q.e;}
      panel(cur,len,base,base+H.floor);b.box(len/2,base+3.04,.025,len,.12,.16,C.frame,24);
     }b.box(len/2,H.wall+.04,.035,len,.16,.18,C.frame,24);
    }));
   }
   b.local(O[0],0,O[1],R,()=>{for(const q of entrances)CK.group(b,'020-','entrance-'+q.number,()=>{
    if(q.number===40){b.box(q.u-.7,.30,q.v,1.4,.6,2.5,C.stone,24);for(let k=0;k<5;k++){const h=.1*(k+1);b.box(q.u-3.575+(k+.5)*.435,h/2,q.v,.435,h,2.0,C.stone,24);}}
    else if(q.number===41){b.box(q.u,.30,q.v-.7,2.5,.6,1.4,C.stone,24);for(let k=0;k<5;k++){const h=.1*(k+1);b.box(q.u,h/2,q.v-3.575+(k+.5)*.435,2.0,h,.435,C.stone,24);}}
    else{b.box(q.u+.75,.30,q.v,1.5,.6,2.4,C.stone,24);CK.group(b,'020-','entrance-42-north-steps',()=>{for(let k=0;k<5;k++){const h=.1*(k+1);b.box(q.u+.875,h/2,q.v-3.225+(k+.5)*.405,1.25,h,.405,C.stone,24);}});const mesh=new G.Geometry(),u0=q.u+.25,u1=q.u+1.5,v0=q.v+1.20,v1=q.v+10.5,vs=[[u0,0,v0],[u1,0,v0],[u1,0,v1],[u0,0,v1],[u0,.6,v0],[u1,.6,v0],[u1,.03,v1],[u0,.03,v1]].map(p=>b.world(p));for(const fc of[[4,7,6,5],[0,1,2,3],[0,3,7,4],[1,5,6,2],[0,4,5,1],[3,2,6,7]])mesh.quad(...fc.map(i=>vs[i]));b.e.add('ramp',mesh,Y.M.identity(),C.stone,[24,id,0,0]);for(const u of[u0,u1]){b.beam([u,1.45,v0],[u,.88,v1],.025,'#6c7870',6);for(let k=0;k<5;k++)b.cyl(u,.6-.57*k/4,v0+(v1-v0)*k/4,.024,.85,'#6c7870',8,1,6);}}
   });});
   return{strategy:'building020-v46',floors:6,sourceOutline:true,northWest:42,northEast:40,southWing:41,fiveRoofBars:true,secondFloor42LayoutUnverified:true,dimensionFitted:true};
  }
  A.render=function(b,f,add){return f.properties.id===ID?render(b,f,add):prev(b,f,add);};Y.Building020={id:ID,render,world,local,pieces,heights:H,entrances};
 }

 // 021
 {const prev=A.render,ID='way/240825543',O=[-118.882,672.580],R=Math.atan2(2.476,66.982),world=BK.world(O,R),local=BK.local(O,R),pieces=(f,box)=>BK.pieces(f,box,local);
  const C=DORM6_C_A,H={floor:3.1,wall:18.6,eave:18.78,ridge:22.6},entrances=[{number:36,u:36.87,v:18.058,face:'36-south',outward:1},{number:37,u:37.25,v:51.824,face:'37-north',outward:-1}];
  function render(b,f,add){const id=f.properties.pickId;b.id=id;add('021-source-roof-deck',F.surface(f.geometry,H.wall),C.roof,24,id);
   mkHipRoofs(b,f,id,world,pieces,'021',C,H.eave,[{name:'36-north',box:[0,0,67.036,18.059],axis:0,rise:3.82},{name:'37-south',box:[.254,51.82,67.813,69.406],axis:0,rise:3.82},{name:'west-connector',box:[-2.817,19.078,15.747,49.426],axis:1,rise:3.30}],add);
   const m36=x=>(x-107)/(1540-107)*67.036,m37=x=>.254+(x-136)/(1512-136)*(67.813-.254),cells=(xs,r=.72)=>xs.slice(1).map((x,i)=>[xs[i],x,r]);
   const n36=[...cells([107,179,250,322,394,466,537,608,681,751,823,894].map(m36)),...cells([894,966,1037,1108].map(m36),.38),...cells([1108,1178,1250,1324,1396,1469,1540].map(m36))];
   const s36=[...cells([252,323,466].map(m36),.62),...cells([466,537,608,681,751,823,894,966].map(m36)),...cells([966,1037].map(m36),.42),...cells([1037,1108,1178,1250,1324,1396,1469,1540].map(m36))];
   const n37=[...cells([273,342,480].map(m37),.62),...cells([480,550,619,687,756,824,894,964].map(m37)),...cells([964,1032,1101,1169,1237].map(m37),.38),...cells([1237,1306,1375,1444,1512].map(m37))];
   const s37=cells([136,205,273,342,411,480,550,619,687,756,824,894,964,1032,1101,1169,1237,1306,1375,1444,1512].map(m37));
   const wRooms=[...cells([19.078,22.0,24.9],.38),...cells([24.9,27.4,29.9,32.4,34.9]),...cells([34.9,37.3,39.7,42.1,44.5,46.9]),...cells([46.9,49.426],.38)];
   const ring=F.polygons(f.geometry)[0][0],pos=F.area(ring)>0;
   for(let i=1;i<ring.length;i++){let a=ring[i-1],c=ring[i];if(pos)[a,c]=[c,a];const la=local(a),lc=local(c),dx=c[0]-a[0],dz=c[1]-a[1],len=Math.hypot(dx,dz),du=lc[0]-la[0],dv=lc[1]-la[1],hz=Math.abs(du)>Math.abs(dv),mx=(la[0]+lc[0])/2,mv=(la[1]+lc[1])/2;let face='minor-return',src=[];
    if(hz&&mv<.1){face='36-north';src=n36;}else if(hz&&mv>17.9&&mv<18.2){face='36-south';src=s36;}else if(hz&&mv>51.7&&mv<52){face='37-north';src=n37;}else if(hz&&mv>69){face='37-south';src=s37;}else if(!hz&&mv>19&&mv<50&&len>20){face=mx<0?'connector-west':'connector-east';src=wRooms;}else if(!hz&&len>9){face=mv<19?'36-end':'37-end';src=cells([Math.min(la[1],lc[1]),(la[1]+lc[1])/2,Math.max(la[1],lc[1])],.4);}
    const poss=src.map(([s,e,r])=>{const ax=hz?0:1,d=hz?du:dv,t0=(s-la[ax])/d*len,t1=(e-la[ax])/d*len,m=(t0+t1)/2,w=Math.abs(t1-t0)*r;return[m-w/2,m+w/2];}).filter(([s,e])=>s>.12&&e<len-.12&&e-s>.4).sort((a,c)=>a[0]-c[0]);
    b.local(a[0],0,a[1],Math.atan2(-dz,dx),()=>CK.group(b,'021-','facade-'+face,()=>{const panel=(x0,x1,y0,y1)=>{if(x1>x0&&y1>y0)b.box((x0+x1)/2,(y0+y1)/2,-.035,x1-x0,y1-y0,.07,C.wall,24);};
     for(let fl=0;fl<6;fl++){const base=fl*H.floor;let ops=poss.map(([s,e])=>{const t=(s+e)/2/len,u=la[0]+t*du,v=la[1]+t*dv,balc=(face==='36-south'&&u>m36(466)&&!(u>m36(966)&&u<m36(1037)))||(face==='connector-east'&&v>24.9&&v<34.9);if(balc){const ex=(e-s)*(.88/.72-1)/2;s-=ex;e+=ex;}return{s,e,bottom:base+(balc?.18:.84),top:base+(balc?2.94:2.70),door:false,balcony:balc};});
      if(fl===0)for(const door of entrances.filter(q=>q.face===face)){const x=(door.u-la[0])/du*len;if(x>1.5&&x<len-1.5){ops=ops.filter(q=>q.e<x-1.35||q.s>x+1.35);ops.push({s:x-1.2,e:x+1.2,bottom:.60,top:2.86,door:true});}}
      ops.sort((a,c)=>a.s-c.s);let cur=0;
      for(const q of ops){panel(cur,q.s,base,base+H.floor);panel(q.s,q.e,base,q.bottom);panel(q.s,q.e,q.top,base+H.floor);const w=q.e-q.s,h=q.top-q.bottom,y=(q.top+q.bottom)/2,x=(q.s+q.e)/2,d=q.door?.34:q.balcony?1.25:.55;
       if(q.balcony){CK.group(b,'021-','36-balcony',()=>{const wh='#dadbd5';for(const xx of[q.s,q.e])b.box(xx,y,-d/2,.13,h,d,wh,24);b.box(x,base+.16,-d/2,w,.14,d,wh,24);b.box(x,base+2.99,-d/2,w,.14,d,wh,24);if(fl>0){b.box(x,base+.66,-.055,w,.98,.13,wh,24);b.box(x,base+1.17,-.035,w+.06,.09,.19,wh,24);}b.box(x,base+1.56,-d-.015,w,2.82,.045,'#90928e',18);const gw=w*.78,gh=1.90,gy=base+1.70;b.box(x,gy,-d+.04,gw,gh,.05,C.glass,5);for(const xx of[x-gw/2,x+gw/2,x])b.box(xx,gy,-d+.08,.06,gh,.07,wh,6);for(const yy of[gy-gh/2,gy+gh/2,base+2.12])b.box(x,yy,-d+.08,gw,.055,.07,wh,6);if(fl===0)CK.group(b,'021-','36-ground-grille',()=>{const l=q.s+.10,r=q.e-.10,n=Math.ceil((r-l)/.18);for(const yy of[.25,2.92])b.box(x,yy,.015,w-.16,.035,.035,wh,6);for(let k=0;k<=n;k++){const gx=l+(r-l)*k/n;b.box(gx,1.585,.015,.023,2.67,.023,wh,6);if(k<n)for(const yy of[1.10,2.05])b.beam([gx,yy+(k%2?.09:-.09),.015],[l+(r-l)*(k+1)/n,yy+(k%2?-.09:.09),.015],.018,wh,6);}});});cur=q.e;continue;}
       for(const xx of[q.s,q.e])b.box(xx,y,-d/2,.045,h,d,C.frame,24);for(const yy of[q.bottom,q.top])b.box(x,yy,-d/2,w,.045,d,C.frame,24);b.box(x,y,-d,w-.08,h-.06,.055,q.door?C.door:C.glass,5);for(const xx of[q.s+.05,x,q.e-.05])b.box(xx,y,-d+.05,.045,h,.07,C.frame,6);for(const yy of[q.bottom+.035,q.top-.035])b.box(x,yy,-d+.05,w,.055,.07,C.frame,6);if(!q.door)b.box(x,base+1.95,-d+.055,w,.035,.07,C.frame,6);cur=q.e;
      }panel(cur,len,base,base+H.floor);b.box(len/2,base+3.04,.025,len,.12,.16,C.frame,24);
     }b.box(len/2,H.wall+.04,.035,len,.16,.18,C.frame,24);
    }));
   }
   b.local(O[0],0,O[1],R,()=>{for(const q of entrances)CK.group(b,'021-','entrance-'+q.number,()=>{b.box(q.u,.30,q.v+q.outward*.55,4.3,.6,1.1,C.stone,24);for(let k=0;k<5;k++){const h=.1*(k+1);b.box(q.u,h/2,q.v+q.outward*(3.11-(k+.5)*.402),3.8,h,.402,C.stone,24);}});});
   return{strategy:'building021-v46',floors:6,sourceOutline:true,northWing:36,southWing:37,westConnector:true,threeRoofBars:true,inwardSeparateEntrances:true,dimensionFitted:true};
  }
  A.render=function(b,f,add){return f.properties.id===ID?render(b,f,add):prev(b,f,add);};Y.Building021={id:ID,render,world,local,pieces,heights:H,entrances};
 }

 // 001: Central Dormitory Building 45? (relation/3249764)
 {const prev=A.render,ID='relation/3249764',O=[367.851,375.730],R=Math.atan2(2.143,43.898),world=BK.world(O,R),local=BK.local(O,R),pieces=(f,box)=>BK.pieces(f,box,local);
  const C={wall:'#9d9c9a',frame:'#747d80',glass:'#61767d',roof:'#727a76',tile:'#8d9590',stone:'#a5a3a0',door:'#516972'},H={wall:21.1,eave:21.26,ridge:24.8},entrance={u:12,v:0,width:10,depth:2.2,positionFitted:true};
  function render(b,f,add){const id=f.properties.pickId;b.id=id;const vertex=(u,y,v)=>{const p=world(u,v);return[p[0],y,p[1]];};
   add('001-source-roof-deck',F.surface(f.geometry,H.wall),C.roof,24,id);
   const outer=[[-6.773,0],[50.513,0],[50.513,57.129],[-6.773,57.129]],inner=[[6.343,17.551],[36.442,17.175],[36.731,38.933],[6.632,39.309]],ridge=outer.map((p,i)=>p.map((x,j)=>(x+inner[i][j])/2)),regions=[];
   for(let i=0;i<4;i++){const j=(i+1)%4;regions.push({name:['north','east','south','west'][i]+'-outer',p:[outer[i],outer[j],ridge[j],ridge[i]],h:[H.eave,H.eave,H.ridge,H.ridge]});regions.push({name:['north','east','south','west'][i]+'-inner',p:[ridge[i],ridge[j],inner[j],inner[i]],h:[H.ridge,H.ridge,H.eave,H.eave]});}
   const roofPlanes=[];
   for(const q of regions){const mesh=new G.Geometry();for(const inds of[[0,1,2],[0,2,3]]){const tri=inds.map(i=>q.p[i]),hs=inds.map(i=>q.h[i]),[a,c,d]=tri,den=(c[1]-d[1])*(a[0]-d[0])+(d[0]-c[0])*(a[1]-d[1]),height=p=>{const u=((c[1]-d[1])*(p[0]-d[0])+(d[0]-c[0])*(p[1]-d[1]))/den,v=((d[1]-a[1])*(p[0]-d[0])+(a[0]-d[0])*(p[1]-d[1]))/den;return u*hs[0]+v*hs[1]+(1-u-v)*hs[2];};roofPlanes.push({tri,height});for(const src of pieces(f,[-7,0,51,58])){const pp=BK.clipFn(BK.clipFn(BK.clipFn(src,p=>Math.sign(F.area([...tri,tri[0]]))*((tri[1][0]-tri[0][0])*(p[1]-tri[0][1])-(tri[1][1]-tri[0][1])*(p[0]-tri[0][0])),-1,1e-8),p=>Math.sign(F.area([...tri,tri[0]]))*((tri[2][0]-tri[1][0])*(p[1]-tri[1][1])-(tri[2][1]-tri[1][1])*(p[0]-tri[1][0])),-1,1e-8),p=>Math.sign(F.area([...tri,tri[0]]))*((tri[0][0]-tri[2][0])*(p[1]-tri[2][1])-(tri[0][1]-tri[2][1])*(p[0]-tri[2][0])),-1,1e-8);for(let k=1;k<pp.length-1;k++)mesh.tri(...[pp[0],pp[k],pp[k+1]].map(p=>vertex(p[0],height(p),p[1])));}}add('001-ring-roof-'+q.name,mesh,C.roof,2,id);}
   const roofAt=p=>{for(const q of roofPlanes){const[a,c,d]=q.tri,den=(c[1]-d[1])*(a[0]-d[0])+(d[0]-c[0])*(a[1]-d[1]),u=((c[1]-d[1])*(p[0]-d[0])+(d[0]-c[0])*(p[1]-d[1]))/den,v=((d[1]-a[1])*(p[0]-d[0])+(a[0]-d[0])*(p[1]-d[1]))/den;if(Math.min(u,v,1-u-v)>-1e-5)return q.height(p);}return H.eave;};
   const skirt=new G.Geometry();for(const pg of F.polygons(f.geometry))for(const ring of pg)for(let i=1;i<ring.length;i++){const a=local(ring[i-1]),c=local(ring[i]),n=Math.ceil(Math.hypot(c[0]-a[0],c[1]-a[1])*2);for(let j=0;j<n;j++){const p=a.map((x,k)=>x+(c[k]-x)*j/n),q=a.map((x,k)=>x+(c[k]-x)*(j+1)/n);skirt.quad(vertex(p[0],H.wall,p[1]),vertex(q[0],H.wall,q[1]),vertex(q[0],roofAt(q),q[1]),vertex(p[0],roofAt(p),p[1]));}}add('001-roof-edge-upper-wall',skirt,C.wall,24,id);
   const levels=[{lo:0,hi:3.2,bottom:.45,top:2.92,n:7,ratio:.66},{lo:3.2,hi:7.8,bottom:3.4,top:7.48,n:7,ratio:.81},{lo:7.8,hi:11.2,bottom:8.62,top:10.52,n:13,ratio:.60},{lo:11.2,hi:14.6,bottom:12.02,top:13.92,n:13,ratio:.60},{lo:14.6,hi:18,bottom:15.42,top:17.32,n:13,ratio:.60},{lo:18,hi:21.1,bottom:19.05,top:20.60,n:26,ratio:.28}];
   for(const pg of F.polygons(f.geometry))for(let ri=0;ri<pg.length;ri++){const ring=pg[ri],pos=F.area(ring)>0;for(let i=1;i<ring.length;i++){let a=ring[i-1],c=ring[i];if((ri===0&&pos)||(ri>0&&!pos))[a,c]=[c,a];const la=local(a),lc=local(c),dx=c[0]-a[0],dz=c[1]-a[1],len=Math.hypot(dx,dz),du=lc[0]-la[0],north=ri===0&&Math.abs((la[1]+lc[1])/2)<.02&&len>40,face=ri?'courtyard-fitted':north?'north-photo':'outer-fitted';
    b.local(a[0],0,a[1],Math.atan2(-dz,dx),()=>CK.group(b,'001-','facade-'+face,()=>{const panel=(x0,x1,y0,y1)=>{if(x1>x0&&y1>y0)b.box((x0+x1)/2,(y0+y1)/2,-.045,x1-x0,y1-y0,.09,C.wall,24);};
     for(let fl=0;fl<6;fl++){const lv=levels[fl],n=north?lv.n:Math.max(1,Math.floor(len/3.4)),opens=[];
      if(len>3)for(let k=0;k<n;k++){const x=len*(k+.5)/n,w=Math.min(north?len/n*lv.ratio:1.7,len/n-.65);if(w>.35)opens.push({s:x-w/2,e:x+w/2,bottom:north?lv.bottom:lv.lo+.7,top:north?lv.top:Math.min(lv.hi-.45,lv.lo+2.6),depth:.32});}
      if(north){const rng=(u,w)=>{const x=(u-la[0])/du*len;return[x-w/2,x+w/2];},[gs,ge]=rng(42.4,1.05);for(let j=opens.length-1;j>=0;j--)if(opens[j].e>gs-.15&&opens[j].s<ge+.15)opens.splice(j,1);opens.push({s:gs,e:ge,bottom:lv.lo+.08,top:Math.min(lv.hi-.08,18),depth:.22,curtain:true});if(fl===0){const[s,e]=rng(entrance.u,entrance.width);for(let j=opens.length-1;j>=0;j--)if(opens[j].e>s-.12&&opens[j].s<e+.12)opens.splice(j,1);opens.push({s,e,bottom:.12,top:3.08,depth:entrance.depth,door:true});}}
      opens.sort((a,c)=>a.s-c.s);let cur=0;
      for(const q of opens.filter(q=>q.s>.05&&q.e<len-.05&&q.top>q.bottom)){panel(cur,q.s,lv.lo,lv.hi);panel(q.s,q.e,lv.lo,q.bottom);panel(q.s,q.e,q.top,lv.hi);const x=(q.s+q.e)/2,y=(q.bottom+q.top)/2,w=q.e-q.s,h=q.top-q.bottom,d=q.depth;
       for(const xx of[q.s,q.e])b.box(xx,y,-d/2,.065,h,d,C.frame,24);for(const yy of[q.bottom,q.top])b.box(x,yy,-d/2,w,.065,d,C.frame,24);
       if(q.door){const pier=.64,tr=2.53,fc='#3e4c51';for(const[sd,a2,c2]of[['left',q.s,x-pier/2],['right',x+pier/2,q.e]])CK.group(b,'001-','entrance-door-bank-'+sd,()=>{const sp=(c2-a2)/4;for(let k=0;k<4;k++){const cx=a2+(k+.5)*sp;b.box(cx,(q.bottom+tr)/2,-d,sp-.085,tr-q.bottom-.085,.05,C.door,5);b.box(cx,(tr+q.top)/2,-d,sp-.085,q.top-tr-.075,.05,C.glass,5);b.box(cx,1.00,-d+.06,sp-.04,.065,.085,fc,29);}for(let k=0;k<=4;k++)b.box(a2+k*sp,y,-d+.045,.065,h,.11,fc,29);for(const yy of[q.bottom,tr,q.top])b.box((a2+c2)/2,yy,-d+.045,c2-a2,.075,.11,fc,29);for(const s of[-1,1]){const hx=(a2+c2)/2+s*.11;b.beam([hx,1.13,-d+.16],[hx,1.55,-d+.16],.019,'#b4bec0',29);for(const yy of[1.13,1.55])b.beam([hx,yy,-d+.075],[hx,yy,-d+.16],.016,'#b4bec0',29);const hg=s<0?a2+sp:c2-sp;for(const yy of[.46,2.13])b.cyl(hg,yy,-d+.10,.033,.14,'#89989d',12,1,29);}});}
       else{b.box(x,y,-d,w-.09,h-.06,.045,C.glass,5);const cols=north&&fl===1?3:q.curtain?2:1;for(let k=1;k<cols;k++)b.box(q.s+w*k/cols,y,-d+.04,.045,h,.075,C.frame,6);if((north&&fl===1)||q.curtain)for(let k=1;k<3;k++)b.box(x,q.bottom+h*k/3,-d+.04,w,.045,.075,C.frame,6);}
       cur=q.e;
      }panel(cur,len,lv.lo,lv.hi);
     }
    }));
   }}
   b.local(O[0],0,O[1],R,()=>{
    CK.group(b,'001-','north-entrance-coffers',()=>{for(let k=0;k<=5;k++)b.box(entrance.u-5+k*2,3.00,1.10,.13,.14,2.2,C.stone,24);for(let k=0;k<=3;k++)b.box(entrance.u,3.00,k*2.2/3,10,.14,.13,C.stone,24);});
    CK.group(b,'001-','entrance-central-pier',()=>b.box(entrance.u,1.60,2.08,.64,3.20,.32,C.wall,24));
    CK.group(b,'001-','historical-bust',()=>{const u=entrance.u,v=.8;b.box(u,.08,v,.94,.16,.82,'#795754',24);b.box(u,.74,v,.70,1.32,.64,'#815c57',24);b.sphere(u,1.57,v,.34,.22,.20,'#50534f',24,0,true);b.cyl(u,1.66,v,.10,.16,'#50534f',12,1,24);b.sphere(u,1.92,v,.17,.23,.16,'#50534f',24,0,true);});
   });
   return{strategy:'building001-v46',floors:6,sourceOutline:true,courtyardOpen:true,ringRoofFaces:8,northApproachSupported:true,entrancePositionFitted:true,fourWingEqualHeightVerified:false,dimensionFitted:true};
  }
  A.render=function(b,f,add){return f.properties.id===ID?render(b,f,add):prev(b,f,add);};
  const ft=Y.CAMPUS?.features.find(f=>f.properties.id===ID);if(ft){ft.properties.frontAngle46=Math.PI+R;ft.properties.frontElevation46=.55;}
  Y.Building001={id:ID,render,world,local,pieces,heights:H,entrance};
 }

 // 022
 {const prev=A.render,ID='way/240825544',O=[-38.064,670.082],R=Math.atan2(2.021,58.809),world=BK.world(O,R),local=BK.local(O,R),pieces=(f,box)=>BK.pieces(f,box,local);
  const C=DORM6_C_A,H={floor:3.1,wall:18.6,eastPlaceholder:17,parapet:.45},entrances=[{number:'33-north-stair',u:8.65,v:0,face:'33-north',axis:0,outward:-1},{number:'33-west',u:8.65,v:15.692,face:'33-south',axis:0,outward:1},{number:'33-middle',u:36.4,v:15.692,face:'33-south',axis:0,outward:1},{number:'33-east-passage',u:48.4,v:11.702,face:'33-passage',axis:0,outward:1,width:1.5},{number:'34A-south',u:9.4,v:64.45,face:'34A-south',axis:0,outward:1},{number:'34B-west',u:42.809,v:32.2,face:'34B-west',axis:1,outward:-1},{number:'34B-east-exit',u:58.855,v:32.2,face:'34B-east',axis:1,outward:1}];
  function render(b,f,add){const id=f.properties.pickId;b.id=id;const vertex=(u,y,v)=>{const p=world(u,v);return[p[0],y,p[1]];};
   for(const q of[{name:'33',box:[-.01,-.01,58.9,15.698],height:H.wall},{name:'34B-placeholder',box:[-.01,15.698,58.9,47.0],height:H.eastPlaceholder},{name:'34A',box:[-.01,47.0,58.9,64.46],height:H.wall}]){const m=new G.Geometry();for(const p of pieces(f,q.box))for(let j=1;j<p.length-1;j++)m.tri(...[p[0],p[j],p[j+1]].map(pt=>vertex(pt[0],q.height,pt[1])));add('022-flat-roof-'+q.name,m,C.roof,2,id);}
   const trans=new G.Geometry();for(const v of[15.698,47.0])for(const p of pieces(f,[0,v-.0001,58.9,v+.0001])){const xs=p.map(q=>q[0]),a=Math.min(...xs),c=Math.max(...xs);trans.quad(vertex(a,17,v),vertex(c,17,v),vertex(c,18.6,v),vertex(a,18.6,v));}add('022-unverified-height-transition',trans,C.wall,24,id);
   const m33=x=>(x-233)/(1610-233)*58.844,mA=x=>(x-136)/(1730-136)*58.867,cells=(xs,r=.70)=>xs.slice(1).map((x,i)=>[xs[i],x,r]);
   const n33=[...cells([233,316,399,480,564,648].map(m33)),...cells([648,730,812,895].map(m33),.38),...cells([895,977,1060,1142,1224,1308,1391,1473,1610].map(m33))];
   const s33=cells([233,316,399,480,564,648,730,812,895,977,1060,1142,1224,1391,1473,1610].map(m33)),nA=cells([136,236,336,435,535,635,734,834,933,1033,1133,1232,1332,1432,1531,1631,1730].map(mA)),bRooms=cells([15.698,19.1,22.5,25.9,29.3,35.1,38.5,41.9,47.0]);
   const ring=F.polygons(f.geometry)[0][0],pos=F.area(ring)>0,edges=[];
   for(let i=1;i<ring.length;i++){const a=ring[i-1],c=ring[i],la=local(a),lc=local(c),ts=[0,1];for(const v of[15.698,47.0]){const t=(v-la[1])/(lc[1]-la[1]);if(t>.00001&&t<.99999)ts.push(t);}ts.sort((a,c)=>a-c);for(let j=1;j<ts.length;j++)edges.push([a.map((x,k)=>x+(c[k]-x)*ts[j-1]),a.map((x,k)=>x+(c[k]-x)*ts[j])]);}
   for(let[a,c]of edges){if(pos)[a,c]=[c,a];const la=local(a),lc=local(c),dx=c[0]-a[0],dz=c[1]-a[1],len=Math.hypot(dx,dz),du=lc[0]-la[0],dv=lc[1]-la[1],hz=Math.abs(du)>Math.abs(dv),mx=(la[0]+lc[0])/2,mv=(la[1]+lc[1])/2,isB=mv>15.698&&mv<47.0;let face='minor-return',src=[];
    if(hz&&mv<.02){face='33-north';src=n33;}else if(hz&&mv>15.6&&mv<15.698){face='33-south';src=s33;}else if(hz&&mv>11.6&&mv<11.8){face='33-passage';}else if(hz&&mv>47&&mv<47.1){face='34A-north';src=nA;}else if(hz&&mv>64.3){face='34A-south';src=nA;}else if(!hz&&isB&&len>20){face=mx<50?'34B-west':'34B-east';src=bRooms;}else if(!hz&&len>8){face=isB?'34B-return':mv<20?'33-end':'34A-end';src=cells([Math.min(la[1],lc[1]),(la[1]+lc[1])/2,Math.max(la[1],lc[1])],.45);}
    const poss=src.map(([s,e,r])=>{const ax=hz?0:1,d=hz?du:dv,t0=(s-la[ax])/d*len,t1=(e-la[ax])/d*len,m=(t0+t1)/2,w=Math.abs(t1-t0)*r;return[m-w/2,m+w/2];}).filter(([s,e])=>s>.12&&e<len-.12&&e-s>.4).sort((a,c)=>a[0]-c[0]);
    b.local(a[0],0,a[1],Math.atan2(-dz,dx),()=>CK.group(b,'022-','facade-'+face,()=>{const panel=(x0,x1,y0,y1)=>{if(x1>x0&&y1>y0)b.box((x0+x1)/2,(y0+y1)/2,-.035,x1-x0,y1-y0,.07,C.wall,24);};
     for(let fl=0;fl<(isB?5:6);fl++){const base=fl*H.floor;let ops=poss.map(([s,e])=>({s,e,bottom:base+.84,top:base+2.70,door:false}));
      if(fl===0)for(const door of entrances.filter(q=>q.face===face)){const x=(door.axis===0?(door.u-la[0])/du:(door.v-la[1])/dv)*len,w=door.width||2.4;if(x>w/2+.1&&x<len-w/2-.1){ops=ops.filter(q=>q.e<x-w/2-.12||q.s>x+w/2+.12);ops.push({s:x-w/2,e:x+w/2,bottom:.30,top:2.86,door:true});}}
      ops.sort((a,c)=>a.s-c.s);let cur=0;
      for(const q of ops){panel(cur,q.s,base,base+H.floor);panel(q.s,q.e,base,q.bottom);panel(q.s,q.e,q.top,base+H.floor);const w=q.e-q.s,h=q.top-q.bottom,y=(q.top+q.bottom)/2,x=(q.s+q.e)/2,d=q.door?.34:.55;for(const xx of[q.s,q.e])b.box(xx,y,-d/2,.045,h,d,C.frame,24);for(const yy of[q.bottom,q.top])b.box(x,yy,-d/2,w,.045,d,C.frame,24);b.box(x,y,-d,w-.08,h-.06,.055,q.door?C.door:C.glass,5);for(const xx of[q.s+.05,x,q.e-.05])b.box(xx,y,-d+.05,.045,h,.07,C.frame,6);for(const yy of[q.bottom+.035,q.top-.035])b.box(x,yy,-d+.05,w,.055,.07,C.frame,6);if(!q.door)b.box(x,base+1.95,-d+.055,w,.035,.07,C.frame,6);cur=q.e;}
      panel(cur,len,base,base+H.floor);b.box(len/2,base+3.04,.025,len,.12,.16,C.frame,24);
     }
     if(isB)panel(0,len,5*H.floor,H.eastPlaceholder);
     const wh=isB?H.eastPlaceholder:H.wall;b.box(len/2,wh+.225,-.09,len,.45,.18,C.wall,24);b.box(len/2,wh+.46,-.09,len,.06,.24,C.frame,24);
    }));
   }
   b.local(O[0],0,O[1],R,()=>{for(const q of entrances)CK.group(b,'022-','entrance-'+q.number,()=>{const w=q.width||2.4,s=q.outward;if(q.axis===0){b.box(q.u,.15,q.v+s*.42,w+.3,.3,.84,C.stone,24);b.box(q.u,.075,q.v+s*1.0,w+.3,.15,.34,C.stone,24);}else{b.box(q.u+s*.42,.15,q.v,.84,.3,w+.3,C.stone,24);b.box(q.u+s*1.0,.075,q.v,.34,.15,w+.3,C.stone,24);}});});
   return{strategy:'building022-v46',floors:null,sourceOutline:true,northWing:33,southWing:'34A',eastWing:'34B',northFloors:6,southFloors:6,eastFloors:5,eastUpperWindowsUnmodeled:false,flatRoofsObserved:true,wingMappingInferred:true,dimensionFitted:true};
  }
  A.render=function(b,f,add){return f.properties.id===ID?render(b,f,add):prev(b,f,add);};Y.Building022={id:ID,render,world,local,pieces,heights:H,entrances};
 }

 // 023
 {const prev=A.render,ID='way/240825545',O=[-129.412,605.849],R=Math.atan2(2.676,72.644),world=BK.world(O,R),local=BK.local(O,R),pieces=(f,box)=>BK.pieces(f,box,local);
  const C=DORM6_C_B,H={floor:3.2,wall:19.2,eave:19.4,ridge:22.5},skylight={parts:[[23.0,14.8,34.65,17.5],[38.0,14.8,50.0,17.5]],top:.48,scope:'narrow-underground-daylight-strip-fitted'};
  const entrances=[{name:'main-south',u:38,v:38.512,face:'south',axis:0,outward:1,width:6.8,sill:.75},{name:'court-north',u:36.3,v:18.87,face:'court-north',axis:0,outward:-1,width:1.9,sill:.3},{name:'west-north',u:9.5,v:.022,face:'west-north',axis:0,outward:-1,width:1.8,sill:.3},{name:'east-north',u:63.2,v:-.023,face:'east-north',axis:0,outward:-1,width:1.8,sill:.3},{name:'west-side',u:-.065,v:30.9,face:'west-outer',axis:1,outward:-1,width:1.8,sill:.75},{name:'east-side',u:72.624,v:30.9,face:'east-outer',axis:1,outward:1,width:1.8,sill:.3},{name:'west-court-side',u:19.000,v:2.0,face:'west-inner',axis:1,outward:1,width:1.8,sill:.3},{name:'east-court-side',u:53.966,v:2.0,face:'east-inner',axis:1,outward:-1,width:1.8,sill:.3}];
  function render(b,f,add){const id=f.properties.pickId;b.id=id;add('023-source-roof-deck',F.surface(f.geometry,H.wall),C.roof,24,id);
   mkHipRoofs(b,f,id,world,pieces,'023',C,H.eave,[{name:'west-short',box:[-.081,0,19.004,18.84],axis:1,rise:3.1},{name:'east-short',box:[53.931,-.045,72.693,18.91],axis:1,rise:3.1},{name:'south-long',box:[-.081,19.05,72.693,38.574],axis:0,rise:3.1}],add);
   const map=x=>(x-229)/(1648-229)*72.693,cells=(xs,r=.67)=>xs.slice(1).map((x,i)=>[xs[i],x,r]);
   const south=cells([229,297,365,433,501,569,637,705,773,841,909,977,1045,1113,1181,1249,1317,1385,1453,1521,1589,1648].map(map)),court=cells([433,501,569,637,705,773,841,909,977,1045,1113,1181,1249,1317,1385,1453].map(map)),sideRooms=cells([0,3.14,6.28,9.42,12.56,15.70,18.84,22.8,26.7,30.7,34.6,38.5]);
   const ring=F.polygons(f.geometry)[0][0],pos=F.area(ring)>0;
   for(let i=1;i<ring.length;i++){let a=ring[i-1],c=ring[i];if(pos)[a,c]=[c,a];const la=local(a),lc=local(c),dx=c[0]-a[0],dz=c[1]-a[1],len=Math.hypot(dx,dz),du=lc[0]-la[0],dv=lc[1]-la[1],hz=Math.abs(du)>Math.abs(dv),mx=(la[0]+lc[0])/2,mv=(la[1]+lc[1])/2;let face='return',src=[];
    if(hz&&mv>38){face='south';src=south;}else if(hz&&mv>18&&mv<19.1){face='court-north';src=court;}else if(hz&&mv<.1){face=mx<35?'west-north':'east-north';src=cells([Math.min(la[0],lc[0]),(la[0]+lc[0])/2,Math.max(la[0],lc[0])],.5);}else if(!hz){face=mx<1?'west-outer':mx<25?'west-inner':mx<60?'east-inner':'east-outer';src=sideRooms;}
    if(face==='south')src=south.map(([s,e])=>[s,e,.90]);if(face==='west-outer')src=[...cells([0,6.28,12.56,18.84],.94),[19.1,22.5,.30],[22.5,26.6,.32],[26.6,29.9,.36]];
    const poss=src.map(([s,e,r])=>{const ax=hz?0:1,d=hz?du:dv,t0=(s-la[ax])/d*len,t1=(e-la[ax])/d*len,m=(t0+t1)/2,w=Math.abs(t1-t0)*r;return[m-w/2,m+w/2];}).map(([s,e])=>[Math.max(.15,s),Math.min(len-.15,e)]).filter(([s,e])=>e-s>.4).sort((a,c)=>a[0]-c[0]);
    b.local(a[0],0,a[1],Math.atan2(-dz,dx),()=>CK.group(b,'023-','facade-'+face,()=>{const panel=(x0,x1,y0,y1)=>{if(x1>x0&&y1>y0)b.box((x0+x1)/2,(y0+y1)/2,-.035,x1-x0,y1-y0,.07,(y0>=16&&(face==='south'||face==='west-outer'))?'#d8d9d2':C.wall,(face==='south'||face==='west-outer')&&y0<16?18:24);};
     for(let fl=0;fl<6;fl++){const base=fl*H.floor;let ops=poss.map(([s,e])=>{const v=la[1]+(s+e)/2/len*dv,balc=face==='south'||(face==='west-outer'&&v<18.84);return{s,e,bottom:base+(balc?.18:.84),top:base+(balc?2.94:2.70),door:false,balcony:balc};});
      if(fl===0)for(const door of entrances.filter(q=>q.face===face)){const x=(door.axis===0?(door.u-la[0])/du:(door.v-la[1])/dv)*len,s=Math.max(0,x-door.width/2),e=Math.min(len,x+door.width/2);if(e>s+.15){ops=ops.filter(q=>q.e<s-.12||q.s>e+.12);ops.push({s,e,bottom:door.sill,top:3.03,door:true,doorName:door.name});}}
      ops.sort((a,c)=>a.s-c.s);let cur=0;
      for(const q of ops){panel(cur,q.s,base,base+H.floor);panel(q.s,q.e,base,q.bottom);panel(q.s,q.e,q.top,base+H.floor);const w=q.e-q.s,h=q.top-q.bottom,y=(q.top+q.bottom)/2,x=(q.s+q.e)/2,d=q.door?.34:q.balcony?1.35:.55;
       if(q.balcony){CK.group(b,'023-','photo-balcony',()=>{const wh='#dedfd8',br=fl===5?'#d8d9d2':'#858983';for(const xx of[q.s,q.e])b.box(xx,y,-d/2,.13,h,d,wh,24);for(const yy of[base+.16,base+2.99])b.box(x,yy,-d/2,w,.14,d,wh,24);b.box(x,base+.69,-.055,w,1.02,.13,wh,24);b.box(x,base+1.24,-.025,w+.05,.09,.20,wh,24);b.box(x,base+1.56,-d-.015,w,2.82,.045,br,fl<5?18:24);const cnt=face==='west-outer'?2:1,gw=w/cnt*.76,gh=1.86,gy=base+1.77;for(let j=0;j<cnt;j++){const cx=q.s+w*(j+.5)/cnt;b.box(cx,gy,-d+.04,gw,gh,.05,C.glass,5);for(const xx of[cx-gw/2,cx,cx+gw/2])b.box(xx,gy,-d+.08,.055,gh,.07,wh,37);for(const yy of[gy-gh/2,gy+gh/2,base+2.12])b.box(cx,yy,-d+.08,gw,.055,.07,wh,37);}if(fl===0)for(let gx=q.s+.14;gx<q.e-.08;gx+=.18)b.box(gx,base+2.08,.015,.03,1.58,.035,wh,37);});cur=q.e;continue;}
       if(q.doorName==='west-side'){CK.group(b,'023-','photo-west-door',()=>{const pt='#777b64',gl='#647f79',tr=q.top-.48,kk=q.bottom+.38;for(const xx of[q.s,q.e])b.box(xx,y,-d/2,.045,h,d,C.wall,18);for(const yy of[q.bottom,q.top])b.box(x,yy,-d/2,w,.045,d,C.wall,18);b.box(x,(tr+q.top)/2,-d,w-.12,q.top-tr-.08,.05,gl,5);for(const cx of[x-w/4,x+w/4]){b.box(cx,(kk+tr)/2,-d,w/2-.08,tr-kk-.06,.05,gl,5);b.box(cx,(q.bottom+kk)/2,-d+.025,w/2-.08,kk-q.bottom-.06,.065,pt,37);}for(const xx of[q.s+.045,q.e-.045])b.box(xx,y,-d+.06,.075,h,.09,pt,37);b.box(x,(q.bottom+tr)/2,-d+.065,.065,tr-q.bottom,.09,pt,37);for(const yy of[q.bottom+.035,kk,tr,q.top-.035])b.box(x,yy,-d+.065,w,.065,.09,pt,37);});cur=q.e;continue;}
       const fm=!q.door&&(face==='south'||face==='west-outer')?37:6;
       for(const xx of[q.s,q.e])b.box(xx,y,-d/2,.045,h,d,C.frame,24);for(const yy of[q.bottom,q.top])b.box(x,yy,-d/2,w,.045,d,C.frame,24);b.box(x,y,-d,w-.08,h-.06,.055,q.door?C.door:C.glass,5);for(const xx of[q.s+.05,x,q.e-.05])b.box(xx,y,-d+.05,.045,h,.07,C.frame,fm);for(const yy of[q.bottom+.035,q.top-.035])b.box(x,yy,-d+.05,w,.055,.07,C.frame,fm);if(!q.door)b.box(x,base+1.95,-d+.055,w,.035,.07,C.frame,fm);cur=q.e;
      }panel(cur,len,base,base+H.floor);b.box(len/2,base+3.14,.025,len,.12,.16,C.frame,24);
     }b.box(len/2,H.wall+.04,.035,len,.16,.18,C.frame,24);
    }));
   }
   b.local(O[0],0,O[1],R,()=>{
    for(const q of entrances)CK.group(b,'023-','entrance-'+q.name,()=>{const w=q.width;
     if(q.name==='main-south'){b.box(q.u,3.22,q.v+1.05,w+.8,.14,2.2,C.frame,24);b.box(q.u,.375,q.v+.60,w+.6,.75,1.2,C.stone,24);for(let k=0;k<5;k++){const h=.15*(k+1);b.box(q.u,h/2,q.v+3.705-(k+.5)*.501,w+.6,h,.501,C.stone,24);}}
     else if(q.name==='west-side'){b.box(q.u-.55,.375,q.v,1.1,.75,w+.3,C.stone,24);for(let k=0;k<5;k++){const h=.15*(k+1);b.box(q.u-3.355+(k+.5)*.451,h/2,q.v,.451,h,w+.3,C.stone,24);}b.box(q.u-.65,3.13,q.v,1.4,.15,w+.8,C.frame,24);for(const e of[-1,1]){b.box(q.u-.65,3.31,q.v+e*(w/2+.4),1.4,.30,.10,C.frame,24);for(let k=0;k<5;k++)b.box(q.u-3.355+(k+.5)*.451,.15*(k+1)+.43,q.v+e*(w/2+.10),.04,.86,.04,'#969c97',37);const z=q.v+e*(w/2+.10);b.beam([q.u-3.1295,1.01,z],[q.u-1.3255,1.61,z],.04,'#969c97',37);b.beam([q.u-1.3255,1.61,z],[q.u-.15,1.61,z],.04,'#969c97',37);b.box(q.u-.15,1.18,z,.04,.86,.04,'#969c97',37);}}
     else stdDoorSteps(b,q,C.stone);
    });
    CK.group(b,'023-','underground-daylight-strip',()=>{for(const[u0,v0,u1,v1]of skylight.parts){const w=u1-u0,d=v1-v0;b.box((u0+u1)/2,.20,v0,w,.4,.12,C.stone,24);b.box((u0+u1)/2,.20,v1,w,.4,.12,C.stone,24);b.box(u0,.20,(v0+v1)/2,.12,.4,d,C.stone,24);b.box(u1,.20,(v0+v1)/2,.12,.4,d,C.stone,24);b.box((u0+u1)/2,.43,(v0+v1)/2,w,.06,d,'#a4bcc0',5);const n=Math.ceil(w/1.5);for(let k=0;k<=n;k++)b.box(u0+w*k/n,.49,(v0+v1)/2,.05,.08,d,C.frame,6);for(const v of[v0,(v0+v1)/2,v1])b.box((u0+u1)/2,.49,v,w,.08,.05,C.frame,6);}});
   });
   return{strategy:'building023-v46',floors:6,basementFloors:2,sourceOutline:true,northUOpening:true,threeRoofBars:true,southMainEntrance:true,narrowUndergroundSkylight:true,fullCourtCover:false,dimensionFitted:true};
  }
  A.render=function(b,f,add){return f.properties.id===ID?render(b,f,add):prev(b,f,add);};Y.Building023={id:ID,render,world,local,pieces,heights:H,entrances,skylight};
 }

 // 024
 {const prev=A.render,ID='way/240825546',O=[-44.47,602.862],R=Math.atan2(2.843,65.428),world=BK.world(O,R),local=BK.local(O,R),pieces=(f,box)=>BK.pieces(f,box,local);
  const C={...DORM6_C_B,wall:'#747b77'},H={floor:3.2,wall:19.2,eave:19.4,ridge:22.5};
  const entrances=[{name:'main-south',u:34.4,v:39.066,face:'south',axis:0,outward:1,width:6.8,sill:.75},{name:'court-north',u:36.0,v:19.53,face:'court-north',axis:0,outward:-1,width:1.9,sill:.3},{name:'west-north',u:9.4,v:.039,face:'west-north',axis:0,outward:-1,width:1.8,sill:.3},{name:'east-north',u:56.1,v:-.037,face:'east-north',axis:0,outward:-1,width:1.8,sill:.75},{name:'west-side',u:-.115,v:31.1,face:'west-outer',axis:1,outward:-1,width:1.8,sill:.3},{name:'east-side',u:65.380,v:31.1,face:'east-outer',axis:1,outward:1,width:1.8,sill:.3},{name:'west-court-side',u:18.668,v:2.0,face:'west-inner',axis:1,outward:1,width:1.8,sill:.3},{name:'east-court-side',u:46.671,v:2.0,face:'east-inner',axis:1,outward:-1,width:1.8,sill:.3}];
  function render(b,f,add){const id=f.properties.pickId;b.id=id;add('024-source-roof-deck',F.surface(f.geometry,H.wall),C.roof,24,id);
   mkHipRoofs(b,f,id,world,pieces,'024',C,H.eave,[{name:'west-short',box:[-.144,0,18.675,19.457],axis:1,rise:3.1},{name:'east-short',box:[46.610,-.073,65.490,19.574],axis:1,rise:3.1},{name:'south-long',box:[-.144,19.70,65.490,39.182],axis:0,rise:3.1}],add);
   const map=x=>(x-239)/(1653-239)*65.490,cells=(xs,r=.67)=>xs.slice(1).map((x,i)=>[xs[i],x,r]);
   const south=cells([239,315,390,464,538,613,687,761,836,910,984,1058,1133,1207,1281,1356,1430,1504,1578,1653].map(map)),court=cells([464,538,613,687,761,836,910,984,1058,1133,1207,1281,1356,1430].map(map)),sideRooms=cells([0,3.243,6.486,9.729,12.972,16.215,19.457,23.4,27.3,31.1,35.1,39.1]);
   const ring=F.polygons(f.geometry)[0][0],pos=F.area(ring)>0;
   for(let i=1;i<ring.length;i++){let a=ring[i-1],c=ring[i];if(pos)[a,c]=[c,a];const la=local(a),lc=local(c),dx=c[0]-a[0],dz=c[1]-a[1],len=Math.hypot(dx,dz),du=lc[0]-la[0],dv=lc[1]-la[1],hz=Math.abs(du)>Math.abs(dv),mx=(la[0]+lc[0])/2,mv=(la[1]+lc[1])/2;let face='return',src=[];
    if(hz&&mv>38.8){face='south';src=south;}else if(hz&&mv>19.3&&mv<19.65){face='court-north';src=court;}else if(hz&&mv<.1){face=mx<35?'west-north':'east-north';src=cells([Math.min(la[0],lc[0]),(la[0]+lc[0])/2,Math.max(la[0],lc[0])],.20);}else if(!hz){face=mx<1?'west-outer':mx<25?'west-inner':mx<60?'east-inner':'east-outer';src=sideRooms;}
    if(face==='east-north')src=src.slice(0,1);
    const poss=src.map(([s,e,r])=>{const ax=hz?0:1,d=hz?du:dv,t0=(s-la[ax])/d*len,t1=(e-la[ax])/d*len,m=(t0+t1)/2,w=Math.abs(t1-t0)*r;return[m-w/2,m+w/2];}).filter(([s,e])=>s>.12&&e<len-.12&&e-s>.4).sort((a,c)=>a[0]-c[0]);
    b.local(a[0],0,a[1],Math.atan2(-dz,dx),()=>CK.group(b,'024-','facade-'+face,()=>{const en=face==='east-north',panel=(x0,x1,y0,y1)=>{if(x1>x0&&y1>y0)b.box((x0+x1)/2,(y0+y1)/2,-.035,x1-x0,y1-y0,.07,C.wall,en?18:24);};
     for(let fl=0;fl<6;fl++){const base=fl*H.floor;let ops=poss.map(([s,e])=>({s,e,bottom:base+.84,top:base+2.70,door:false}));
      if(fl===0)for(const door of entrances.filter(q=>q.face===face)){const x=(door.axis===0?(door.u-la[0])/du:(door.v-la[1])/dv)*len,s=Math.max(0,x-door.width/2),e=Math.min(len,x+door.width/2);if(e>s+.15){ops=ops.filter(q=>q.e<s-.12||q.s>e+.12);ops.push({s,e,bottom:door.sill,top:3.03,door:true});}}
      ops.sort((a,c)=>a.s-c.s);let cur=0;
      for(const q of ops){panel(cur,q.s,base,base+H.floor);panel(q.s,q.e,base,q.bottom);panel(q.s,q.e,q.top,base+H.floor);const w=q.e-q.s,h=q.top-q.bottom,y=(q.top+q.bottom)/2,x=(q.s+q.e)/2,d=q.door?.34:.55,fm=en?37:6;for(const xx of[q.s,q.e])b.box(xx,y,-d/2,.045,h,d,C.frame,24);for(const yy of[q.bottom,q.top])b.box(x,yy,-d/2,w,.045,d,C.frame,24);b.box(x,y,-d,w-.08,h-.06,.055,q.door?C.door:C.glass,5);for(const xx of[q.s+.05,x,q.e-.05])b.box(xx,y,-d+.05,.045,h,.07,C.frame,fm);for(const yy of[q.bottom+.035,q.top-.035])b.box(x,yy,-d+.05,w,.055,.07,C.frame,fm);if(!q.door)b.box(x,base+1.95,-d+.055,w,.035,.07,C.frame,fm);if(!q.door&&fl===0&&en)for(let gx=q.s+.12;gx<q.e-.08;gx+=.16)b.box(gx,y,.02,.03,h,.035,C.frame,fm);cur=q.e;}
      panel(cur,len,base,base+H.floor);if(!en)b.box(len/2,base+3.14,.025,len,.12,.16,C.frame,24);
     }b.box(len/2,H.wall+.04,.035,len,.16,.18,C.frame,24);
    }));
   }
   b.local(O[0],0,O[1],R,()=>{for(const q of entrances)CK.group(b,'024-','entrance-'+q.name,()=>{const w=q.width;
    if(q.name==='main-south'){b.box(q.u,.375,q.v+.60,w+.6,.75,1.2,C.stone,24);for(let k=0;k<5;k++){const h=.15*(k+1);b.box(q.u,h/2,q.v+3.705-(k+.5)*.501,w+.6,h,.501,C.stone,24);}}
    else if(q.name==='east-north'){b.box(q.u,.375,q.v-.55,w+.3,.75,1.1,C.stone,24);for(let k=0;k<5;k++){const h=.15*(k+1);b.box(q.u,h/2,q.v-3.355+(k+.5)*.451,w+.3,h,.451,C.stone,24);}b.box(q.u,3.13,q.v-.65,w+.8,.15,1.4,C.frame,24);for(const e of[-1,1]){b.box(q.u+e*(w/2+.4),3.31,q.v-.65,.10,.30,1.4,C.frame,24);const x=q.u+e*(w/2+.10),v0=q.v-3.1295,v1=q.v-1.3255,v2=q.v-.15;for(let k=0;k<5;k++)b.box(x,.15*(k+1)+.43,q.v-3.355+(k+.5)*.451,.04,.86,.04,C.frame,37);b.box(x,1.18,v2,.04,.86,.04,C.frame,37);b.beam([x,1.01,v0],[x,1.61,v1],.04,C.frame,37);b.beam([x,1.61,v1],[x,1.61,v2],.04,C.frame,37);b.beam([x,.27,v0],[x,.87,v1],.025,C.frame,37);b.beam([x,.87,v1],[x,.87,v2],.025,C.frame,37);for(let v=v0+.14;v<v2-.07;v+=.14){const tp=v<v1?1.01+(v-v0)/(v1-v0)*.60:1.61;b.box(x,tp-.37,v,.018,.74,.018,C.frame,37);}}}
    else stdDoorSteps(b,q,C.stone);
   });});
   return{strategy:'building024-v46',floors:6,basementFloors:2,sourceOutline:true,northUOpening:true,threeRoofBars:true,southMainEntrance:true,undergroundSkylightModeled:false,fullCourtCover:false,dimensionFitted:true};
  }
  A.render=function(b,f,add){return f.properties.id===ID?render(b,f,add):prev(b,f,add);};Y.Building024={id:ID,render,world,local,pieces,heights:H,entrances};
 }

 // --- 028, 029, 030: Wudian Roof Buildings ---
 {function makeWudian(spec){
   const prev=A.render,{tag,id,O,R,H,photoLen,photoUpper,photoLower,doorC,doorW,cols,extraRoof,friezeFn,signFn,matPlinth,retSpec}=spec;
   const world=BK.world(O,R),local=BK.local(O,R);
   function render(b,f,add){const pid=f.properties.pickId;b.id=pid;const ps=F.polygons(f.geometry)[0][0].map(local),xs=ps.map(p=>p[0]),zs=ps.map(p=>p[1]),x0=Math.min(...xs),x1=Math.max(...xs),z0=Math.min(...zs),z1=Math.max(...zs),half=(x1-x0)/2,cx=(x0+x1)/2;
    const profile=p=>{const[u,v]=local(p),t=Math.max(0,Math.min(1,(u-x0)/half,(x1-u)/half,(v-z0)/half,(z1-v)/half));return H.eave+(H.ridge-H.eave)*Math.pow(t,1.28);};
    add(tag+'-wudian-four-slope-roof',F.profiledSurface(f.geometry,profile,.85),'#646f69',25,pid);
    add(tag+'-roof-underside',F.surface(f.geometry,H.wall),'#4e5d56',24,pid);
    const vertex=(u,y,v)=>{const p=world(u,v);return[p[0],y,p[1]];},rn=[cx,z0+half],rs=[cx,z1-half],ridgePaths=[[rn,rs],[[x0,z0],rn],[[x1,z0],rn],[[x0,z1],rs],[[x1,z1],rs]];
    for(let j=0;j<ridgePaths.length;j++){const[a,c]=ridgePaths[j],g=new G.Geometry(),n=Math.max(1,Math.ceil(Math.hypot(c[0]-a[0],c[1]-a[1])/.6)),dx=c[0]-a[0],dz=c[1]-a[1],len=Math.hypot(dx,dz),ox=-dz/len*.095,oz=dx/len*.095;for(let k=0;k<n;k++){const t=k/n,t1=(k+1)/n,p=[a[0]+dx*t,a[1]+dz*t],q=[a[0]+dx*t1,a[1]+dz*t1],pts=[[p[0]+ox,p[1]+oz],[q[0]+ox,q[1]+oz],[q[0]-ox,q[1]-oz],[p[0]-ox,p[1]-oz]].map(v=>{v[0]=Math.max(x0,Math.min(x1,v[0]));v[1]=Math.max(z0,Math.min(z1,v[1]));return vertex(v[0],profile(world(...v))+.12,v[1]);});g.quad(...pts);}add(tag+'-roof-ridge-'+j,g,'#818b80',25,pid);}
    if(extraRoof)b.local(O[0],0,O[1],R,()=>CK.group(b,tag+'-','ridge-end-ornaments',()=>{for(const[v,sg]of[[z0+half,-1],[z1-half,1]]){b.box(cx,H.ridge+.24,v,.30,.46,.48,'#6b746c',25);for(let k=0;k<5;k++){const t=k/4;b.box(cx,H.ridge+.35+t*.48,v+sg*(.10+t*.30),.24,.18,.22,'#6b746c',25);}}}));
    const tile=new G.Geometry();for(let v=z0+.3;v<z1;v+=.43){const inset=Math.min(half,v-z0,z1-v);for(const side of[-1,1]){const from=side<0?x0:x1,to=side<0?x0+inset:x1-inset;for(let k=0;k<16;k++){const a=from+(to-from)*k/16,c=from+(to-from)*(k+1)/16;tile.quad(...[[a,v-.025],[c,v-.025],[c,v+.025],[a,v+.025]].map(p=>vertex(p[0],profile(world(...p))+.03,p[1])));}}}add(tag+'-roof-tile-ribs',tile,'#889188',25,pid);
    const endCaps=F.capTriangles(F.polygons(f.geometry)[0]).map(t=>t.map(local));
    for(const side of[-1,1]){const g=new G.Geometry();for(let u=x0+.3;u<x1-.1;u+=.43){const inset=Math.min(half,u-x0-.06,x1-u-.06);if(inset<=0)continue;const from=side<0?z0:z1,to=side<0?z0+inset:z1-inset;for(let k=0;k<16;k++){const a=from+(to-from)*k/16,c=from+(to-from)*(k+1)/16;for(const tri of endCaps){let p=tri;for(const[ax,val,gr]of[[0,u-.025,true],[0,u+.025,false],[1,Math.min(a,c),true],[1,Math.max(a,c),false]])if(p.length)p=BK.clip(p,ax,val,gr);for(let j=1;j<p.length-1;j++)g.tri(...[p[0],p[j],p[j+1]].map(q=>vertex(q[0],profile(world(...q))+.03,q[1])));}}}add(tag+'-roof-end-tile-ribs-'+(side<0?'north':'south'),g,'#889188',25,pid);}
    const ring=F.polygons(f.geometry)[0][0],pos=F.area(ring)>0;
    for(let i=1;i<ring.length;i++){let a=ring[i-1],c=ring[i];if(pos)[a,c]=[c,a];const dx=c[0]-a[0],dz=c[1]-a[1],len=Math.hypot(dx,dz),la=local(a),lc=local(c);
     if(!photoLen){
      const count=len>25?9:4,stride=len/count,west=len>25&&(la[0]+lc[0])/2<x0+.2;
      b.local(a[0],0,a[1],Math.atan2(-dz,dx),()=>CK.group(b,'028-','facade-'+i,()=>{
       const panel=(s,e,lo,hi)=>{if(e>s&&hi>lo)b.box((s+e)/2,(lo+hi)/2,-.47,e-s,hi-lo,.12,'#d4d2c3',24);};
       for(let fl=0;fl<2;fl++){const base=H.floor*fl,bot=base+.88,top=base+3.15;let cur=0;
        for(let k=0;k<count;k++){const mid=(k+.5)*stride,w=Math.min(2.45,stride*.61),s=mid-w/2,e=mid+w/2;
         if(west&&fl===0&&k===Math.floor(count/2)){const sill=.90,dT=3.30,tr=2.85,kk=1.72;panel(cur,s,0,H.floor);panel(s,e,0,sill);panel(s,e,dT,H.floor);for(const xx of[s,e])b.box(xx,(sill+dT)/2,-.62,.09,dT-sill,.36,'#683c30',20);b.box(mid,dT,-.62,w,.09,.36,'#683c30',20);b.box(mid,(tr+dT)/2,-.82,w-.10,dT-tr-.08,.06,'#4d6260',5);for(const sd of[-1,1]){const x=mid+sd*w/4,lf=w/2-.08;b.box(x,(sill+kk)/2,-.79,lf,kk-sill,.10,'#743d2e',20);b.box(x,(kk+tr)/2,-.82,lf,tr-kk-.06,.06,'#4d6260',5);for(const y of[kk,tr])b.box(x,y,-.75,lf,.065,.08,'#743d2e',20);for(const fr of[-.25,0,.25])b.box(x+fr*lf,(kk+tr)/2,-.74,.028,tr-kk,.065,'#743d2e',20);for(const t of[.25,.5,.75])b.box(x,kk+(tr-kk)*t,-.74,lf,.028,.065,'#743d2e',20);}for(const xx of[s+.045,mid,e-.045])b.box(xx,(sill+dT)/2,-.73,.075,dT-sill,.10,'#743d2e',20);for(let t=1;t<8;t++)b.box(s+w*t/8,(tr+dT)/2,-.74,.025,dT-tr,.07,'#743d2e',20);b.box(mid,.45,-1.20,w+.5,.90,1.40,'#a8aaa0',24);for(let j=0;j<6;j++){const h=.15*(6-j);b.box(mid,h/2,-1.95-(j+.5)*.30,w+.5,h,.30,'#a8aaa0',24);}cur=e;continue;}
         panel(cur,s,base,base+H.floor);panel(s,e,base,bot);panel(s,e,top,base+H.floor);for(const x of[s,e])b.box(x,(bot+top)/2,-.62,.07,top-bot,.36,'#744d40',6);for(const y of[bot,top])b.box(mid,y,-.62,w,.07,.36,'#744d40',6);b.box(mid,(bot+top)/2,-.82,w-.1,top-bot-.1,.05,'#4d6260',5);for(let q=1;q<4;q++)b.box(s+w*q/4,(bot+top)/2,-.78,.045,top-bot,.07,'#855344',6);b.box(mid,bot+(top-bot)*.64,-.78,w,.05,.07,'#855344',6);cur=e;
        }panel(cur,len,base,base+H.floor);b.box(len/2,base+.12,-.285,len,.24,.38,'#deddd0',24);if(fl===0)b.box(len/2,-.12,-.42,len,.56,.34,'#a5a69c',24);
       }for(let k=0;k<=count;k++)b.box(Math.min(len-.10,Math.max(.1,k*stride)),H.wall/2,-.29,west?.30:.20,H.wall,.34,west?'#743d2e':'#e1dfce',west?20:24);b.box(len/2,H.wall-.10,-.22,len,.26,.56,'#6b4a3f',6);b.box(len/2,H.wall+.12,-.12,len,.22,.48,'#44564d',24);
      }));
     }else{
      const south=len>30&&(la[0]+lc[0])/2>15,count=len>25?9:Math.max(1,Math.round(len/4.1)),stride=len/count;
      b.local(a[0],0,a[1],Math.atan2(-dz,dx),()=>CK.group(b,tag+'-',south?'south-photo-facade':'secondary-facade-'+i,()=>{
       const panel=(s,e,lo,hi)=>{if(e>s&&hi>lo)b.box((s+e)/2,(lo+hi)/2,-.47,e-s,hi-lo,.12,'#e0ded2',24);};
       for(let fl=0;fl<2;fl++){const base=H.floor*fl,bot=base+(fl?.66:.68),top=base+(fl?3.29:2.9);let ops=south?(fl?photoUpper:photoLower).map(([s,e])=>({s:s/photoLen*len,e:e/photoLen*len,bottom:bot,top})):Array.from({length:count},(_,k)=>{const mid=(k+.5)*stride,w=Math.min(2.45,stride*.61);return{s:mid-w/2,e:mid+w/2,bottom:bot,top};});
        if(south&&fl===0){const mid=doorC/photoLen*len,w=doorW/photoLen*len;ops.push({s:mid-w/2,e:mid+w/2,bottom:.42,top:3.01,door:true});}
        ops.sort((a,c)=>a.s-c.s);let cur=0;
        for(const q of ops){const{s,e,bottom,top}=q,mid=(s+e)/2,w=e-s;panel(cur,s,base,base+H.floor);panel(s,e,base,bottom);panel(s,e,top,base+H.floor);for(const x of[s,e])b.box(x,(bottom+top)/2,-.62,.07,top-bottom,.36,'#853d34',south?20:6);for(const y of[bottom,top])b.box(mid,y,-.62,w,.07,.36,'#853d34',south?20:6);b.box(mid,(bottom+top)/2,-.82,w-.1,top-bottom-.1,.05,q.door?'#8e302b':'#4d6260',q.door?20:5);
         if(q.door){for(const sd of[-1,1]){b.box(mid+sd*w*.145,1.95,-.77,w*.235,1.55,.055,'#9d9c81',5);b.box(mid+sd*w*.395,1.95,-.77,w*.095,1.55,.055,'#9d9c81',5);}b.box(mid,1.90,-.72,.09,2.1,.09,'#84332e',20);if(spec.handle){b.box(mid+.015,1.10,-.670,.050,.20,.016,'#b5b8b2',29);b.box(mid+.080,1.135,-.645,.150,.028,.045,'#b5b8b2',29);}}
         else{const divs=Math.max(3,Math.round(w/.45));for(let k=1;k<divs;k++)b.box(s+w*k/divs,(bottom+top)/2,-.78,.045,top-bottom,.07,'#8b4238',south?20:6);for(const y of[bottom+(top-bottom)*.65,bottom+(top-bottom)*.83])b.box(mid,y,-.78,w,.05,.07,'#8b4238',south?20:6);}
         cur=e;
        }panel(cur,len,base,base+H.floor);b.box(len/2,base+.12,-.31,len,.24,.38,'#e1dfd3',24);
       }
       const columns=south?cols.map(x=>x/photoLen*len):Array.from({length:count+1},(_,k)=>Math.min(len-.1,Math.max(.1,k*stride)));
       for(const x of columns)b.box(x,H.wall/2,-.25,.33,H.wall,.40,'#a2483e',south?20:6);
       b.box(len/2,matPlinth[0],-.20,len,matPlinth[1],.50,'#a5a69c',24);if(!south)b.box(len/2,H.wall-.12,-.18,len,.38,.60,'#3f6b63',24);
       if(south)CK.group(b,tag+'-','south-painted-frieze',()=>friezeFn(b,len,columns));
       if(south){const x=doorC/photoLen*len,w=doorW/photoLen*len;signFn(b,x,w);}
      }));
     }
    }
    return retSpec;
   }
   A.render=function(b,f,add){return f.properties.id===id?render(b,f,add):prev(b,f,add);};Y['Building'+tag]={id,render,world,local,heights:H};
  }
  const p29=x=>(x-195)/(1690-195)*39.585,p30=x=>(x+50)/(1942+50)*38.227;
  makeWudian({tag:'028',id:'way/240832218',O:[-316.874,-246.008],R:Math.atan2(.211,17.773),H:{floor:3.9,wall:7.8,eave:8.05,ridge:12.1},retSpec:{strategy:'building028-v46',floors:2,sourceOutline:true,roofType:'wudian',fiveRidges:true,windowRhythmFitted:true,entranceVerified:true,entranceDimensionsFitted:true,heightMeasured:false}});
  makeWudian({tag:'029',id:'way/240832221',O:[-212.826,-265.062],R:-Math.PI/2+Math.atan2(.400,39.585),H:{floor:3.7,wall:7.4,eave:7.65,ridge:11.7},photoLen:39.585,
   photoUpper:[[249,462],[509,717],[769,841],[885,1011],[1056,1122],[1168,1383],[1428,1645]].map(p=>p.map(p29)),
   photoLower:[[239,310],[385,459],[505,715],[770,839],[1056,1122],[1170,1245],[1303,1375],[1428,1645]].map(p=>p.map(p29)),
   doorC:p29(947),doorW:p29(1011)-p29(880),cols:[218,480,741,1146,1409,1660].map(p29),matPlinth:[.20,.40],
   friezeFn:(b,len,cols)=>{const y=7.235;b.box(len/2,y,-.18,len,.39,.60,'#315e68',24);for(const yy of[7.055,7.415])b.box(len/2,yy,.135,len,.03,.025,'#709681',24);for(let j=0;j<cols.length-1;j++){const mid=(cols[j]+cols[j+1])/2,w=(cols[j+1]-cols[j])*.60;b.box(mid,y,.141,w,.22,.016,'#274859',24);const pl=[[-w/2+.15,-.13],[w/2-.15,-.13],[w/2,0],[w/2-.15,.13],[-w/2+.15,.13],[-w/2,0],[-w/2+.15,-.13]];for(let k=1;k<pl.length;k++)b.beam([mid+pl[k-1][0],y+pl[k-1][1],.16],[mid+pl[k][0],y+pl[k][1],.16],.018,'#819d80',24);for(const dx of[-w*.23,0,w*.23])b.box(mid+dx,y,.17,.085,.10,.014,'#688f91',24);}for(const x of cols){b.box(x,y,.144,.36,.29,.018,'#698980',24);b.box(x,y,.163,.12,.20,.016,'#29495c',24);}},
   signFn:(b,x,w)=>{b.box(x,3.48,-.385,w,.70,.12,'#352e2b',24);for(const xx of[x-w/2-.45,x+w/2+.45]){b.box(xx,2.85,-.16,.11,.32,.18,'#344342',24);b.box(xx,2.9,-.05,.10,.13,.11,'#d8d4bc',5);}b.box(x,.21,-.175,w+.18,.42,1.45,'#aaa99f',24);for(let k=0;k<3;k++){const h=.14*(k+1);b.box(x,h/2,1.565-(k+.5)*(1.015/3),w+.18,h,1.015/3,'#aaa99f',24);}},
   retSpec:{strategy:'building029-v46',floors:2,sourceOutline:true,roofType:'wudian',fiveRidges:true,windowRhythmFitted:true,southFacadePhotoLed:true,entranceVerified:true,heightMeasured:false}});
  makeWudian({tag:'030',id:'way/240832224',O:[-103.825,-267.515],R:-Math.PI/2+Math.atan2(.244,38.227),H:{floor:3.7,wall:7.4,eave:7.65,ridge:11.7},photoLen:38.227,extraRoof:true,handle:true,
   photoUpper:[[-20,267],[335,636],[704,800],[858,1034],[1092,1187],[1254,1538],[1603,1888]].map(p=>p.map(p30)),
   photoLower:[[-20,70],[175,265],[335,432],[538,633],[704,798],[1094,1190],[1257,1352],[1461,1540],[1610,1704],[1800,1887]].map(p=>p.map(p30)),
   doorC:p30(946.5),doorW:p30(1035)-p30(858),cols:[-32,306,666,1218,1568,1923].map(p30),matPlinth:[-.125,1.05],
   friezeFn:(b,len,cols)=>{const y=7.235;b.box(len/2,y,-.18,len,.39,.60,'#315e68',24);for(const yy of[7.055,7.415])b.box(len/2,yy,.135,len,.03,.025,'#709681',24);for(let j=0;j<cols.length-1;j++){const mid=(cols[j]+cols[j+1])/2,w=(cols[j+1]-cols[j])*.53;b.box(mid,y,.141,w,.245,.016,'#73958c',24);const pl=[[-w/2+.13,-.135],[w/2-.13,-.135],[w/2,-.03],[w/2,.03],[w/2-.13,.135],[-w/2+.13,.135],[-w/2,.03],[-w/2,-.03],[-w/2+.13,-.135]];for(let k=1;k<pl.length;k++)b.beam([mid+pl[k-1][0],y+pl[k-1][1],.163],[mid+pl[k][0],y+pl[k][1],.163],.019,'#346477',24);for(let k=0;k<56;k++){const a=-w*.40+w*.80*k/56,c=-w*.40+w*.80*(k+1)/56;b.beam([mid+a,y+.045*Math.sin(k*Math.PI/8),.169],[mid+c,y+.045*Math.sin((k+1)*Math.PI/8),.169],.023,'#294a4d',24);}}for(const x of cols){b.box(x,y,.144,.28,.31,.018,'#799791',24);for(const dx of[-.07,.07])b.box(x+dx,y,.163,.028,.23,.016,'#365e77',24);}},
   signFn:(b,x,w)=>{b.box(x,3.48,-.385,w*1.50,.70,.12,'#231e1c',24);b.sign('北京大学艺术学院',x,3.48,-.315,w*1.46,.65,0);const uv=b.signs.get('北京大学艺术学院_false');if(uv){const px=uv[0]*4096,py=(1-uv[1]-uv[3])*4096;b.ctx.fillStyle='#231e1c';b.ctx.fillRect(px,py,512,128);b.ctx.fillStyle='#69aea2';b.ctx.font='600 54px serif';b.ctx.textAlign='center';b.ctx.textBaseline='middle';b.ctx.fillText('北京大学艺术学院',px+256,py+65);}for(const xx of[x-w/2-.45,x+w/2+.45]){b.box(xx,2.85,-.16,.11,.32,.18,'#344342',24);b.box(xx,2.9,-.05,.10,.13,.11,'#d8d4bc',5);}b.box(x,.21,-.175,w+.18,.42,1.45,'#aaa99f',24);for(let k=0;k<3;k++){const h=.14*(k+1);b.box(x,h/2,1.565-(k+.5)*(1.015/3),w+.18,h,1.015/3,'#aaa99f',24);}},
   retSpec:{strategy:'building030-v46',floors:2,sourceOutline:true,roofType:'wudian',fiveRidges:true,windowRhythmFitted:true,southFacadePhotoLed:true,entranceVerified:true,artPlaque:true,heightMeasured:false}});
 }

 // --- 033 & 034 ---
 {const prev=A.render,ID='way/240832238',O=[-416.719,291.343],R=Math.atan2(1.377,28.918),H={body:15.975,total:16.8},world=BK.world(O,R),local=BK.local(O,R),pieces=(f,box)=>BK.pieces(f,box,local);
  function render(b,f,add){const id=f.properties.pickId;b.id=id;
   A.footprint(b,{...f,properties:{...f.properties,height:H.body,floors:5,roofTreatment:'flat',architecture:{...f.properties.architecture,strategy:'footprint',style:'dorm'}}},(k,...args)=>{if(!k.startsWith('v30-flat-roof-'))add(k,...args);},{height:H.body,floors:5,roof:'flat',style:'dorm',key:'033-unverified-facade'});
   for(const pg of F.polygons(f.geometry))for(let ri=0;ri<pg.length;ri++){const ring=pg[ri],sgn=(F.area(ring)>0?1:-1)*(ri?-1:1);for(let i=1;i<ring.length;i++){const a=ring[i-1],c=ring[i],dx=c[0]-a[0],dz=c[1]-a[1],len=Math.hypot(dx,dz);if(len<1e-8||len>=3.4)continue;b.local((a[0]+c[0])/2,0,(a[1]+c[1])/2,Math.atan2(dz/len*sgn,-dx/len*sgn),()=>{const bx=(part,y,z,w,h,d,col)=>b.mesh('033-return-'+part,b.geo('box',G.box),0,y,z,w,h,d,col,24);bx('cornice',H.body-.18,.01,len,.24,.30,'#c7cbbf');bx('parapet',H.body+.35,-.16,len,.75,.29,'#b1b8ac');bx('coping',H.body+.76,-.16,len+.06,.13,.42,'#cbd0c2');});}}
   for(const q of[{name:'west-dark-step',box:[-.1,-3,16,19],height:H.body-.28,color:'#737d73'},{name:'main-light-flat',box:[16,-3,66,19],height:H.body,color:'#a5ab99'}]){const g=new G.Geometry();for(const p of pieces(f,q.box))for(let k=1;k<p.length-1;k++)g.tri(...[p[0],p[k],p[k+1]].map(pt=>{const w=world(...pt);return[w[0],q.height,w[1]];}));add('033-flat-roof-'+q.name,g,q.color,24,id);}
   const a=world(16,.405),c=world(16,18.075),riser=new G.Geometry();riser.quad([a[0],H.body-.28,a[1]],[c[0],H.body-.28,c[1]],[c[0],H.body,c[1]],[a[0],H.body,a[1]]);add('033-west-roof-step-riser',riser,'#919b8d',24,id);
   return{strategy:'building033-v46',floors:5,totalHeight:16.8,roof:'flat',sourceOutline:true,facadePlaceholder:true,facadeVerified:false,entranceVerified:false,restaurantCanopyCopied:false};
  }
  A.render=function(b,f,add){return f.properties.id===ID?render(b,f,add):prev(b,f,add);};Y.Building033={id:ID,render,world,local,pieces,heights:H};
 }
 {const prev=A.render,ID='way/240832239',O=[-410.792,337.078],R=Math.atan2(1.443,45.819),H={floor:3.1,body:18.6,total:18.9},world=BK.world(O,R),local=BK.local(O,R),pieces=(f,box)=>BK.pieces(f,box,local);
  function render(b,f,add){const id=f.properties.pickId;b.id=id;add('034-L-flat-roof',F.surface(f.geometry,H.body),'#93998b',24,id);
   const ring=F.polygons(f.geometry)[0][0],pos=F.area(ring)>0;
   for(let i=1;i<ring.length;i++){let a=ring[i-1],c=ring[i];if(pos)[a,c]=[c,a];const dx=c[0]-a[0],dz=c[1]-a[1],len=Math.hypot(dx,dz),la=local(a),lc=local(c),east=(la[0]+lc[0])/2>45,south=(la[1]+lc[1])/2>14&&Math.abs(dx)>20,cnt=Math.max(1,Math.round(len/3.6)),stride=len/cnt;
    b.local(a[0],0,a[1],Math.atan2(-dz,dx),()=>CK.group(b,'034-','facade-'+i,()=>{
     const panel=(s,e,lo,hi,col)=>{if(e>s&&hi>lo)b.box((s+e)/2,(lo+hi)/2,-.045,e-s,hi-lo,.09,col,24);},fOpens=[];
     for(let fl=0;fl<6;fl++){const base=fl*H.floor,col=fl<2?'#b9bcb5':'#975e51',holes=[];for(let k=0;k<cnt;k++){const x=(k+.5)*stride,w=Math.min(2.05,stride*.61);if(east&&fl===0&&x>len-6)continue;holes.push({s:x-w/2,e:x+w/2,lo:base+.8,hi:base+2.5});}if(east&&fl===0)holes.push({s:len-3.5,e:len-1.2,lo:0,hi:2.9,door:true});holes.sort((a,b)=>a.s-b.s);if(fl<2)fOpens.push(...holes);let cur=0;for(const h of holes){panel(cur,h.s,base,base+H.floor,col);panel(h.s,h.e,base,h.lo,col);panel(h.s,h.e,h.hi,base+H.floor,col);const x=(h.s+h.e)/2,w=h.e-h.s;for(const xx of[h.s,h.e])b.box(xx,(h.lo+h.hi)/2,-.15,.065,h.hi-h.lo,.30,'#424a49',24);for(const yy of[h.lo,h.hi])b.box(x,Math.max(.03,yy),-.15,w,.06,.3,'#424a49',24);if(!h.door){b.box(x,(h.lo+h.hi)/2,-.34,w-.1,h.hi-h.lo-.1,.05,'#6f8990',5);b.box(x,(h.lo+h.hi)/2,-.29,.06,h.hi-h.lo,.07,'#d0d7d2',24);}cur=h.e;}panel(cur,len,base,base+H.floor,col);}
     CK.group(b,'034-','gray-joints',()=>{for(let y=.65;y<6.2;y+=.8){let sp=[[0,len]];for(const h of fOpens.filter(h=>y+.013>h.lo&&y-.013<h.hi))sp=sp.flatMap(([s,e])=>[[s,Math.min(e,h.s)],[Math.max(s,h.e),e]]).filter(([s,e])=>e>s);for(const[s,e]of sp)b.box((s+e)/2,y,.009,e-s,.026,.025,'#989f98',24);}});
     b.box(len/2,6.2,.03,len,.13,.17,'#d6d7ca',24);b.box(len/2,18.72,.13,len,.28,.45,'#dedcc8',24);
     if(south)for(let k=1;k<cnt;k++){const x=k*stride;b.box(x,11.8,.16,.07,13,.08,'#d6d9cd',24);for(let fl=2;fl<6;fl++){b.box(x,fl*3.1+.55,.27,.64,.43,.48,'#d1d7cb',24);b.box(x,fl*3.1+.55,.52,.44,.27,.02,'#85938a',24);}}
     if(east)CK.group(b,'034-','east-entry',()=>{const eb=(x,...v)=>b.box(len-x,...v),sill=.60,head=3.12,tr=2.55,fr=2.25;
      eb(2.35,.30,1.35,2.9,.6,2.8,'#afb4aa',24);eb(2.35,3.28,1.12,3.25,.28,2.7,'#454c49',24);
      CK.group(b,'034-','doorway-pocket',()=>{eb(2.35,1.75,-.83,2.30,2.30,.06,'#737b74',24);for(const x of[1.23,3.47])eb(x,1.75,-.40,.06,2.30,.80,'#b9bcb5',24);eb(2.35,2.87,-.40,2.30,.06,.80,'#b9bcb5',24);eb(2.35,.57,-.40,2.30,.06,.80,'#afb4aa',24);});
      CK.group(b,'034-','vestibule-frame',()=>{for(const x of[.95,3.75])eb(x,(sill+head)/2,fr,.10,head-sill,.12,'#424a49',24);eb(1.99,(sill+head)/2,fr,.30,head-sill,.18,'#b9bcb5',24);
       for(const[x,w]of[[1.43,.86],[2.92,1.56]]){for(const y of[sill,tr,head])eb(x,y,fr,w,.075,.12,'#424a49',24);for(const[lo,hi]of[[sill+.04,tr-.04],[tr+.04,head-.04]])eb(x,(lo+hi)/2,fr-.035,w-.06,hi-lo,.035,'#809594',5);}
       eb(2.92,(sill+tr)/2,fr,.055,tr-sill,.10,'#424a49',24);for(const x of[2.84,3.00])eb(x,1.59,fr+.09,.028,.55,.04,'#313d38',24);
       for(const y of[sill,tr,head])eb(3.75,y,1.10,.10,.075,2.30,'#424a49',24);for(const z of[0,1.10])eb(3.75,(sill+head)/2,z,.10,head-sill,.075,'#424a49',24);
       for(const[lo,hi]of[[sill+.04,tr-.04],[tr+.04,head-.04]])for(const z of(lo>tr?[.55,1.65]:[.55]))eb(3.75,(lo+hi)/2,z,.035,hi-lo,1.025,'#809594',5);
       CK.group(b,'034-','open-side-door',()=>{for(const x of[3.75,2.70])eb(x,(sill+tr)/2,1.10,.06,tr-sill,.08,'#424a49',24);for(const y of[sill,tr])eb(3.225,y,1.10,1.05,.075,.08,'#424a49',24);eb(3.225,(sill+tr)/2,1.10,.97,tr-sill-.08,.035,'#809594',5);eb(2.80,1.59,1.17,.028,.55,.04,'#313d38',24);});
      });
      const g=new G.Geometry();g.quad(...[[3.8,.6,1.4],[9.8,0,1.4],[9.8,0,2.7],[3.8,.6,2.7]].map(p=>b.world([len-p[0],p[1],p[2]])));b.e.add('ramp-surface',g,Y.M.identity(),'#b4b8ad',[24,id,0,0]);
      for(let k=0;k<=6;k++){const x=3.8+k,y=.6-k*.1;for(const z of[1.4,2.7])eb(x,y+.52,z,.06,1.04,.06,'#303c36',24);}
      CK.group(b,'034-','ramp-rail',()=>{for(const z of[1.4,2.7])for(const h of[1.05,.53])b.beam([len-3.8,.6+h,z],[len-9.8,h,z],.035,'#303c36',24);});
      CK.group(b,'034-','short-stairs',()=>{for(const[st,en,ht]of[[2.75,3.005,.40],[3.005,3.34,.20]])eb(2.9,ht/2,(st+en)/2,1.5,ht,en-st,'#aeb4aa',24);});
     });
    }));
   }
   return{strategy:'building034-v46',visualRows:6,officialFloorCount:null,sourceOutline:true,eastEntrance:true,heightMeasured:false,upperSetbackVerified:false};
  }
  A.render=function(b,f,add){return f.properties.id===ID?render(b,f,add):prev(b,f,add);};Y.Building034={id:ID,render,world,local,pieces,heights:H};
 }

 // --- 037 & 038: Shared 6-Floor Balcony Dormitory Renderer ---
 {function makeDorm37_38(spec){
   const prev=A.render,{tag,id,O,R,roofBox,mapMax,stairCentres,entrances,eastCells,bandStart0,mainSouthDoor,retSpec}=spec;
   const C={...DORM6_C_B,wall:'#747b77'},H={floor:3.2,wall:19.2,eave:19.4,ridge:22.5},world=BK.world(O,R),local=BK.local(O,R),pieces=(f,box)=>BK.pieces(f,box,local);
   function render(b,f,add){const pid=f.properties.pickId;b.id=pid;const vertex=(u,y,v)=>{const p=world(u,v);return[p[0],y,p[1]];};
    add(tag+'-source-roof-deck',F.surface(f.geometry,H.wall),C.roof,24,pid);
    mkHipRoofs(b,f,pid,world,pieces,tag,C,H.eave,[{name:'long-independent',box:roofBox,axis:0,rise:3.1}],add);
    const map=x=>(x-234)/(1655-234)*mapMax,cells=(xs,r=.68)=>xs.slice(1).map((x,i)=>[xs[i],x,r]);
    const south=cells([234,309,384,458,533,608,682,757,832,906,981,1056,1130,1205,1280,1355,1430,1505,1580,1655].map(map));
    const north=cells([234,309,384,458,533,610,684,759,833,908,982,1057,1131,1205,1280,1355,1428,1503,1579,1655].map(map));
    const stairW=3.55,rawRing=F.polygons(f.geometry)[0][0],pts=rawRing.slice(0,-1),simple=pts.filter((p,i)=>{const a=pts[(i+pts.length-1)%pts.length],c=pts[(i+1)%pts.length];return Math.abs((c[0]-a[0])*(p[1]-a[1])-(c[1]-a[1])*(p[0]-a[0]))/Math.hypot(c[0]-a[0],c[1]-a[1])>.02;}),ring=[...simple,simple[0]],pos=F.area(ring)>0;
    for(let i=1;i<ring.length;i++){let a=ring[i-1],c=ring[i];if(pos)[a,c]=[c,a];const la=local(a),lc=local(c),dx=c[0]-a[0],dz=c[1]-a[1],len=Math.hypot(dx,dz),du=lc[0]-la[0],dv=lc[1]-la[1],hz=Math.abs(du)>Math.abs(dv),mx=(la[0]+lc[0])/2,mv=(la[1]+lc[1])/2,face=hz?(mv>10?'south':'north'):(mx<1?'west':'east'),src=hz?(face==='south'?south:north):(face==='east'&&eastCells?eastCells:cells([0,6.6,12.9,roofBox[3]],.32)),ax=hz?0:1,delta=hz?du:dv,balc=face==='south',sb=balc?1.1:0;
     const poss=src.map(([s,e,r])=>{const t0=(s-la[ax])/delta*len,t1=(e-la[ax])/delta*len,m=(t0+t1)/2,w=Math.abs(t1-t0)*r;return[m-w/2,m+w/2];}).filter(([s,e])=>s>.1&&e<len-.1&&e-s>.3).sort((a,b)=>a[0]-b[0]);
     const towerCuts=face==='north'?stairCentres.map(u=>{const x=(u-la[0])/du*len;return[x-stairW/2,x+stairW/2];}):[];
     b.local(a[0],0,a[1],Math.atan2(-dz,dx),()=>CK.group(b,tag+'-','facade-'+face,()=>{
      for(let fl=0;fl<6;fl++){const base=fl*3.2,col=fl===5?C.frame:C.wall,panel=(s,e,lo,hi)=>{let ranges=[[s,e]];for(const[cs,ce]of towerCuts)ranges=ranges.flatMap(([s,e])=>[[s,Math.min(e,cs)],[Math.max(s,ce),e]]).filter(([s,e])=>e>s);for(const[s,e]of ranges)if(e>s&&hi>lo)b.box((s+e)/2,(lo+hi)/2,-sb-.035,e-s,hi-lo,.07,col,24);};
       let ops=poss.filter(([s,e])=>!towerCuts.some(([cs,ce])=>e>cs&&s<ce)).map(([s,e])=>({s,e,bottom:base+.85,top:base+2.65})),dInts=[];
       if(fl===0)for(const door of entrances.filter(q=>q.face===face)){const x=(door.axis===0?(door.u-la[0])/du:(door.v-la[1])/dv)*len,s=Math.max(0,x-door.width/2),e=Math.min(len,x+door.width/2);if(e>s+.15){ops=ops.filter(q=>q.e<s-.1||q.s>e+.1);ops.push({s,e,bottom:door.sill,top:3.03,door:true,main:mainSouthDoor&&door.name==='main-south'});const gap=door.hallWidth||door.width;dInts.push(mainSouthDoor?[s,e]:[Math.max(0,x-gap/2),Math.min(len,x+gap/2)]);}}
       ops.sort((a,b)=>a.s-b.s);let cur=0;
       for(const q of ops){panel(cur,q.s,base,base+3.2);panel(q.s,q.e,base,q.bottom);panel(q.s,q.e,q.top,base+3.2);const x=(q.s+q.e)/2,w=q.e-q.s,h=q.top-q.bottom,y=(q.top+q.bottom)/2;
        if(q.main){CK.group(b,tag+'-','south-door',()=>{const dw=3.10,z=-sb-.20,mt='#4b463b',br='#64675f',tr=q.top-.40,lf=1.04;for(const s of[-1,1])b.box(x+s*(w+dw)/4,y,-sb-.035,(w-dw)/2,h,.07,br,24);for(const xx of[x-dw/2,x+dw/2])b.box(xx,y,z,.075,h,.40,mt,24);for(const yy of[q.bottom,q.top])b.box(x,yy,z,dw,.075,.40,mt,24);for(const xx of[x-lf,x,x+lf])b.box(xx,(q.bottom+tr)/2,z+.015,.065,tr-q.bottom,.09,mt,24);b.box(x,tr,z+.015,dw,.065,.09,mt,24);for(const[a2,c2]of[[x-dw/2,x-lf],[x-lf,x],[x,x+lf],[x+lf,x+dw/2]]){b.box((a2+c2)/2,(q.bottom+tr)/2,z-.06,c2-a2-.075,tr-q.bottom-.075,.045,C.door,5);b.box((a2+c2)/2,q.bottom+.19,z+.025,c2-a2-.075,.30,.07,mt,24);}b.box(x,(tr+q.top)/2,z-.06,dw-.075,q.top-tr-.075,.045,C.door,5);for(const xx of[x-.12,x+.12])b.box(xx,q.bottom+.94,z+.10,.03,.34,.04,'#afa99b',24);});cur=q.e;continue;}
        for(const xx of[q.s,q.e])b.box(xx,y,-sb-.2,.055,h,.40,C.frame,24);for(const yy of[q.bottom,q.top])b.box(x,yy,-sb-.2,w,.055,.40,C.frame,24);b.box(x,y,-sb-.43,w-.1,h-.1,.055,q.door?C.door:C.glass,5);for(const xx of[x-w*.24,x+w*.24])b.box(xx,y,-sb-.385,.05,h,.065,C.frame,24);b.box(x,q.top-.45,-sb-.385,w,.055,.065,C.frame,24);cur=q.e;
       }panel(cur,len,base,base+3.2);
       if(balc){let bands=[mainSouthDoor?[.04,len-.04]:[0,len]];for(const cut of dInts)bands=bands.flatMap(([s,e])=>[[s,Math.min(e,cut[0])],[Math.max(s,cut[1]),e]]).filter(([s,e])=>e>s);for(const[s,e]of bands){b.box((s+e)/2,base+.12,-.55,e-s,.22,1.1,C.frame,24);b.box((s+e)/2,base+.70,-.075,e-s,.94,.15,C.frame,24);b.box((s+e)/2,base+1.20,-.05,e-s,.06,.20,'#c3ccc0',24);for(const[,pe]of poss){const end=pe+.50;if(end>s&&end<e)b.box(end,base+1.72,-.55,.13,2.98,1.1,C.frame,24);}}}else b.box(len/2,base+3.1,.03,len,.16,.18,C.frame,24);
      }b.box(len/2,19.30,.12,len,.24,.52,C.frame,24);
     }));
    }
    b.local(O[0],0,O[1],R,()=>{
     for(const u of stairCentres)CK.group(b,tag+'-','north-stair-'+u,()=>{for(const x of[u-stairW/2,u+stairW/2])b.box(x,9.6,-.57,.10,19.2,1.15,C.wall,24);b.box(u,19.25,-.57,stairW,.18,1.25,C.frame,24);for(let fl=0;fl<6;fl++){const base=fl*3.2,lo=fl===0?.3:base+1.2,hi=fl===0?3.03:base+2.35,w=fl===0?1.9:1.1,c=fl===5?C.frame:C.wall;for(const s of[-1,1])b.box(u+s*(stairW+w)/4,base+1.6,-1.15,(stairW-w)/2,3.2,.09,c,24);b.box(u,(base+lo)/2,-1.15,w,lo-base,.09,c,24);b.box(u,(hi+base+3.2)/2,-1.15,w,base+3.2-hi,.09,c,24);b.box(u,(lo+hi)/2,-.95,w-.1,hi-lo-.1,.05,C.glass,5);for(const x of[u-w/2,u+w/2])b.box(x,(lo+hi)/2,-1.08,.055,hi-lo,.22,C.frame,24);}});
     for(const q of entrances)CK.group(b,tag+'-','entrance-'+q.name,()=>{const w=q.width,s=q.outward;
      if(q.name==='main-south'&&mainSouthDoor){b.box(q.u,.375,q.v+.35,w+.5,.75,2.9,C.stone,24);for(let k=0;k<5;k++){const h=.15*(k+1);b.box(q.u,h/2,q.v+4.0-k*.5,w+.5,h,.51,C.stone,24);}for(const x of[q.u-w/2-.18,q.u+w/2+.18]){for(let k=0;k<6;k++)b.box(x,.15*k+.52,q.v+4.25-k*.5,.065,1.04,.065,'#606c60',24);b.beam([x,1.05,q.v+4.25],[x,1.80,q.v+1.75],.055,'#606c60',24);}b.box(q.u,3.57,q.v+1.9,w+1,.10,.12,C.frame,24);for(const x of[q.u-w/2-.5,q.u+w/2+.5])b.beam([x,3.57,q.v+1.9],[x,4.07,q.v-.75],.10,C.frame,24);const rf=new G.Geometry();rf.quad(vertex(q.u-w/2-.5,3.62,q.v+1.9),vertex(q.u+w/2+.5,3.62,q.v+1.9),vertex(q.u+w/2+.5,4.12,q.v-.75),vertex(q.u-w/2-.5,4.12,q.v-.75));add('037-main-south-single-slope-canopy',rf,C.roof,2,pid);for(let x=q.u-w/2-.4;x<q.u+w/2+.4;x+=.28)b.beam([x,3.65,q.v+1.9],[x,4.15,q.v-.75],.025,C.tile,2);}
      else if(q.name==='main-south'){const lw=q.hallWidth,bk=q.v-1.60,fr=q.v+2.70,sw=lw*.75;b.box(q.u,q.sill/2,(bk+fr)/2,lw,q.sill,fr-bk,C.stone,24);for(let k=0;k<3;k++){const h=.15*(3-k);b.box(q.u-(lw-sw)/2,h/2,fr+.45*(k+.5),sw,h,.45,C.stone,24);}}
      else if(q.axis===1){b.box(q.u+s*.35,.15,q.v,.7,.3,w+.2,C.stone,24);b.box(q.u+s*.9,.075,q.v,.4,.15,w+.2,C.stone,24);}
      else{b.box(q.u,.15,q.v+s*.35,w+.2,.3,.7,C.stone,24);b.box(q.u,.075,q.v+s*.9,w+.2,.15,.4,C.stone,24);}
     });
    });
    return retSpec;
   }
   A.render=function(b,f,add){return f.properties.id===id?render(b,f,add):prev(b,f,add);};Y['Building'+tag]={id,render,world,local,pieces,heights:H,entrances};
  }
  makeDorm37_38({tag:'037',id:'way/240832245',O:[-93.21,508.005],R:Math.atan2(2.454,65.496),roofBox:[-.02,-.02,65.55,19.49],mapMax:65.542,stairCentres:[15.65,46.40],mainSouthDoor:true,
   entrances:[{name:'main-south',u:31.25,v:19.467,face:'south',axis:0,outward:1,width:6.8,sill:.75},{name:'north-west-stair',u:15.65,v:-1.15,face:'north-stair',axis:0,outward:-1,width:1.9,sill:.3},{name:'north-east-stair',u:46.40,v:-1.15,face:'north-stair',axis:0,outward:-1,width:1.9,sill:.3},{name:'west-end',u:0,v:9.75,face:'west',axis:1,outward:-1,width:1.9,sill:.3},{name:'east-end',u:65.542,v:9.75,face:'east',axis:1,outward:1,width:1.9,sill:.3}],
   retSpec:{strategy:'building037-v46',floors:6,basementFloors:2,sourceOutline:true,southBalconies:true,northStairProjections:2,entranceCount:5,groundHallOnly:true,heightMeasured:false}});
  makeDorm37_38({tag:'038',id:'way/240832246',O:[-91.023,566.698],R:Math.atan2(2.721,65.752),roofBox:[-.02,-.02,65.812,19.582],mapMax:65.810,stairCentres:[15.72,46.59],eastCells:[[7.8,11.7,.32]],
   entrances:[{name:'main-south',u:31.40,v:19.577,face:'south',axis:0,outward:1,width:3.65,hallWidth:6.8,sill:.6},{name:'north-west-stair',u:15.72,v:-1.15,face:'north-stair',axis:0,outward:-1,width:1.9,sill:.3},{name:'north-east-stair',u:46.59,v:-1.15,face:'north-stair',axis:0,outward:-1,width:1.9,sill:.3},{name:'west-end',u:0,v:9.75,face:'west',axis:1,outward:-1,width:1.9,sill:.3},{name:'east-end',u:65.810,v:9.75,face:'east',axis:1,outward:1,width:1.9,sill:.3}],
   retSpec:{strategy:'building038-v46',floors:6,basementFloors:2,sourceOutline:true,southBalconies:true,northStairProjections:2,entranceCount:5,groundHallOnly:true,heightMeasured:false,southCanopyVerified:false,southCanopyPlaced:false,eastFacadeVerified:false,photoEndDirectionVerified:false}});
 }

 // --- 039 ---
 {const prev=A.render,ID='way/240832247',O=[-14.075,504.829],R=Math.atan2(1.043,31.429),world=BK.world(O,R),local=BK.local(O,R),pieces=(f,box)=>BK.pieces(f,box,local);
  const C={wall:'#a0a69d',frame:'#d9ddd1',glass:'#687e82',roof:'#737e78',tile:'#939e95',stone:'#b3baac'},H={wall:19.2,eave:19.4,ridge:22.5};
  const entrances=[{name:'main-east',u:32.55,v:37.64,w:5.5},{name:'court-west',u:14.08,v:39.0,w:2.5},{name:'north-east',u:31.45,v:9.64,w:1.9},{name:'south-east',u:31.44,v:67.8,w:1.9},{name:'north-west',u:0,v:9.64,w:1.9},{name:'south-west',u:.08,v:67.8,w:1.9},{name:'north-court-stair',u:1.4,v:19.264,w:1.9},{name:'south-court-stair',u:1.4,v:58.593,w:1.9}];
  function entranceApproach(front,road){
   if(!road||road.geometry.type!=='LineString'||!(road.properties.width>0))return null;
   const ribbon=G.ribbon(road.geometry.coordinates,road.properties.width,.12).v;let best=null;
   for(let i=0;i<ribbon.length;i+=48)for(const[j,k]of[[0,8],[40,16]]){const a=[ribbon[i+j],ribbon[i+j+2]],c=[ribbon[i+k],ribbon[i+k+2]],dx=c[0]-a[0],dz=c[1]-a[1],len2=dx*dx+dz*dz;if(len2<1e-8)continue;const ts=front.map(p=>((p[0]-a[0])*dx+(p[1]-a[1])*dz)/len2);if(ts.some(t=>t<0||t>1))continue;const edge=ts.map(t=>[a[0]+t*dx,a[1]+t*dz]),dist=front.map((p,n)=>Math.hypot(p[0]-edge[n][0],p[1]-edge[n][1]));if(dist.some(d=>!Number.isFinite(d)||d<.01||d>4))continue;const score=dist[0]+dist[1];if(!best||score<best.score)best={front,edge,score};}
   return best;
  }
  function render(b,f,add){const id=f.properties.pickId;b.id=id;add('039-source-roof-deck',F.surface(f.geometry,H.wall),C.roof,24,id);
   mkHipRoofs(b,f,id,world,pieces,'039',C,H.eave,[{name:'north-wing',box:[0,-.01,32.56,19.264],axis:0,rise:3.1},{name:'south-wing',box:[0,58.593,32.56,76.69],axis:0,rise:3.1},{name:'east-long',box:[14.075,19.264,32.56,58.593],axis:1,rise:3.1}],add);
   const mapX=x=>x<525?(x-238)/(525-238)*19.264:x<1360?19.264+(x-525)/(1360-525)*(58.593-19.264):58.593+(x-1360)/(1650-1360)*(76.678-58.593);
   const mapY=y=>y<768?31.446-(y-475)/(768-475)*(31.446-14.08):14.08-(y-768)/(1052-768)*14.08;
   const mainCuts=[525,590,655,720,785,850,912,975,1040,1105,1170,1235,1300,1360].map(mapX),wingCuts=[475,540,603,668,730,795,860,925,990,1052].map(mapY).sort((a,b)=>a-b);
   const orig=F.polygons(f.geometry)[0][0],raw=orig.slice(0,-1).filter((p,i,ps)=>{const a=ps[(i+ps.length-1)%ps.length],c=ps[(i+1)%ps.length],dx=c[0]-a[0],dz=c[1]-a[1];return Math.abs((p[0]-a[0])*dz-(p[1]-a[1])*dx)/Math.hypot(dx,dz)>.025;});
   raw.push(raw[0]);const pos=F.area(raw)>0,edges=[];
   for(let i=1;i<raw.length;i++){let a=raw[i-1],c=raw[i];if(pos)[a,c]=[c,a];const la=local(a),lc=local(c),dx=c[0]-a[0],dz=c[1]-a[1];edges.push({a,c,la,lc,len:Math.hypot(dx,dz),rotation:Math.atan2(-dz,dx),doors:[]});}
   for(const d of entrances){let best=null;for(const e of edges){const du=e.lc[0]-e.la[0],dv=e.lc[1]-e.la[1],t=Math.max(0,Math.min(1,((d.u-e.la[0])*du+(d.v-e.la[1])*dv)/(du*du+dv*dv))),dist=Math.hypot(e.la[0]+t*du-d.u,e.la[1]+t*dv-d.v);if(!best||dist<best.dist)best={e,t,dist};}best.e.doors.push({...d,x:best.t*best.e.len});}
   for(const e of edges){const{a,la,lc,len}=e,du=lc[0]-la[0],dv=lc[1]-la[1],hz=Math.abs(du)>Math.abs(dv),ax=hz?0:1,delta=lc[ax]-la[ax],mid=(la[ax]+lc[ax])/2;
    const cuts=hz?wingCuts:mid>19.264&&mid<58.593?mainCuts:[0,9.632,19.264,58.593,67.8,76.678],poss=[];
    for(let k=1;k<cuts.length;k++){const c=(cuts[k]+cuts[k-1])/2,w=Math.abs(cuts[k]-cuts[k-1])*.62,x=(c-la[ax])/delta*len;if(x-w/2>.15&&x+w/2<len-.15)poss.push([x-w/2,x+w/2]);}
    b.local(a[0],0,a[1],e.rotation,()=>CK.group(b,'039-','facade-'+edges.indexOf(e),()=>{const panel=(s,t,lo,hi)=>{if(t>s&&hi>lo)b.box((s+t)/2,(lo+hi)/2,-.08,t-s,hi-lo,.16,C.wall,24);};
     for(let fl=0;fl<6;fl++){const base=fl*3.2;let holes=poss.map(([s,t])=>({s,t,lo:base+.9,hi:base+2.6}));if(fl===0)for(const d of e.doors){const s=d.x-d.w/2,t=d.x+d.w/2;holes=holes.filter(h=>h.t<s||h.s>t);holes.push({s,t,lo:.3,hi:3.02,door:true});}holes.sort((a,b)=>a.s-b.s);let prv=0;for(const h of holes){panel(prv,h.s,base,base+3.2);panel(h.s,h.t,base,h.lo);panel(h.s,h.t,h.hi,base+3.2);const x=(h.s+h.t)/2,w=h.t-h.s,y=(h.lo+h.hi)/2,hh=h.hi-h.lo;for(const xx of[h.s,h.t])b.box(xx,y,-.10,.07,hh,.30,C.frame,24);for(const yy of[h.lo,h.hi])b.box(x,yy,-.10,w,.07,.30,C.frame,24);b.box(x,y,-.28,w-.1,hh-.1,.05,C.glass,5);b.box(x,y,-.23,.06,hh,.08,C.frame,24);prv=h.t;}panel(prv,len,base,base+3.2);b.box(len/2,base+3.13,.03,len,.14,.20,C.frame,24);}
     for(const d of e.doors)CK.group(b,'039-','entrance-'+d.name,()=>{
      if(d.name==='main-east'){const sc=(31.446-14.08)/(768-475),ld=53*sc,out=82*sc;b.box(d.x,.15,(ld-.08)/2,d.w+.24,.3,ld+.08,C.stone,24);b.box(d.x,.075,(ld+out)/2,d.w+.24,.15,out-ld,C.stone,24);const fr=[d.x-(d.w+.24)/2,d.x+(d.w+.24)/2].map(x=>{const p=b.world([x,0,out]);return[p[0],p[2]];}),ap=entranceApproach(fr,Y.CAMPUS?.features.find(q=>q.properties.id==='way/240825488'));if(ap){const g=new G.Geometry();g.quad(...[fr[0],ap.edge[0],ap.edge[1],fr[1]].map(p=>[p[0],.12,p[1]]));add('039-entrance-main-east-fitted-apron',g,C.stone,7,id);}}
      else{b.box(d.x,.15,.40,d.w+.24,.3,.96,C.stone,24);b.box(d.x,.075,1.02,d.w+.24,.15,.3,C.stone,24);}
      b.box(d.x,.15,-.21,d.w-.07,.3,.26,C.stone,24);
     });
    }));
   }
   return{strategy:'building039-v46',floors:6,basementFloors:2,entranceCount:8,groundHallOnly:true,westOpenCourt:true,facadesVerified:false};
  }
  A.render=function(b,f,add){return f.properties.id===ID?render(b,f,add):prev(b,f,add);};Y.Building039={id:ID,render,world,local,entrances,entranceApproach,heights:H};
 }

 // --- 051 ---
 {const prev=A.render,ID='way/272362583',O=[12.401,253.048],R=Math.atan2(2.277,62.737),world=BK.world(O,R),local=BK.local(O,R);
  const C={brick:'#92958a',frame:'#813e3c',oldFrame:'#65645b',glass:'#586b68',stone:'#b8b9aa',roof:'#777d73',tile:'#7f857b',wood:'#626559'};
  const parts=[{name:'east-main',x0:0,x1:62.778,z0:0,z1:22.178,eave:11.75,rise:5.1,floors:3},{name:'west-annex',x0:-38.165,x1:-14.475,z0:-.073,z1:15.959,eave:7.75,rise:3.65,floors:2}];
  function point(s,side,q,t){const cx=(s.x0+s.x1)/2,cz=(s.z0+s.z1)/2,hx=(s.x1-s.x0)/2,hz=(s.z1-s.z0)/2,hip=hz*.88;let x,z;if(side===0||side===2){x=cx+q*(hx-hip*t);z=cz+(side===0?-1:1)*hz*(1-t);}else{x=cx+(side===1?1:-1)*(hx-hip*t);z=cz+q*hz*(1-t);}return[x,s.eave+s.rise*Math.pow(t,1.33)+.23*Math.pow(Math.abs(q),6)*Math.pow(1-t,5),z];}
  function render(b,f,add){const id=f.properties.pickId;b.id=id;const vertex=p=>{const w=world(p[0],p[2]);return[w[0],p[1],w[1]];};
   for(const s of parts){const roof=new G.Geometry(),tiles=new G.Geometry();for(let side=0;side<4;side++){for(let i=0;i<56;i++)for(let j=0;j<20;j++){const q0=-1+i/28,q1=q0+1/28,t0=j/20,t1=(j+1)/20;roof.quad(...[point(s,side,q0,t0),point(s,side,q1,t0),point(s,side,q1,t1),point(s,side,q0,t1)].map(vertex));}const across=side%2?(s.z1-s.z0)/2:(s.x1-s.x0)/2,inner=side%2?0:across-(s.z1-s.z0)*.44;for(let u=-across+.12;u<across-.1;u+=.34){const end=Math.min(.9999,(across-Math.abs(u)-.07)/(across-inner));if(end<=0)continue;for(let j=0;j<20;j++){const t0=end*j/20,t1=end*(j+1)/20,at=(off,t)=>{const q=(u+off)/(across+(inner-across)*t),p=point(s,side,q,t);p[1]+=.027+.035*Math.sqrt(Math.max(0,1-off*off/.0049));return vertex(p);};for(let k=0;k<4;k++){const a=-.07+k*.035,c=a+.035;tiles.quad(at(a,t0),at(c,t0),at(c,t1),at(a,t1));}}}}tiles.detailWidth=.05;add('051-'+s.name+'-roof',roof,C.roof,25,id);add('051-'+s.name+'-tiles',tiles,C.tile,25,id);}
   b.local(O[0],0,O[1],R,()=>{
    for(const s of parts){const cx=(s.x0+s.x1)/2,cz=(s.z0+s.z1)/2,x0=s.x0+.55,x1=s.x1-.55,z0=s.z0+.55,z1=s.z1-.55,top=s.eave-.18,base=.64,fh=(top-base)/s.floors;
     CK.group(b,'051-',s.name+'-plinth',()=>{b.box(cx,.30,cz,x1-x0+.24,.60,z1-z0+.24,C.stone,24);b.box(cx,top-.02,cz,x1-x0,.12,z1-z0,C.wood,24);});
     for(let side=0;side<4;side++){const width=side%2?z1-z0:x1-x0,ox=side===1?x1:side===3?x0:cx,oz=side===0?z0:side===2?z1:cz,rot=[Math.PI,Math.PI/2,0,-Math.PI/2][side],main=s.name==='east-main',count=side%2?(main?5:3):(main?17:6);
      b.local(ox,0,oz,rot,()=>CK.group(b,'051-',s.name+'-face-'+side,()=>{
       const lf=(main&&side===3)||(!main&&side===1),lc=lf?(main?8.642-cz:cz-8.642):0,lh=4.33,panel=(a,c,lo,hi)=>{if(c>a&&hi>lo)b.box((a+c)/2,(lo+hi)/2,-.035,c-a,hi-lo,.10,C.brick,30);};
       for(let fl=0;fl<s.floors;fl++){const lo=base+fl*fh,hi=lo+fh,poss=!main&&side===3?[-3.6,0,3.6]:Array.from({length:count},(_,i)=>(i-(count-1)/2)*(width-3)/(count-1)),holes=poss.map(x=>({x,w:main?1.7:1.95,lo:lo+.70,hi:!main&&side===3&&fl===0?3.39:hi-.50})).filter(q=>!(lf&&fl===0&&q.x+q.w/2>lc-lh&&q.x-q.w/2<lc+lh));
        const door=fl===0&&((main&&side===0)||(!main&&side===3));if(door){const q=holes[Math.floor(holes.length/2)];q.x=0;q.w=main?2.9:2.05;q.lo=base;q.hi=base+2.75;q.door=true;}
        let cur=-width/2;for(const q of holes){const a=q.x-q.w/2,c=q.x+q.w/2;panel(cur,a,lo,hi);panel(a,c,lo,q.lo);panel(a,c,q.hi,hi);if(!(lf&&fl===0&&c>lc-lh&&a<lc+lh)){const col=main?C.oldFrame:C.frame,h=q.hi-q.lo,y=(q.hi+q.lo)/2;for(const x of[a,c])b.box(x,y,-.03,.09,h,.21,col,24);for(const v of[q.lo,q.hi])b.box(q.x,v,-.03,q.w,.09,.21,col,24);b.box(q.x,y,-.16,q.w-.11,h-.10,.045,C.glass,5);if(q.door&&!main)CK.group(b,'051-','clear-door-transom',()=>{const hd=q.hi-.67;b.box(q.x,(q.lo+hd)/2,-.11,.055,hd-q.lo,.065,col,24);});else b.box(q.x,y,-.11,.055,h-.08,.065,col,24);b.box(q.x,q.hi-.67,-.11,q.w-.08,.065,.07,col,24);if(!q.door)b.box(q.x,q.lo-.06,.045,q.w+.18,.11,.35,C.stone,24);}cur=c;}panel(cur,width/2,lo,hi);
       }b.box(0,top+.11,.08,width+.14,.28,.44,C.stone,24);b.box(0,top+.30,.15,width+.38,.12,.60,C.wood,24);
       if((main&&side===0)||(!main&&side===3))CK.group(b,'051-','entry-provisional',()=>{const w=main?5.2:3.3,d=main?1.25:.83;CK.group(b,'051-','threshold-return',()=>b.box(0,.32,-.01,w-.10,.64,.38,C.stone,24));b.box(0,3.56,d/2-.05,w,.22,d,C.stone,24);if(main)for(const x of[-2.12,2.12])b.box(x,1.98,.30,.48,3.12,.62,C.stone,24);for(let k=0;k<4;k++){const h=.16*(4-k);b.box(0,h/2,.35+k*.33,w-.10,h,.34,C.stone,24);}if(!main)for(const x of[-1.34,1.34]){b.box(x,3.27,.17,.08,.16,.27,C.oldFrame,24);b.sphere(x,3.37,.28,.11,.11,.11,'#e4e1c6',24);}});
      }));
     }
     CK.group(b,'051-',s.name+'-ridge',()=>{const hx=(s.x1-s.x0)/2,hip=(s.z1-s.z0)*.44;b.box(cx,s.eave+s.rise+.10,cz,(hx-hip)*2,.21,.31,C.tile,25);for(let side=0;side<4;side++)for(let j=0;j<20;j++){const a=point(s,side,1,j/20),c=point(s,side,1,(j+1)/20);a[1]+=.10;c[1]+=.10;b.beam(a,c,.10,C.tile,25);}});
    }
    CK.group(b,'051-','low-connector-provisional',()=>{const x0=-15.1,x1=.78,z0=4.322,z1=12.962,cx=(x0+x1)/2,cz=(z0+z1)/2,piers=[-14.82,-9.85,-4.87,.48];
     b.box(cx,.115,cz,x1-x0,.93,z1-z0,C.stone,24);b.box(cx,3.44,cz,x1-x0,.26,z1-z0,C.stone,24);b.box(cx,3.59,cz,x1-x0-.15,.06,z1-z0-.15,'#83857a',24);b.box((-14.9+.6)/2,(0.58+3.32)/2,cz,15.5,3.32-.58,(z1-.48)-(z0+.48),'#3a413e',24);
     for(const[z,dir]of[[z0+.18,-1],[z1-.18,1]]){b.box(cx,3.64,z-.06*dir,x1-x0,.24,.24,C.stone,24);b.box(cx,3.42,z,x1-x0,.20,.38,C.stone,24);b.box(cx,3.13,z,x1-x0,.38,.36,C.brick,30);for(const x of piers)b.box(x,2.01,z,.42,2.86,.42,C.brick,30);
      for(const[a,c,md]of[[-14.82,-9.85,false],[-9.85,-4.87,true],[-4.87,.48,false]]){const bx=(a+c)/2,bw=c-a-.42;if(!md){b.box(bx,.91,z,bw,.66,.34,C.brick,30);b.box(bx,1.24,z+.02*dir,bw+.08,.10,.42,C.stone,24);const wy=2.09,wh=1.70,wz=z+.02*dir;b.box(bx,wy,z-.08*dir,bw-.08,wh-.08,.045,C.glass,5);for(const xx of[bx-bw/2+.04,bx-bw/6,bx+bw/6,bx+bw/2-.04])b.box(xx,wy,wz,.07,wh,.16,C.oldFrame,24);for(const yy of[1.28,2.42,2.90])b.box(bx,yy,wz,bw,.07,.16,C.oldFrame,24);}else{const dw=2.46,sw=(bw-dw)/2;for(const sx of[-1,1])b.box(bx+sx*(dw/2+sw/2),1.76,z,sw,2.36,.34,C.brick,30);b.box(bx,2.89,z+.02*dir,dw+.16,.12,.42,C.stone,24);const dy=1.71,dh=2.26,dz=z+.02*dir;b.box(bx,dy,z-.08*dir,dw-.08,dh-.08,.045,C.glass,5);for(const xx of[bx-dw/2+.04,bx,bx+dw/2-.04])b.box(xx,dy,dz,.08,dh,.16,C.oldFrame,24);for(const yy of[.62,2.34,2.80])b.box(bx,yy,dz,dw,.08,.16,C.oldFrame,24);for(let k=0;k<3;k++){const top=.58-k*.19;b.box(bx,(-0.25+top)/2,z+dir*(.18+(k+.5)*(.95/3)),2.90,top+.25,.95/3+.04,C.stone,24);}}}
     }
    });
   });
   return{strategy:'building051-v46',roofBlocks:2,lowConnector:true,mainFloorsFitted:3,annexFloorsFitted:2,heightsMeasured:false,entryLocationsVerified:false,sourceOutlinePreserved:true};
  }
  A.render=function(b,f,add){return f.properties.id===ID?render(b,f,add):prev(b,f,add);};Y.Building051={id:ID,render,world,local,parts,point};
 }

 // --- 052 ---
 {const prev=A.render,ID='way/372944573',O=[114.689,114.665],R=Math.atan2(3.497,66.282),W=66.38,D=19.64,I=1.65,M=W/2,Z=D/2,world=BK.world(O,R),local=BK.local(O,R);
  const H={base:.64,wall:11.20,eave:11.62,ridge:15.96,top:17.02},C={brick:'#93958b',stone:'#b8bbae',panel:'#adb3a5',red:'#91463e',glass:'#637b77',white:'#d7d7c7',roof:'#777e74',tile:'#80867c',green:'#3f7061',blue:'#567b7a',gold:'#c0ae79'};
  const g0=4.90,g1=W-g0,zg=3.90,zs=D-zg,roofY=z=>{const t=Math.max(0,1-Math.abs(z-Z)/Z);return H.eave+(H.ridge-H.eave)*Math.pow(t,1.40)+.22*Math.pow(1-t,8);};
  const slopes=[{name:'north',p:[[0,0],[W,0],[g1,zg],[g1,Z],[g0,Z],[g0,zg]],axis:1,y:p=>roofY(p[1])},{name:'south',p:[[g0,Z],[g1,Z],[g1,zs],[W,D],[0,D],[g0,zs]],axis:1,y:p=>roofY(p[1])},{name:'west-hip',p:[[0,0],[g0,zg],[g0,zs],[0,D]],axis:0,y:p=>roofY(p[0]/g0*zg)},{name:'east-hip',p:[[g1,zg],[W,0],[W,D],[g1,zs]],axis:0,y:p=>roofY((W-p[0])/g0*zg)}];
  const casementMullion=(lo,hi,door)=>{const top=door?hi-.04:hi-.65-.0275,bot=lo+.04;return{y:(top+bot)/2,h:top-bot};};
  const apronBorder=(w,h)=>{const g=new G.Geometry(),ring=(ww,hh,c)=>[[-ww/2+c,-hh/2],[ww/2-c,-hh/2],[ww/2,-hh/2+c],[ww/2,hh/2-c],[ww/2-c,hh/2],[-ww/2+c,hh/2],[-ww/2,hh/2-c],[-ww/2,-hh/2+c]],ou=ring(w,h,.075),inR=ring(w-.06,h-.06,.060);for(let i=0;i<8;i++){const j=(i+1)%8;g.quad([...ou[i],0],[...ou[j],0],[...inR[j],0],[...inR[i],0]);}return g;};
  function render(b,f,add){const id=f.properties.pickId;b.id=id;const vertex=p=>{const w=world(p[0],p[2]);return[w[0],p[1],w[1]];};
   function surface(name,poly,axis,y){const mesh=new G.Geometry(),tiles=new G.Geometry(),lo=Math.min(...poly.map(p=>p[axis])),hi=Math.max(...poly.map(p=>p[axis])),across=1-axis,a=Math.min(...poly.map(p=>p[across])),c=Math.max(...poly.map(p=>p[across]));
    const emit=(g,p,dy)=>{for(let k=1;k<p.length-1;k++)g.tri(...[p[0],p[k],p[k+1]].map(v=>vertex([v[0],y(v)+(typeof dy==='function'?dy(v):dy),v[1]])));};
    for(let j=0;j<32;j++){const low=lo+(hi-lo)*j/32,high=lo+(hi-lo)*(j+1)/32;emit(mesh,BK.clip(BK.clip(poly,axis,low,true),axis,high,false),0);for(let s=a+.12;s<c;s+=.34)for(let t=0;t<4;t++){const u=-.075+t*.0375,v=u+.0375;let p=poly;for(const[ax,k,g]of[[across,s+u,true],[across,s+v,false],[axis,low,true],[axis,high,false]])if(p.length)p=BK.clip(p,ax,k,g);emit(tiles,p,q=>.012+.024*Math.sqrt(Math.max(0,1-Math.pow((q[across]-s)/.075,2))));}}
    tiles.detailWidth=.025;add('052-roof-'+name,mesh,C.roof,25,id);add('052-tiles-'+name,tiles,C.tile,25,id);
   }
   slopes.forEach(s=>surface(s.name,s.p,s.axis,s.y));
   const gableBase=roofY(zg);for(const x of[g0,g1]){const m=new G.Geometry();for(let j=0;j<40;j++){const a=zg+(zs-zg)*j/40,c=zg+(zs-zg)*(j+1)/40;m.quad(...[[x,gableBase,a],[x,gableBase,c],[x,roofY(c),c],[x,roofY(a),a]].map(vertex));}add('052-white-gable-'+x,m,C.white,24,id);}
   const porch={x0:M-4.70,x1:M+4.70,z0:D-I-.20,z1:D+1.60,eave:4.05,ridge:4.92},pcx=M,pcz=(porch.z0+porch.z1)/2,phz=(porch.z1-porch.z0)/2,px0=porch.x0+phz,px1=porch.x1-phz,py=z=>porch.eave+(porch.ridge-porch.eave)*Math.pow(Math.max(0,1-Math.abs(z-pcz)/phz),1.25);
   surface('entry-north',[[porch.x0,porch.z0],[porch.x1,porch.z0],[px1,pcz],[px0,pcz]],1,p=>py(p[1]));surface('entry-south',[[px0,pcz],[px1,pcz],[porch.x1,porch.z1],[porch.x0,porch.z1]],1,p=>py(p[1]));
   surface('entry-west',[[porch.x0,porch.z0],[px0,pcz],[porch.x0,porch.z1]],0,p=>py(porch.z0+p[0]-porch.x0));surface('entry-east',[[px1,pcz],[porch.x1,porch.z0],[porch.x1,porch.z1]],0,p=>py(porch.z0+porch.x1-p[0]));
   b.local(O[0],0,O[1],R,()=>{
    CK.group(b,'052-','plinth',()=>b.box(M,H.base/2,Z,W-2*I+.22,H.base,D-2*I+.22,C.stone,24));
    for(let side=0;side<4;side++){const long=side%2===0,width=long?W-2*I:D-2*I,ox=side===1?W-I:side===3?I:M,oz=side===0?I:side===2?D-I:Z,rot=[Math.PI,Math.PI/2,0,-Math.PI/2][side];
     b.local(ox,0,oz,rot,()=>CK.group(b,'052-','face-'+side,()=>{
      const panel=(a,c,lo,hi)=>{if(c>a&&hi>lo)b.box((a+c)/2,(lo+hi)/2,-.075,c-a,hi-lo,.16,C.brick,30);},singles=[-27.45,-22.45,22.45,27.45],pairs=[-18,-10.8,-3.6,3.6,10.8,18];
      for(let fl=0;fl<3;fl++){const lo=[H.base,4.42,7.72][fl],hi=[4.42,7.72,H.wall][fl],bot=[1.27,5.12,8.38][fl],top=[3.83,7.26,10.64][fl],poss=long?[...singles,...(fl===0?pairs:pairs.flatMap(x=>[x-.97,x+.97]))].sort((a,c)=>a-c):[-4.75,0,4.75];
       let holes=poss.map(x=>({x,w:long?1.63:2.28,lo:bot,hi:top,door:false}));if(fl===0&&[2,3].includes(side)){if(side===3)holes=holes.filter(q=>Math.abs(q.x)>1.5);holes.push({x:0,w:side===2?2.82:2.35,lo:H.base,hi:3.40,door:true});holes.sort((a,c)=>a.x-c.x);}
       let cur=-width/2;for(const q of holes){const a=q.x-q.w/2,c=q.x+q.w/2;panel(cur,a,lo,hi);panel(a,c,lo,q.lo);panel(a,c,q.hi,hi);const h=q.hi-q.lo,y=(q.lo+q.hi)/2;for(const x of[a,c])b.box(x,y,-.025,.085,h,.20,C.red,24);for(const yy of[q.lo,q.hi])b.box(q.x,yy,-.025,q.w,.085,.20,C.red,24);b.box(q.x,y,-.135,q.w-.10,h-.09,.035,C.glass,5);const mul=casementMullion(q.lo,q.hi,q.door);b.box(q.x,mul.y,-.055,.048,mul.h,.075,C.red,24);b.box(q.x,q.hi-.65,-.055,q.w-.09,.055,.075,C.red,24);if(!q.door)b.box(q.x,q.lo-.07,.025,q.w+.18,.13,.36,C.stone,24);cur=c;}panel(cur,width/2,lo,hi);
       if(fl>0)for(const x of(long?pairs.flatMap(x=>[x-.97,x+.97]):[-4.75,0,4.75])){const ww=long?1.84:2.47,yy=bot-.50;b.box(x,yy,.035,ww,.58,.18,C.stone,24);b.box(x,yy,.133,ww-.24,.36,.025,C.panel,24);CK.group(b,'052-','apron-border',()=>b.mesh('052-apron-border-'+ww,b.geo('052-apron-border-'+ww,()=>apronBorder(ww-.24,.36)),x,yy,.152,1,1,1,C.stone,24));}
      }
      b.box(0,4.36,.05,width+.09,.18,.31,C.stone,24);
      CK.group(b,'052-','painted-eave',()=>{b.box(0,11.12,.09,width+.20,.22,.45,C.red,24);b.box(0,11.34,.32,width+.50,.18,.67,C.green,24);b.box(0,11.51,.63,width+.90,.10,1.01,C.blue,24);for(let x=-width/2+.60;x<width/2-.30;x+=1.61){b.box(x,10.90,.35,.29,.17,.51,C.green,24);b.box(x,11.06,.46,.66,.12,.68,C.blue,24);for(const s of[-1,1])b.beam([x+s*.09,10.84,.51],[x+s*.31,11.13,.73],.045,C.green,24);b.box(x,10.99,.81,.32,.025,.035,C.gold,24);}for(let x=-width/2-.45,n=0;x<width/2+.45;x+=.32,n++){b.box(x,11.60,.93,.14,.13,1.28,C.red,24);b.box(x,11.60,1.59,.145,.135,.09,n%2?C.white:C.red,24);}});
     }));
    }
    CK.group(b,'052-','red-gable-boards',()=>{for(const[x,fc]of[[g0-.025,-1],[g1+.025,1]]){const bd=new G.Geometry();for(let j=0;j<40;j++){const a=zg+(zs-zg)*j/40,c=zg+(zs-zg)*(j+1)/40,ya=roofY(a),yc=roofY(c);for(const xx of[x-.09,x+.09])bd.quad([xx,ya-.66,a],[xx,yc-.66,c],[xx,yc-.035,c],[xx,ya-.035,a]);for(const dy of[-.66,-.035])bd.quad([x-.09,ya+dy,a],[x+.09,ya+dy,a],[x+.09,yc+dy,c],[x-.09,yc+dy,c]);}b.mesh('wide-board-'+x,bd,0,0,0,1,1,1,C.red,24);for(const s of[-1,1])for(const t of[.19,.43,.67,.88]){const z=Z+s*(Z-zg)*t,y=roofY(z)-.35;for(const dz of[-.085,0,.085])for(const dy of[-.055,.055])b.sphere(x+fc*.108,y+dy,z+dz,.018,.023,.023,C.gold,24,0,true);}const scr=[[0,14.87],[.22,14.73],[.28,14.44],[.55,14.35],[.68,14.15],[.61,13.97],[.35,13.95],[.26,14.09],[.38,14.18],[.46,14.11]];for(const s of[-1,1])for(let j=1;j<scr.length;j++)b.beam([x+fc*.05,scr[j-1][1],Z+s*scr[j-1][0]],[x+fc*.05,scr[j][1],Z+s*scr[j][0]],.095,C.red,24);}});
    CK.group(b,'052-','roof-ridges',()=>{b.box(M,H.ridge+.10,Z,g1-g0+.28,.22,.35,C.tile,25);for(const x of[g0,g1]){const fc=x===g0?-1:1;b.box(x,H.ridge+.33,Z,.36,.55,.42,C.tile,25);const curl=[[-.12,16.15],[.05,16.50],[.24,16.68],[.43,16.67],[.50,16.82],[.40,16.91],[.25,16.87],[.25,16.77]];for(let j=1;j<curl.length;j++)for(const dz of[-.11,.11])b.beam([x+fc*curl[j-1][0],curl[j-1][1],Z+dz],[x+fc*curl[j][0],curl[j][1],Z+dz],.08,C.tile,25);b.beam([x,H.ridge+.28,Z],[x-fc*.40,H.ridge+.48,Z],.12,C.tile,25);}for(const east of[false,true])for(const south of[false,true])for(let j=0;j<25;j++){const t=j/25,tt=(j+1)/25,x=east?W-g0*t:g0*t,xx=east?W-g0*tt:g0*tt,z=south?D-zg*t:zg*t,zz=south?D-zg*tt:zg*tt;b.beam([x,roofY(z)+.08,z],[xx,roofY(zz)+.08,zz],.10,C.tile,25);}});
    CK.group(b,'052-','central-tiled-entry-provisional',()=>{b.box(M,.32,pcz,8.64,.64,porch.z1-porch.z0,C.stone,24);for(const x of[M-3.82,M+3.82]){b.box(x,2.23,porch.z1-.56,.46,3.18,.50,C.stone,24);b.box(x,3.86,porch.z1-.56,.65,.17,.64,C.stone,24);}b.box(M,3.93,porch.z1-.56,8.38,.22,.54,C.stone,24);b.box(M,porch.ridge+.065,pcz,px1-px0,.13,.20,C.tile,25);for(let k=0;k<4;k++){const h=.16*(4-k);b.box(M,h/2,porch.z1+.05+k*.32,8.57,h,.33,C.stone,24);}});
    CK.group(b,'052-','west-low-red-canopy-provisional',()=>{b.box(I-.68,3.94,Z,1.61,.18,5.50,C.red,24);b.box(I-.68,4.055,Z,1.61,.045,5.50,C.stone,24);for(const z of[Z-2.20,Z+2.20])b.beam([I-.06,3.46,z],[I-1.20,3.85,z],.055,C.red,24);for(let k=0;k<4;k++){const h=.16*(4-k);b.box(I-.25-k*.30,h/2,Z,.31,h,5.04,C.stone,24);}});
   });
   return{strategy:'building052-v46',floors:3,floorsVerified:true,xieshan:true,roofGables:2,entranceTypes:2,entryDirectionsVerified:false,wholeWindowCountVerified:false,heightMeasured:false,sourceOutlinePreserved:true};
  }
  A.render=function(b,f,add){return f.properties.id===ID?render(b,f,add):prev(b,f,add);};Y.Building052={id:ID,render,world,local,W,D,I,H,roofY,slopes,g0,g1,zg,zs,casementMullion,apronBorder};
 }
})(YY);

