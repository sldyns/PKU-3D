/* Consolidated offline zone: Buildings 085..100 (formerly buildings-085-100.js) */
;
(function(Y){'use strict';
 const A=Y.Architecture30,F=Y.Footprints,G=Y.Geo,BK=Y.BuilderKit,CK=Y._CK;
 const BASE_C={brick:'#929993',stone:'#c8c9be',red:'#a04837',wood:'#814335',roof:'#69736b',tile:'#959e91',green:'#386b5b',blue:'#35586f',gold:'#b59f6c',glass:'#687d79',dark:'#30433e'};
 const HIST_C={...BASE_C,roof:'#656f68',tile:'#969f91',gold:'#c2ad79',glass:'#647977',dark:'#263c37'};
 const DORM_C={wall:'#bdc0b7',frame:'#dce0d5',glass:'#788b88',roof:'#999e93',stone:'#acb2a6'};

 function createCourtyardHelper(b,tag,C,H,opts={}){
  const group=(name,fn)=>CK.group(b,tag+'-',name,fn);
  const mesh=(name,g,col,mat=24)=>b.mesh(tag+'-'+name,g,0,0,0,1,1,1,col,mat);
  const slab=(name,p,y,t,edgeCol=false)=>{
   mesh(name,G.polygon(p,y),typeof edgeCol==='string'?edgeCol:C.stone,24);
   if(!edgeCol)return;
   const g=new G.Geometry();
   for(let i=0;i<p.length;i++){const a=p[i],q=p[(i+1)%p.length];g.quad([a[0],y-t,a[1]],[q[0],y-t,q[1]],[q[0],y,q[1]],[a[0],y,a[1]]);}
   mesh(name+'-edge',g,typeof edgeCol==='string'?edgeCol:C.stone,24);
  };
  function window2(q){
   const y=(q.lo+q.hi)/2,h=q.hi-q.lo;
   if(opts.muntinD!==undefined){
    b.box(q.x,y,-.11,q.w-.05,h-.05,.035,C.glass,5);
    for(const x of[q.x-q.w/2,q.x-q.w/6,q.x+q.w/6,q.x+q.w/2])b.box(x,y,.005,.065,h+.08,.21,C.red,6);
    for(const yy of[q.lo,q.hi,q.hi-.43])b.box(q.x,yy,.005,q.w+.08,.065,.21,C.red,6);
    for(let i=1;i<8;i++)b.box(q.x-q.w/2+i*q.w/8,q.hi-.23,.04,.027,.35,opts.muntinD,C.wood,6);
    b.box(q.x,q.lo-.065,.035,q.w+.18,.09,.31,C.stone,24);
   }else if(opts.lattice){
    const n=q.panes||4;b.box(q.x,y,-.085,q.w-.03,h-.03,.035,C.dark,5);
    for(let i=0;i<=n;i++)b.box(q.x-q.w/2+q.w*i/n,y,.02,.070,h+.08,.19,C.red,6);
    for(const yy of[q.lo,q.hi])b.box(q.x,yy,.02,q.w+.07,.07,.20,C.red,6);
    for(let j=0;j<n;j++){
     const cx=q.x-q.w/2+q.w*(j+.5)/n,ww=q.w/n-.13;
     for(let yy=q.lo+.20;yy<q.hi-.08;yy+=.37){
      b.box(cx,yy,.068,ww,.028,.045,C.wood,6);
      if(opts.clipLattice){
       const bottom=yy-.02,top=Math.min(yy+.18,q.hi-.035),clipped=top<yy+.18-1e-9;
       for(const s of[-1,1])b.box(cx+s*ww*.26,(clipped?(bottom+top)/2:yy+.08),.068,.028,clipped?top-bottom:.20,.045,C.wood,6);
      }else{b.box(cx-ww*.26,yy+.08,.068,.028,.20,.045,C.wood,6);b.box(cx+ww*.26,yy+.08,.068,.028,.20,.045,C.wood,6);}
     }
    }
    b.box(q.x,q.lo-.065,.02,q.w+.17,.08,.25,C.stone,24);
   }else{
    const n=q.panes||4;b.box(q.x,y,-.09,q.w-.04,h-.04,.04,C.glass,5);
    for(let i=0;i<=n;i++)b.box(q.x-q.w/2+q.w*i/n,y,.015,.065,h+.06,.20,C.red,6);
    for(const yy of[q.lo,q.hi,q.hi-.38])b.box(q.x,yy,.015,q.w+.07,.065,.20,C.red,6);
    b.box(q.x,q.lo-.065,.02,q.w+.17,.08,.25,C.stone,24);
   }
  }
  function face(name,a,c,holes,extra,eave=H.eave,wallCol=C.brick){
   const dx=c[0]-a[0],dz=c[1]-a[1],width=Math.hypot(dx,dz),r=-Math.atan2(dz,dx);
   b.local(a[0],0,a[1],r,()=>{
    group(name+'-wall',()=>CK.wallBands(H.base,eave,width,holes,(s,e,lo,hi)=>b.box((s+e)/2,(lo+hi)/2,-.16,e-s,hi-lo,.32,wallCol,30)));
    group(name+'-windows',()=>{for(const q of holes)if(!q.door&&!q.vent)window2(q);});
    if(opts.belt)group(name+'-belt',()=>opts.belt(width,holes));
    if(extra)extra(width);
   });
  }
  function faceAt(name,x,z,rot,width,holes,col=C.brick,eave=H.eave){
   b.local(x,0,z,rot,()=>{
    group(name+'-wall',()=>CK.wallBands(H.base,eave,width,holes,(s,e,lo,hi)=>b.box((s+e)/2,(lo+hi)/2,-.18,e-s,hi-lo,.36,col,30)));
    group(opts.winGroup?opts.winGroup(name):name+'-window',()=>{for(const q of holes)if(!q.door)window2(q);});
   });
  }
  const bays=(width,count,eave=H.eave)=>{const q=[];for(let i=0;i<count;i++)for(let fl=0;fl<2;fl++)q.push({x:width*(i+.5)/count,w:width/count*.86,lo:fl?4.57:1.03,hi:fl?eave-.66:3.70});return q;};
  const regular=(width,count,ratio=.72)=>{const list=[];for(let i=0;i<count;i++)for(let fl=0;fl<2;fl++){const base=H.base+fl*3.8;list.push({x:width*(i+.5)/count,w:Math.min(opts.maxWinW||3.55,width/count*ratio),lo:base+.64,hi:base+2.85});}return list;};
  function rail(width,y){
   for(const yy of[y+.12,y+1.05])b.box(width/2,yy,0,width,.075,.10,C.red,6);
   const n=Math.ceil(width/.93),w=width/n;
   for(let i=0;i<=n;i++)b.box(i*w,y+.57,0,.07,1.10,.10,C.red,6);
   for(let i=0;i<n;i++){const x=(i+.5)*w;for(const s of[-1,1]){b.box(x+s*w*.22,y+.59,0,.048,.59,.09,C.red,6);b.box(x+s*w*.11,y+(s>0?.82:.35),0,w*.46,.047,.09,C.red,6);}}
  }
  function paintedBeam(name,width,y){group(name,()=>{
   b.box(width/2,y,0,width,.24,.25,C.red,6);
   for(let x=.12;x<width;x+=2.4){b.box(x,y,.14,.22,.31,.035,C.green,6);for(const dx of[-.07,.07])b.box(x+dx,y,.166,.025,.28,.025,C.gold,9);}
  });}
  function paintBracket(x,y,z,w){
   b.box(x,y,z,w,.35,.16,C.green,6);b.box(x,y-.17,z+.015,w*.66,.21,.17,C.blue,6);
   for(const s of[-1,1]){b.box(x+s*w*.38,y,z+.09,.07,.28,.025,C.gold,9);b.box(x+s*w*.28,y-.20,z+.105,w*.30,.055,.025,C.gold,9);}
  }
  function roof(name,x0,x1,zmid,half,eave,rise,main=false){
   const span=x1-x0,rPow=opts.rPow||1.30,rTip=opts.rTip??.17,nx=opts.nx||24;
   const point=(x,t,s)=>[x,eave+rise*Math.pow(t,rPow)+rTip*Math.pow(Math.abs((x-(x0+x1)/2)/(span/2)),10)*(1-t),zmid+s*half*(1-t)];
   const surface=new G.Geometry(),tiles=new G.Geometry();
   function patch(g,a,c,t,u,s,dy=0){const p=[point(a,t,s),point(c,t,s),point(c,u,s),point(a,u,s)].map(q=>[q[0],q[1]+dy,q[2]]);if(s>0)g.quad(...p);else g.quad(p[1],p[0],p[3],p[2]);}
   for(const s of[-1,1]){
    for(let i=0;i<nx;i++)for(let j=0;j<14;j++)patch(surface,x0+span*i/nx,x0+span*(i+1)/nx,j/14,(j+1)/14,s);
    for(let x=x0+.035;x<x1-.07;x+=.235)for(let j=0;j<14;j++)for(let k=0;k<3;k++)patch(tiles,x+k*.025,Math.min(x+(k+1)*.025,x1),j/14,(j+1)/14,s,.018+Math.sin((k+.5)*Math.PI/3)*.035);
   }
   tiles.detailWidth=.025;
   const rName=opts.singleRoof?'roof-surface':'roof-'+name+'-surface',tName=opts.singleRoof?'roof-tiles':'roof-'+name+'-tiles';
   mesh(rName,surface,C.roof,2);mesh(tName,tiles,C.tile,2);
   if(opts.closure){
    for(const side of[-1,1]){
     const closure=new G.Geometry();
     for(let i=0;i<nx;i++){const a=point(x0+span*i/nx,0,side),c=point(x0+span*(i+1)/nx,0,side),q=[[a[0],eave,a[2]],[c[0],eave,c[2]],c,a];if(side<0)q.reverse();closure.quad(...q);}
     const kept=[];
     for(let i=0;i<closure.v.length;i+=24){const a=closure.v.slice(i,i+3).map(Math.fround),c=closure.v.slice(i+8,i+11).map(Math.fround),d=closure.v.slice(i+16,i+19).map(Math.fround),u=c.map((v,j)=>v-a[j]),v=d.map((n,j)=>n-a[j]),cr=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];if(cr.some(n=>n!==0))kept.push(...closure.v.slice(i,i+24));}
     closure.v=kept;mesh('roof-eave-closure-'+name+'-'+(side<0?'north':'south'),closure,main?C.stone:C.wood,main?24:6);
    }
   }
   const gables=new G.Geometry(),gOff=opts.gableInset??.40,gXs=opts.singleRoof?[opts.W0,opts.W1]:[x0+gOff,x1-gOff];
   for(const x of gXs)for(const s of[-1,1])for(let i=0;i<14;i++){const a=point(x,i/14,s),q=point(x,(i+1)/14,s),p=[[x,eave,a[2]],a,q,[x,eave,q[2]]];if((x>x0+span/2)===(s>0))p.reverse();gables.quad(...p);}
   mesh(opts.singleRoof?'gable-ends':'roof-'+name+'-gable',gables,opts.histRoof?((name==='main'&&opts.histMainBrick)?C.red:C.red):(main?C.brick:C.wood),opts.histRoof?6:(main?30:6));
   // Patch: 091 main gable uses C.red while non-main uses C.brick (wait: check 085/087/091 gable colors!)
   group(opts.singleRoof?'roof-trim':'roof-'+name+'-trim',()=>{
    const ht=opts.histRoof;
    b.box((x0+x1)/2,eave+rise+(ht?.09:.10),zmid,span+(ht?.18:.08),ht?.20:.22,.32,C.tile,2);
    for(const x of[x0,x1])for(const s of[-1,1])for(let i=0;i<14;i++){
     const a=point(x,i/14,s),q=point(x,(i+1)/14,s);
     b.beam([a[0],a[1]-.12,a[2]],[q[0],q[1]-.12,q[2]],ht?(main?.15:.12):(opts.singleRoof?.16:(main?.17:.10)),ht?C.red:C.stone,ht?6:24);
     b.beam(a,q,ht?.075:.08,C.tile,2);
    }
    for(const s of[-1,1]){
     if(opts.eaveRedBeam!==undefined){
      for(let i=0;i<nx;i++){const a=point(x0+span*i/nx,0,s),q=point(x0+span*(i+1)/nx,0,s);b.beam([a[0],a[1]-opts.eaveRedBeam,a[2]],[q[0],q[1]-opts.eaveRedBeam,q[2]],.16,C.red,6);}
     }else b.box((x0+x1)/2,eave-(ht?.12:.10),zmid+s*half,span,ht?.25:.20,ht?.24:.20,ht?C.red:(main?C.stone:C.wood),ht?6:(main?24:6));
     for(let x=x0+.12;x<x1;x+=.235){const p=point(x,0,s);b.box(x,p[1]-(ht?.10:.11),p[2],ht?.095:.11,.12,ht?.32:.30,ht?C.stone:C.tile,ht?24:2);if(opts.goldDrop)b.box(x,p[1]-.34,p[2]-.06*s,.085,.12,.15,C.gold,6);}
    }
    for(const x of[x0+(ht?.22:.23),x1-(ht?.22:.23)])b.beam([x,eave+rise,zmid],[x+(x<(x0+x1)/2?-.13:.13),eave+rise+(ht?.65:.46),zmid],ht?.12:.13,C.tile,2);
   });
  }
  return{group,mesh,slab,window2,face,faceAt,bays,regular,rail,paintedBeam,paintBracket,roof};
 }

 // --- Wait: 091 non-main gable is C.brick (30) vs 085/087 all C.red (6) -> handle cleanly via gableCol fn!
 function makeHistCourtyard(spec){
  const {id,pick,O,R,W,D,C,H,START,END,DEPTH,ENTRY,nameSlot,porchSpec,outerCounts,outerFace,returns}=spec;
  const world=BK.world(O,R),local=BK.local(O,R);
  function render(b,f){
   b.id=f.properties.pickId;const poly=f.geometry.coordinates[0].slice(0,-1).map(local);
   const ctx=createCourtyardHelper(b,String(pick),C,H,{muntinD:spec.muntinD,maxWinW:spec.maxWinW,winGroup:n=>n.replace('-room','')+'-window',rPow:1.32,rTip:.22,gableInset:.36,histRoof:true});
   const {group,mesh,slab,faceAt,regular,rail,paintBracket}=ctx;
   // Hist roof with exact per-building gable color
   function roof(name,x0,x1,zmid,half,eave,rise,main=false){
    const span=x1-x0,point=(x,t,s)=>[x,eave+rise*Math.pow(t,1.32)+.22*Math.pow(Math.abs((x-(x0+x1)/2)/(span/2)),10)*(1-t),zmid+s*half*(1-t)];
    const surface=new G.Geometry(),tiles=new G.Geometry(),patch=(g,a,c,t,u,s,dy=0)=>{const p=[point(a,t,s),point(c,t,s),point(c,u,s),point(a,u,s)].map(q=>[q[0],q[1]+dy,q[2]]);if(s>0)g.quad(...p);else g.quad(p[1],p[0],p[3],p[2]);};
    for(const s of[-1,1]){for(let i=0;i<24;i++)for(let j=0;j<14;j++)patch(surface,x0+span*i/24,x0+span*(i+1)/24,j/14,(j+1)/14,s);for(let x=x0+.035;x<x1-.07;x+=.235)for(let j=0;j<14;j++)for(let k=0;k<3;k++)patch(tiles,x+k*.025,Math.min(x+(k+1)*.025,x1),j/14,(j+1)/14,s,.018+Math.sin((k+.5)*Math.PI/3)*.035);}
    tiles.detailWidth=.025;mesh('roof-'+name+'-surface',surface,C.roof,2);mesh('roof-'+name+'-tiles',tiles,C.tile,2);
    const gables=new G.Geometry();for(const x of[x0+.36,x1-.36])for(const s of[-1,1])for(let i=0;i<14;i++){const a=point(x,i/14,s),q=point(x,(i+1)/14,s),p=[[x,eave,a[2]],a,q,[x,eave,q[2]]];if((x>x0+span/2)===(s>0))p.reverse();gables.quad(...p);}
    const gBrick=spec.gableBrickMainOnly?name!=='main':spec.gableBrickPorchOnly?name==='porch':false;
    mesh('roof-'+name+'-gable',gables,gBrick?C.brick:C.red,gBrick?30:6);
    group('roof-'+name+'-trim',()=>{
     b.box((x0+x1)/2,eave+rise+.09,zmid,span+.18,.20,.32,C.tile,2);
     for(const x of[x0,x1])for(const s of[-1,1])for(let i=0;i<14;i++){const a=point(x,i/14,s),q=point(x,(i+1)/14,s);b.beam([a[0],a[1]-.12,a[2]],[q[0],q[1]-.12,q[2]],main?.15:.12,C.red,6);b.beam(a,q,.075,C.tile,2);}
     for(const s of[-1,1]){b.box((x0+x1)/2,eave-.12,zmid+s*half,span,.25,.24,C.red,6);for(let x=x0+.12;x<x1;x+=.235){const p=point(x,0,s);b.box(x,p[1]-.10,p[2],.095,.12,.32,C.stone,24);}}
     for(const x of[x0+.22,x1-.22])b.beam([x,eave+rise,zmid],[x+(x<(x0+x1)/2?-.13:.13),eave+rise+.65,zmid],.12,C.tile,2);
    });
   }
   function names(){group('porch-names',()=>{
    const [px,py,paint,labels]=nameSlot(b);
    CK.setAtlas(b,px,py,512,256,paint,pick+' label slot occupied');
    const lbl=(x,y,z,w,h,u,v,du,dv)=>b.mesh('plane',b.geo('plane',G.plane),x,y,z,w,h,1,'#ffffff',8,.7,0,[u/4096,1-(v+dv)/4096,du/4096,dv/4096]);
    for(const l of labels)lbl(...l);
   });}
   function porch(){
    const ps=porchSpec,front=D+ps.frontOff,w=ps.w,half=ps.half;
    group('porch-base',()=>{b.box(ENTRY,H.base/2,D+ps.baseZ,w,H.base,ps.baseD,C.stone,10);for(let i=0;i<4;i++)b.box(ENTRY,(i+1)*.18/2,D+ps.stepZ-i*.32,ps.stepW,(i+1)*.18,.34,C.stone,10);});
    if(ps.fancyCheek){
     const cheek=new G.Geometry(),profile=[[3.37,.02],[4.67,.02],[4.67,.18],[3.71,.72],[3.37,.72]];
     for(let i=0;i<profile.length;i++){const a=profile[i],c=profile[(i+1)%profile.length];cheek.quad([-.225,a[1],a[0]],[.225,a[1],a[0]],[.225,c[1],c[0]],[-.225,c[1],c[0]]);}
     for(let i=1;i<profile.length-1;i++){const a=profile[0],c=profile[i],d=profile[i+1];cheek.tri([-.225,a[1],a[0]],[-.225,c[1],c[0]],[-.225,d[1],d[0]]);cheek.tri([.225,a[1],a[0]],[.225,d[1],d[0]],[.225,c[1],c[0]]);}
     for(const side of[-1,1])b.mesh(pick+'-stair-cheek',cheek,ENTRY+side*3.725,0,D,1,1,1,C.stone,10);
    }else if(!ps.noCheek)group('porch-stair-cheeks',()=>{for(const side of[-1,1]){
     const a=ENTRY+side*3.45,c=ENTRY+side*3.85,lo=Math.min(a,c),hi=Math.max(a,c),back=D+3.10,shoulder=D+3.51,toe=D+4.72,g=new G.Geometry(),fc=(...p)=>g.quad(...p.reverse());
     fc([lo,H.base,back],[hi,H.base,back],[hi,H.base,shoulder],[lo,H.base,shoulder]);fc([lo,H.base,shoulder],[hi,H.base,shoulder],[hi,.04,toe],[lo,.04,toe]);
     for(const p of[[[lo,0,back],[lo,H.base,back],[lo,H.base,shoulder],[lo,.04,toe],[lo,0,toe]],[[hi,H.base,back],[hi,0,back],[hi,0,toe],[hi,.04,toe],[hi,H.base,shoulder]]])for(let i=1;i<p.length-1;i++)g.tri(p[0],p[i+1],p[i]);
     fc([lo,0,back],[hi,0,back],[hi,H.base,back],[lo,H.base,back]);fc([lo,.04,toe],[hi,.04,toe],[hi,0,toe],[lo,0,toe]);g.quad([lo,0,back],[hi,0,back],[hi,0,toe],[lo,0,toe]);
     mesh('stair-cheek-'+(side<0?'left':'right'),g,C.stone,24);
    }});
    group('porch-column',()=>{for(const x of[ENTRY-half,ENTRY+half]){
     if(ps.colStoneBase){b.cyl(x,H.base,front,ps.colR,1.35,'#878972',12,1,6);b.cyl(x,H.base+1.35,front,ps.colR,ps.colH-1.35,C.red,12,1,6);}
     else b.cyl(x,H.base,front,ps.colR,ps.colH,C.red,12,1,6);
     b.cyl(x,H.base-.02,front,.32,ps.plinthH,C.stone,12,1,24);
    }});
    group('porch-door',()=>{
     if(ps.doorPaneled){
      for(const x of[ENTRY-2.3,ENTRY+2.3]){b.box(x,2.36,D,.99,3.30,.35,C.red,6);for(const y of[.96,1.37])b.box(x,y,D+.195,.75,.24,.045,C.wood,6);}
      b.box(ENTRY,4.02,D,5.6,.56,.38,C.red,6);
      for(const x of[ENTRY-1.80,ENTRY+1.80])b.local(x,H.base,D-.12,x<ENTRY?-.94:.94,()=>{
       for(const xx of[-.67,.67])b.box(xx,1.43,0,.09,2.86,.12,C.wood,6);for(const yy of[.05,.46,2.16,2.72])b.box(0,yy,0,1.38,.09,.12,C.wood,6);
       for(const yy of[.23,2.38])for(let i=-2;i<=2;i++){b.box(i*.25,yy,0,.045,.33,.11,C.wood,6);b.box(i*.25+.07,yy+.06,0,.14,.04,.11,C.wood,6);}
       b.box(0,1.34,0,1.22,1.64,.055,C.dark,24);
      });
      b.box(ENTRY,2.12,D-DEPTH-.03,3.46,2.79,.035,C.glass,5);
      for(const x of[ENTRY-1.75,ENTRY,ENTRY+1.75])b.box(x,2.13,D-DEPTH+.04,.08,2.85,.13,C.wood,6);
      for(const y of[H.base,3.18,3.55])b.box(ENTRY,y,D-DEPTH+.04,3.56,.08,.13,C.wood,6);
      for(const x of[ENTRY-.12,ENTRY+.12])b.box(x,2.0,D-DEPTH+.14,.03,.48,.04,C.stone,24);
      for(const x of[ENTRY-1.32,ENTRY-.44,ENTRY+.44,ENTRY+1.32]){
       const g=new G.Geometry();for(let i=0;i<6;i++){const a=i*Math.PI/3,c=(i+1)*Math.PI/3;g.tri([x,4.01,D+.25],[x+.115*Math.cos(a),4.01+.115*Math.sin(a),D+.25],[x+.115*Math.cos(c),4.01+.115*Math.sin(c),D+.25]);}
       mesh('porch-hexagonal-door-pin-'+Math.round((x-ENTRY)*100),g,C.blue,6);
       if(ps.hexBody){const body=new G.Geometry(),bk=D+.16,fr=D+.25,r=.115;for(let i=0;i<6;i++){const a=i*Math.PI/3,c=(i+1)*Math.PI/3,pa=[x+r*Math.cos(a),4.01+r*Math.sin(a)],pc=[x+r*Math.cos(c),4.01+r*Math.sin(c)];body.quad([...pa,bk],[...pc,bk],[...pc,fr],[...pa,fr]);body.tri([x,4.01,bk],[...pc,bk],[...pa,bk]);}mesh('porch-hexagonal-door-pin-body-'+Math.round((x-ENTRY)*100),body,C.wood,6);}
      }
     }else{
      b.box(ENTRY,2.30,D-.08,3.60,3.15,.045,C.dark,24);for(const x of[ENTRY-2.26,ENTRY+2.26])b.box(x,2.40,D,1.0,3.42,.30,C.red,6);b.box(ENTRY,4.07,D,5.50,.57,.37,C.red,6);
      for(const x of[ENTRY-1.79,ENTRY+1.79])b.box(x,2.25,D+.04,.12,3.15,.25,C.wood,6);for(const x of[ENTRY-1.6,ENTRY+1.6])b.local(x,H.base,D-.30,x<ENTRY?-.9:.9,()=>b.box(0,1.45,-.75,.14,2.90,1.50,C.red,6));
      for(const x of[ENTRY-1.35,ENTRY-.45,ENTRY+.45,ENTRY+1.35])b.sphere(x,4.06,D+.23,.085,.085,.035,C.blue,6,0,true);
     }
    });
    group('porch-painted-beams',()=>{
     b.box(ENTRY,ps.beamY,front,w-.2,ps.beamH,ps.beamD,C.red,6);
     for(const x of[ENTRY-half,ENTRY+half]){
      b.box(x,ps.beamY,D+ps.sideZ,ps.sideW,.66,ps.sideD,C.red,6);
      for(const [y,ww,dd]of ps.brackets){b.box(x,y,front,ww,.18,dd,C.green,6);b.box(x,y+.01,front+dd/2+ps.goldDz,ww-.10,ps.goldH,ps.goldD,C.gold,9);}
      b.box(x,ps.midY,front+ps.midZ,ps.midW,ps.midH,ps.midD,C.blue,6);
      if(ps.studs)for(let y=4.32;y<4.95;y+=.105)for(const xx of[x-.115,x+.115])b.sphere(xx,y,front+.526,.025,.025,.012,C.gold,9,0,true);
      if(ps.hasBracket)paintBracket(x+(x<ENTRY?.45:-.45),4.26,front+.20,.96);
     }
     for(let i=0;i<ps.nx;i++)for(let j=0;j<3;j++){
      const x=ENTRY+ps.gx0+i*ps.gxStep,z=D+ps.gz0+j*ps.gzStep;
      b.box(x,ps.gy,z,ps.gw,.045,ps.gd,C.green,6);b.box(x,ps.gy-.03,z,ps.bw,.045,ps.bd,C.blue,6);b.sphere(x,ps.gy-.06,z,ps.sr,ps.sy,ps.sz,ps.studCol,ps.studMat,0,true);
     }
    });
    roof('porch',ENTRY-w/2,ENTRY+w/2,D+ps.roofZ,2.25,ps.roofEave,ps.roofRise);
    if(ps.eaveEnds)group('porch-eave-painted-ends',()=>{for(let x=ENTRY-w/2+.12;x<ENTRY+w/2;x+=.235){b.box(x,5.13,D+3.92,.095,.12,.035,C.blue,6);b.box(x,5.13,D+3.945,.069,.085,.015,C.gold,9);b.box(x,5.13,D+3.958,.045,.058,.015,C.blue,6);}});
    names();
   }
   b.local(O[0],0,O[1],R,()=>{
    slab('base',poly,H.base,H.base-.02,C.brick);slab('upper-floor',poly,H.floor,.23,!spec.baseEdgeOnly&&C.stone);
    if(spec.eavesPoly)slab(spec.eavesName||'gallery-eaves',spec.eavesPoly,H.eave-.25,.17,!spec.baseEdgeOnly&&C.stone);
   else slab(spec.eavesName||'eaves',poly,H.eave-.25,.17,!spec.baseEdgeOnly&&C.stone);
    const width=END-START,step=width/5,west=regular(width,5);west.push({x:ENTRY-START,w:3.8,lo:H.base,hi:3.85,door:true});
    const holes=west.filter(q=>q.door||!(q.lo<4&&Math.abs(q.x-(ENTRY-START))<step*.4));
    faceAt(spec.roomName,START,D-DEPTH,0,width,holes);
    for(const ret of returns)faceAt(ret[0],ret[1],ret[2],ret[3],ret[4],ret[5]?regular(ret[4],ret[5]):[]);
    if(outerCounts){
     for(let i=0;i<poly.length;i++){
      if(i===5||i===6)continue;
      const a=poly[(i+1)%poly.length],c=poly[i],dx=c[0]-a[0],dz=c[1]-a[1],w=Math.hypot(dx,dz),rot=-Math.atan2(dz,dx),eave=[3,4,12,13].includes(i)?H.eave:7.65;
      const hs=outerCounts[i]?regular(w,outerCounts[i]):([1,8,10,14].includes(i)?[{x:w*.5,w:1.64,lo:4.66,hi:6.35}]:[]);
      faceAt('outer-'+i,a[0],a[1],rot,w,hs,C.brick,eave);
      group('outer-'+i+'-belt',()=>b.local(a[0],0,a[1],rot,()=>{b.box(w/2,H.floor-.1,.025,w,.24,.11,C.stone,24);if(outerCounts[i])for(let j=0;j<=outerCounts[i];j++)b.box(w*j/outerCounts[i],(H.base+eave)/2,.04,.18,eave-H.base,.14,C.red,6);}));
     }
    }else for(const [fn,fx,fz,fr,fw,fc]of outerFace)faceAt(fn,fx,fz,fr,fw,regular(fw,fc));
    group('gallery-columns',()=>{for(let i=0;i<=5;i++){
     const x=START+i*step;
     if(spec.galColStone){b.cyl(x,H.base,D-.05,.20,1.35,'#878972',10,1,6);b.cyl(x,H.base+1.35,D-.05,.20,H.eave-H.base-1.78,C.red,10,1,6);}
     else b.cyl(x,H.base,D-.05,.20,H.eave-H.base-.43,C.red,10,1,6);
     b.box(x,H.eave-.46,D-.03,.47,.32,.55,C.red,6);
    }for(const y of[H.floor-.09,H.eave-.47])b.box((START+END)/2,y,D-.05,width,.28,.52,y<5?C.stone:C.red,y<5?24:6);});
    group('gallery-rail',()=>{
     b.local(START,H.floor+.03,D+.03,0,()=>rail(width,0));
     const g=spec.railGap||3.7;
     if(spec.greenGroundRail){const old=C.red;C.red='#36554c';for(const [a,c]of[[START,ENTRY-g],[ENTRY+g,END]])b.local(a,H.base,D+.03,0,()=>rail(c-a,0));C.red=old;}
     else for(const [a,c]of[[START,ENTRY-g],[ENTRY+g,END]])b.local(a,H.base,D+.03,0,()=>rail(c-a,0));
    });
    group('gallery-painted-frieze',()=>{
     if(spec.simpleFrieze){
      b.box((START+END)/2,7.95,D-.08,width,.78,.20,C.red,6);
      for(let i=0;i<5;i++){const x=START+(i+.5)*step;b.box(x,7.98,D+.035,step-.46,.065,.035,C.gold,9);for(const s of[-1,1])b.box(x+s*(step/2-.27),7.98,D+.04,.08,.62,.04,C.green,6);}
     }else{
      b.box((START+END)/2,spec.friezeY,D-.08,width,spec.friezeH,spec.friezeD,C.red,6);
      for(let i=0;i<=5;i++){
       const x=START+i*step;b.box(x,spec.friezeNodeY,D+spec.friezeDz,.37,spec.friezeNodeH,.045,C.green,6);
       for(const sx of[-1,1]){b.box(x+sx*.13,spec.friezeNodeY,D+spec.friezeDz+.032,.055,spec.friezeGoldH,.023,C.gold,9);for(let k=0;k<7;k++)b.box(x+sx*.075,spec.friezeBandY0+k*spec.friezeBandDy,D+spec.friezeDz+.040,.032,.043,.024,C.stone,24);}
       for(const sx of[-1,1])if((i>0||sx>0)&&(i<5||sx<0))paintBracket(x+sx*.52,spec.friezeBrY,D+.03,.87);
      }
     }
    });
    roof('main',-.65,W+.65,D/2,D/2+.83,H.eave,H.ridge-H.eave,true);porch();
   });
   if(spec.extraLocal)spec.extraLocal(b,roof);
   return spec.meta(world);
  }
  A.render=function(b,f,add){return f.properties.id===id?render(b,f,add):spec.prev(b,f,add);};
  Y['Building'+pick]={id,render,world,local,width:W,depth:D,entry:ENTRY};
  return render;
 }

 // Register 085, 087, 091 cleanly via spec table
 {
  const O85=[189.844,-373.420],R85=-Math.atan2(28.702,3.775),W85=Math.hypot(28.702,3.775),D85=21.305,S85=4.55,E85=W85-.65;
  const O87=[174.369,-476.571],R87=-Math.atan2(28.502,3.194),W87=Math.hypot(28.502,3.194),D87=20.31320745993951,S87=.60,E87=W87-.60;
  const ORI=[89.785,-485.087],ANG=Math.atan2(3.587,25.177),CO=Math.cos(ANG),SI=Math.sin(ANG),O91=[ORI[0]-7.015*CO+44.9692*SI,ORI[1]+7.015*SI+44.9692*CO],R91=ANG+Math.PI/2,W91=30.981,D91=20.752,S91=.60,E91=28.626-.60;
  const specs=[
   {id:'way/939378517',pick:'085',O:O85,R:R85,W:W85,D:D85,C:{...HIST_C,red:'#9e493b',wood:'#824234'},H:{base:.72,floor:4.52,eave:8.48,ridge:13.88},START:S85,END:E85,DEPTH:2.15,ENTRY:(S85+E85)/2,muntinD:.085,maxWinW:2.45,
    eavesName:'eaves',roomName:'west-room',returns:[['west-north-return',0,D85,0,S85,1],['west-south-return',E85,D85,0,W85-E85,0]],outerFace:[['east',W85,0,Math.PI,W85,6],['north',0,0,-Math.PI/2,D85,4],['south',W85,D85,Math.PI/2,D85,4]],
    railGap:3.6,simpleFrieze:true,
    porchSpec:{frontOff:3.15,w:7.7,half:3.25,baseZ:1.55,baseD:3.3,stepZ:4.3,stepW:6.9,colR:.255,colH:4.15,plinthH:.16,beamY:4.76,beamH:.72,beamD:.40,sideZ:1.54,sideW:.33,sideD:3.40,brackets:[[4.26,.86,.57],[4.53,.71,.74],[4.84,.52,.90]],goldDz:.015,goldH:.07,goldD:.018,midY:4.55,midZ:.48,midW:.30,midH:.57,midD:.022,nx:6,gx0:-2.6,gxStep:1.04,gz0:.30,gzStep:.91,gy:4.30,gw:.97,gd:.84,bw:.63,bd:.47,sr:.22,sy:.028,sz:.13,studCol:'#c8c9be',studMat:24,roofZ:1.55,roofEave:5.10,roofRise:1.38},
    nameSlot:b=>[2560,3840,()=>{const q=b.ctx;q.save();q.clearRect(2560,3840,512,256);q.fillStyle='#243b35';q.fillRect(2560,3840,512,128);q.fillStyle='#d4bf83';q.textAlign='center';q.textBaseline='middle';q.font='600 79px "Songti SC",serif';q.fillText('門學哲',2560+256,3840+66);for(const [cx,t]of[[128,'宗教學系'],[384,'哲學系']]){q.fillStyle='#243b35';q.fillRect(2560+cx-55,3840+130,110,124);q.fillStyle='#d4bf83';q.font='600 26px "Songti SC",serif';[...t].forEach((c,i)=>q.fillText(c,2560+cx,3840+145+i*27));}q.restore();},[[(S85+E85)/2,4.43,D85+3.40,3.2,.8,2560,3840,512,128],[(S85+E85)/2-2.23,2.56,D85+.15,.65,2.18,2560+109.5,3840+130,37,124],[(S85+E85)/2+2.23,2.56,D85+.15,.65,2.18,2560+365.5,3840+130,37,124]]],
    meta:world=>({id:'way/939378517',strategy:'building085-v46',floors:2,eaveHeight:8.48,ridgeHeight:13.88,galleryDepth:2.15,entrance:world((S85+E85)/2,D85+3.15),originalOutline:true,limits:'The east and end elevations, exact height, ornamental painting and bay spacing remain approximate.'})},
   {id:'way/939378519',pick:'087',O:O87,R:R87,W:W87,D:D87,C:{...HIST_C,red:'#ad4938',wood:'#854436'},H:{base:.72,floor:4.55,eave:8.65,ridge:13.65},START:S87,END:E87,DEPTH:2.35,ENTRY:(S87+E87)/2,muntinD:.087,maxWinW:3.55,
    eavesName:'eaves',roomName:'west-room',returns:[['west-north-return',0,D87,0,S87,0],['west-south-return',E87,D87,0,W87-E87,0]],outerFace:[['east',W87,0,Math.PI,W87,6],['north',0,0,-Math.PI/2,D87,4],['south',W87,D87,Math.PI/2,D87,4]],
    greenGroundRail:true,friezeY:7.96,friezeH:.77,friezeD:.22,friezeNodeY:8.0,friezeNodeH:.80,friezeDz:.065,friezeGoldH:.76,friezeBandY0:7.72,friezeBandDy:.09,friezeBrY:7.39,
    porchSpec:{frontOff:3.25,w:8.4,half:3.45,baseZ:1.65,baseD:3.5,stepZ:4.5,stepW:7.0,noCheek:true,colR:.285,colH:4.24,plinthH:.12,doorPaneled:true,hexBody:true,beamY:4.84,beamH:.70,beamD:.43,sideZ:1.56,sideW:.34,sideD:3.42,brackets:[[4.32,.98,.63],[4.57,.78,.80],[4.88,.57,.95]],goldDz:.018,goldH:.065,goldD:.021,midY:4.59,midZ:.50,midW:.29,midH:.64,midD:.028,studs:true,hasBracket:true,nx:7,gx0:-3.0,gxStep:1,gz0:.27,gzStep:.94,gy:4.38,gw:.93,gd:.86,bw:.68,bd:.52,sr:.20,sy:.023,sz:.12,studCol:'#c2ad79',studMat:9,roofZ:1.65,roofEave:5.25,roofRise:1.40,eaveEnds:true},
    nameSlot:b=>[3072,3840,()=>{const q=b.ctx;q.save();q.clearRect(3072,3840,512,256);q.fillStyle='#49372b';q.fillRect(3072,3840,512,128);q.fillStyle='#d7ae5b';q.textAlign='center';q.textBaseline='middle';q.font='600 104px "Songti SC",serif';q.fillText('中文',3072+256,3840+65);q.fillStyle='#624531';q.fillRect(3072+222,3840+128,68,128);q.fillStyle='#d7ae5b';q.font='600 16px "Songti SC",serif';[...'中國語言文學系'].forEach((c,i)=>q.fillText(c,3072+256,3840+138+i*17));q.restore();},[[(S87+E87)/2,4.55,D87+3.56,3.35,.83,3072,3840,512,128],[(S87+E87)/2+2.32,2.58,D87+.22,.450625,2.06,3072+242,3840+128,28,128]]],
    meta:world=>({id:'way/939378519',strategy:'building087-v46',floors:2,eaveHeight:8.65,ridgeHeight:13.65,galleryDepth:2.35,entrance:world((S87+E87)/2,D87+3.15),originalOutline:true,limits:'East and end elevations, exact height and bay dimensions, roof ornaments and current on-site condition remain unverified.'})},
   {id:'way/986745062',pick:'091',O:O91,R:R91,W:W91,D:D91,C:{...HIST_C,red:'#a74939',wood:'#914b38'},H:{base:.72,floor:4.55,eave:8.65,ridge:13.65},START:S91,END:E91,DEPTH:2.35,ENTRY:(S91+E91)/2,muntinD:.091,maxWinW:3.55,
    eavesName:'gallery-eaves',eavesPoly:[[0,0],[W91,0],[W91,D91],[0,D91]],roomName:'east-room',returns:[['east-south-return',0,D91,0,S91,0],['east-north-return',E91,D91,0,28.626-E91,0]],
    outerCounts:[5,0,3,0,0,0,0,0,0,6,0,1,5,0,0],gableBrickMainOnly:true,baseEdgeOnly:true,
    galColStone:true,greenGroundRail:true,friezeY:7.96,friezeH:.77,friezeD:.22,friezeNodeY:8.0,friezeNodeH:.80,friezeDz:.065,friezeGoldH:.76,friezeBandY0:7.72,friezeBandDy:.09,friezeBrY:7.39,
    porchSpec:{frontOff:3.25,w:8.4,half:3.45,baseZ:1.65,baseD:3.5,stepZ:4.5,stepW:7.0,fancyCheek:true,colStoneBase:true,colR:.285,colH:4.24,plinthH:.12,doorPaneled:true,beamY:4.84,beamH:.70,beamD:.43,sideZ:1.56,sideW:.34,sideD:3.42,brackets:[[4.32,.98,.63],[4.57,.78,.80],[4.88,.57,.95]],goldDz:.018,goldH:.065,goldD:.021,midY:4.59,midZ:.50,midW:.29,midH:.64,midD:.028,studs:true,hasBracket:true,nx:7,gx0:-3.0,gxStep:1,gz0:.27,gzStep:.94,gy:4.38,gw:.93,gd:.86,bw:.68,bd:.52,sr:.20,sy:.023,sz:.12,studCol:'#c2ad79',studMat:9,roofZ:1.65,roofEave:5.25,roofRise:1.40,eaveEnds:true},
    nameSlot:b=>[3584,3840,()=>{const q=b.ctx;q.save();q.clearRect(3584,3840,512,256);q.fillStyle='#af803d';q.fillRect(3584,3840,512,128);q.fillStyle='#478b65';q.textAlign='center';q.textBaseline='middle';q.font='600 87px "Songti SC",serif';q.fillText('歷史學系',3584+256,3840+65);q.fillStyle='#33413a';q.fillRect(3584+222,3840+128,68,128);q.fillStyle='#478b65';q.font='600 27px "Songti SC",serif';[...'歷史學系'].forEach((c,i)=>q.fillText(c,3584+256,3840+146+i*29));q.restore();},[[(S91+E91)/2,4.55,D91+3.56,3.60,.92,3584,3840,512,128],[(S91+E91)/2+2.32,2.58,D91+.22,.579375,2.06,3584+238,3840+128,36,128]]],
    extraLocal:(b,roof)=>b.local(ORI[0],0,ORI[1],ANG,()=>{roof('north-wing',-.52,25.98,6.92,7.50,7.65,3.80);roof('south-wing',-11.92,21.45,51.68,7.65,7.65,3.80);}),
    meta:world=>({id:'way/986745062',strategy:'building091-v46',floors:2,eaveHeight:8.65,ridgeHeight:13.65,galleryDepth:2.35,entrance:world((S91+E91)/2,D91+3.15),originalOutline:true,roofAxes:['north-south','east-west','east-west'],limits:'Main east entrance and two storeys documented; wing facades, west elevation, height, bay dimensions and roof ornaments remain fitted.'})}
  ];
  for(const s of specs){
   s.prev=A.render;
   makeHistCourtyard(s);
  }
 }

 // --- Family B: Brick courtyard blocks (086, 089, 092, 093, 094, 095, 096, 097) ---
 (function(){
  const beltStd=(b,w,C,H)=>([[.64,.11,.06],[H.floor,.20,.09],[H.floor-.19,.07,.10]].forEach(([y,h,d])=>b.box(w/2,y,.015,w,h,d,C.stone,24)));
  const beltCut=(b,w,holes,C,H,floors)=>([(.64),(H.floor),(H.floor-.19)].slice(0,floors===1?1:3).forEach((y,idx)=>{
   const [h,d]=[[0.11,0.06],[0.20,0.09],[0.07,0.10]][idx];
   let spans=[[0,w]];
   for(const q of holes)if(q.door&&q.lo<y+h/2&&q.hi>y-h/2)spans=spans.flatMap(([a,c])=>[[a,Math.min(c,q.x-q.w/2)],[Math.max(a,q.x+q.w/2),c]]).filter(([a,c])=>c>a+1e-6);
   for(const[a,c]of spans)b.box((a+c)/2,y,.015,c-a,h,d,C.stone,24);
  }));
  // 086
  {const prev=A.render,ID='way/939378518',O=[161.217,-340.287],R=Math.atan2(4.918,35.272),W=Math.hypot(35.272,4.918),D=13.858,world=BK.world(O,R),local=BK.local(O,R),C={...BASE_C,red:'#9b4436'},H={base:.52,floor:4.12,eave:7.65,ridge:11.35};
   function render(b,f){
    b.id=f.properties.pickId;const poly=f.geometry.coordinates[0].slice(0,-1).map(local);
    const {group,slab,face,bays,roof}=createCourtyardHelper(b,'086',C,H,{belt:(w,holes)=>beltCut(b,w,holes,C,H,2)});
    function end(name,width,isEast){const middle=width*.52,holes=[{x:middle,w:1.85,lo:H.base,hi:3.50,door:true},{x:middle,w:1.72,lo:4.73,hi:6.35,panes:2}];if(!isEast)holes.push({x:width*.82,w:2.05,lo:.98,hi:1.52,vent:true});return{holes,extra:()=>{
     group(name+'-door',()=>{b.box(middle,1.98,-.09,1.78,2.84,.045,C.dark,24);for(const x of[middle-.93,middle,middle+.93])b.box(x,2.00,.025,.10,2.99,.23,C.wood,6);for(const y of[.55,1.44,3.49])b.box(middle,y,.025,1.95,.11,.24,C.wood,6);for(const s of[-1,1]){b.box(middle+s*.45,1.01,.045,.77,.78,.06,C.red,6);b.box(middle+s*.45,2.42,-.02,.77,1.72,.03,C.glass,5);b.box(middle+s*.45,3.13,.04,.77,.06,.10,C.red,6);b.box(middle+s*.11,1.85,.15,.045,.25,.055,C.gold,9);}b.box(middle,.25,.65,2.7,.50,1.45,C.stone,10);for(let i=0;i<3;i++)b.box(middle,(i+1)*.17/2,1.60-i*.32,2.55,(i+1)*.17,.36,C.stone,10);});
     group(name+'-canopy-brackets',()=>{for(const x of[middle-1.1,middle+1.1]){b.beam([x,3.05,.10],[x,3.79,1.08],.10,C.wood,6);b.box(x,3.76,.55,.17,.16,1.30,C.wood,6);}});
     roof(name+'-canopy',middle-1.55,middle+1.55,.35,.98,3.88,.52);
     if(!isEast)group('west-low-vent',()=>{b.box(width*.82,1.25,-.10,2.02,.51,.045,C.dark,24);for(let i=0;i<8;i++)b.box(width*.82-.89+i*.25,1.25,.02,.10,.50,.07,C.gold,9);});
     if(isEast)group('east-number-two',()=>{const x=middle-4.1,y=2.37,p=[[-.14,.33],[.13,.33],[.21,.23],[.17,.08],[-.18,-.25],[.21,-.25]];for(let i=1;i<p.length;i++)b.beam([x+p[i-1][0],y+p[i-1][1],.07],[x+p[i][0],y+p[i][1],.07],.06,C.stone,24);});
    }};}
    b.local(O[0],0,O[1],R,()=>{
     slab('base',poly,H.base,H.base-.02,true);slab('floor',poly,H.floor,.24,true);slab('eaves',poly,H.eave-.16,.14,true);
     const west=end('west',Math.hypot(...poly[1]),false),east=end('east',Math.hypot(poly[3][0]-poly[2][0],poly[3][1]-poly[2][1]),true);
     face('west',poly[0],poly[1],west.holes,west.extra);face('south',poly[1],poly[2],bays(W,7),width=>group('south-red-piers',()=>{for(let i=0;i<=7;i++)b.box(width*i/7,4.10,.06,.22,6.81,.20,C.red,6);}));face('east',poly[2],poly[3],east.holes,east.extra);
     face('north-east-return',poly[3],poly[4],[]);face('north-shared-with-085',poly[4],poly[5],[]);face('north-court',poly[5],poly[0],bays(Math.hypot(...poly[5]),2));
     roof('main',-.48,W+.48,D/2,D/2+.66,H.eave,H.ridge-H.eave,true);
    });
    return{id:ID,strategy:'building086-v46',floors:2,eaveHeight:H.eave,ridgeHeight:H.ridge,sharedEdge:f.geometry.coordinates[0].slice(4,6),doors:{west:world(poly[1][0]*.52,poly[1][1]*.52),east:world(poly[2][0]+(poly[3][0]-poly[2][0])*.52,poly[2][1]+(poly[3][1]-poly[2][1])*.52)},originalOutline:true,limits:'Use is unverified; bay dimensions, exact height, junction interiors and current condition remain fitted.'};
   }
   A.render=function(b,f,add){return f.properties.id===ID?render(b,f,add):prev(b,f,add);};Y.Building086={id:ID,render,world,local,width:W,depth:D};
  }
  // 089
  {const prev=A.render,ID='way/986745060',O=[137.765,-513.335],R=Math.atan2(4.741,30.711),W=Math.hypot(30.711,4.741),D=39.167763,world=BK.world(O,R),local=BK.local(O,R),C={...BASE_C,red:'#9b4436'},H={base:.52,floor:4.12,eave:7.65,ridge:11.35};
   function render(b,f){
    b.id=f.properties.pickId;const poly=f.geometry.coordinates[0].slice(0,-1).map(local);
    const {group,slab,face,bays,roof}=createCourtyardHelper(b,'089',C,H,{closure:true,belt:w=>beltStd(b,w,C,H)});
    b.local(O[0],0,O[1],R,()=>{
     slab('base',poly,H.base,H.base-.02,true);slab('floor',poly,H.floor,.24,false);slab('eaves',poly,H.eave-.16,.14,false);
     const names=['north-long','north-east-end','north-south-court','connector-east','south-north-east','south-east-end','south-long','south-west-end','south-north-west','connector-west','north-small-return','north-west-end'];
     const counts=[6,0,4,2,1,0,5,0,2,2,0,0];
     for(let i=0;i<poly.length;i++){
      const a=poly[(i+1)%poly.length],c=poly[i],width=Math.hypot(c[0]-a[0],c[1]-a[1]);
      const holes=counts[i]?bays(width,counts[i]):([1,5,7,11].includes(i)?[{x:width*.51,w:1.72,lo:4.73,hi:6.35,panes:2}]:[]);
      face(names[i],a,c,holes,width=>{
       if(counts[i])group(names[i]+'-red-piers',()=>{for(let j=0;j<=counts[i];j++)b.box(width*j/counts[i],4.10,.06,.20,6.81,.18,C.red,6);});
       if(names[i]==='south-long')group('south-long-upper-lintels',()=>{const step=width/5;for(let j=0;j<5;j++)b.box(step*(j+.5),7.265,.055,step-.20,.41,.14,C.wood,6);});
      });
     }
     roof('north-bar',-.48,W+.50,6.445,7.10,H.eave,H.ridge-H.eave,true);roof('south-bar',-11.50,15.27,32.543,7.28,H.eave,H.ridge-H.eave,true);
     b.local(3.736,0,6.445,-Math.PI/2,()=>roof('connecting-range',0,26.098,0,5.75,H.eave,2.85,true));
    });
    return{id:ID,strategy:'building089-v46',floors:2,eaveHeight:H.eave,ridgeHeight:H.ridge,roofAxes:['east-west','north-south','east-west'],roofSegments:3,originalOutline:true,mainEntranceVerified:false,limits:'South two-storey red window wall and split roofs are documented; northern hidden elevations, use, exact height and bay dimensions remain fitted.'};
   }
   A.render=function(b,f,add){return f.properties.id===ID?render(b,f,add):prev(b,f,add);};Y.Building089={id:ID,render,world,local,width:W,depth:D};
  }
  // 092
  {const prev=A.render,ID='way/986745063',O=[140.78,-447.536],R=Math.atan2(1.843,12.913),W=39.109611,D=18.166142,world=BK.world(O,R),local=BK.local(O,R),C=BASE_C,H={base:.52,floor:4.12,eave:7.65,ridge:11.35};
   function render(b,f){
    b.id=f.properties.pickId;const poly=f.geometry.coordinates[0].slice(0,-1).map(local);
    const {group,slab,face,bays,roof}=createCourtyardHelper(b,'092',C,H,{closure:true,belt:w=>beltStd(b,w,C,H)});
    b.local(O[0],0,O[1],R,()=>{
     slab('base',poly,H.base,H.base-.02,true);slab('floor',poly,H.floor,.24,false);slab('eaves',poly,H.eave-.16,.14,false);
     const names=['west-north','north-step','east-north-court','east-end','east-south','south-step','west-south','west-end'],counts=[3,0,5,0,5,0,3,0];
     for(let i=0;i<poly.length;i++){
      const a=poly[(i+1)%poly.length],c=poly[i],width=Math.hypot(c[0]-a[0],c[1]-a[1]);
      const holes=counts[i]?bays(width,counts[i]):([3,7].includes(i)?[{x:width*.51,w:1.72,lo:4.73,hi:6.35,panes:2}]:[]);
      face(names[i],a,c,holes,width=>{
       if(counts[i])group(names[i]+'-red-piers',()=>{for(let j=0;j<=counts[i];j++)b.box(width*j/counts[i],4.10,.06,.22,6.81,.20,C.red,6);});
       if(i===2){
        group('north-court-painted-beam',()=>{b.box(width/2,7.38,.05,width,.25,.18,C.red,6);for(let j=0;j<=5;j++){const x=width*j/5;b.box(x,7.28,.16,.27,.43,.045,'#386b5b',6);for(const dx of[-.087,.087])b.box(x+dx,7.28,.189,.025,.39,.02,C.gold,9);b.box(x,7.29,.195,.075,.31,.022,'#35586f',6);}});
        group('north-court-head-timber',()=>{const step=width/5;for(let j=0;j<5;j++)b.box(step*(j+.5),7.15,.055,step-.22,.21,.16,C.wood,6);});
       }
      });
     }
     roof('west-short',-.50,13.56,7.0115,7.60,H.eave,3.20,true);roof('east-long',11.27,39.62,11.8101,6.99,H.eave,H.ridge-H.eave,true);
    });
    return{id:ID,strategy:'building092-v46',floors:2,eaveHeight:H.eave,ridgeHeight:H.ridge,roofAxes:['east-west','east-west'],roofSegments:2,roofCentres:[7.0115,11.8101],originalOutline:true,mainEntranceVerified:false,limits:'North-facing east wing has two documented red window storeys; west end, south back, exact bay dimensions and roof junction remain fitted.'};
   }
   A.render=function(b,f,add){return f.properties.id===ID?render(b,f,add):prev(b,f,add);};Y.Building092={id:ID,render,world,local,width:W,depth:D};
  }
  // 093
  {const prev=A.render,ID='way/986745064',O=[103.228,-420.254],R=Math.atan2(1.766,11.999),W=47.2583,D=14.5147,world=BK.world(O,R),local=BK.local(O,R),C=BASE_C,H={base:.52,floor:4.12,eave:7.65,ridge:11.35};
   function render(b,f){
    b.id=f.properties.pickId;const poly=f.geometry.coordinates[0].slice(0,-1).map(local);
    const {group,slab,face,bays,roof,paintedBeam}=createCourtyardHelper(b,'093',C,H,{closure:true,belt:w=>beltStd(b,w,C,H)});
    function room(name,p,eave,counts,southGallery=false){
     slab(name+'-floor',p,H.floor,.24,false);slab(name+'-eaves',p,eave-.16,.14,false);
     for(let i=0;i<p.length;i++){
      let a=p[(i+1)%p.length],c=p[i];const w=Math.hypot(c[0]-a[0],c[1]-a[1]);
      if(southGallery&&i===6){a=[a[0],a[1]-1.30];c=[c[0],c[1]-1.30];}
      const count=counts[i]||0,holes=count?bays(w,count,eave):[];
      face(name+'-face-'+i,a,c,holes,width=>{
       if(count)group(name+'-piers-'+i,()=>{for(let j=0;j<=count;j++)b.box(width*j/count,(H.base+eave-.30)/2,.03,.19,eave-.30-H.base,.16,C.red,6);});
       if(count)paintedBeam(name+'-painted-'+i,width,eave-.29);
      },eave);
     }
    }
    function link(name,p){
     const floor=4.12,eave=6.65;slab(name+'-deck',p,floor,.24,true);
     group(name+'-posts',()=>{for(const i of[0,1,2,3]){const q=p[i];b.cyl(q[0],H.base,q[1],.11,3.36,'#4e6559',8,1,24);b.cyl(q[0],floor,q[1],.115,2.44,'#496959',8,1,6);}});
     for(const[i,j]of[[0,1],[3,2]]){const a=p[i],c=p[j],w=Math.hypot(c[0]-a[0],c[1]-a[1]);b.local(a[0],0,a[1],-Math.atan2(c[1]-a[1],c[0]-a[0]),()=>{group(name+'-rail-'+i,()=>{for(const y of[4.34,4.94])b.box(w/2,y,0,w,.08,.09,C.wood,6);for(let x=.15;x<w;x+=.54)b.box(x,4.64,0,.06,.63,.07,C.wood,6);});paintedBeam(name+'-painted-'+i,w,eave-.21);});}
    }
    b.local(O[0],0,O[1],R,()=>{
     slab('base',poly,H.base,H.base-.02,true);
     const west=[poly[0],poly[1],[poly[1][0],10.058],poly[13]],westLink=[poly[2],poly[3],poly[12],[poly[1][0],10.058]],core=[poly[3],poly[4],poly[5],poly[6],[poly[6][0],9.942],poly[9],poly[10],poly[11],poly[12]],eastLink=[poly[6],poly[7],poly[8],poly[9]];
     room('west-room',west,7.10,[2,0,2,0]);room('central-room',core,H.eave,[0,5,0,0,0,0,5,0,0],true);link('west-link',westLink);link('east-link',eastLink);
     group('south-gallery',()=>{const left=poly[11][0],right=poly[10][0],z=14.49,step=(right-left)/5;b.box((left+right)/2,H.floor-.07,z-.57,right-left,.24,1.42,C.stone,24);for(let i=0;i<=5;i++)b.cyl(left+step*i,H.base,z-.04,.14,6.79,C.red,12,1,6);for(const y of[4.32,5.02])b.box((left+right)/2,y,z,right-left,.08,.1,C.red,6);for(let x=left+.2;x<right;x+=.50){b.box(x,4.66,z,.06,.7,.075,C.red,6);b.box(x+.14,4.68,z,.28,.055,.075,C.red,6);}});
     roof('west-room',-.55,12.69,5.029,5.59,7.10,2.90,true);roof('west-link',11.95,19.04,6.056,4.48,6.65,1.50,true);roof('central-room',17.68,40.14,7.606,7.46,H.eave,3.70,true);roof('east-link',38.20,47.81,6.447,4.05,6.65,1.50,true);
    });
    return{id:ID,strategy:'building093-v46',floors:2,eaveHeight:H.eave,ridgeHeight:11.35,roofAxes:['east-west','east-west','east-west','east-west'],roofSegments:4,linkDeckHeight:4.12,originalOutline:true,mainEntranceVerified:false,limits:'Central court-facing two-storey gallery and four roof spans registered from aerial; west room, link openness/level, all north and end openings, exact height and use remain fitted.'};
   }
   A.render=function(b,f,add){return f.properties.id===ID?render(b,f,add):prev(b,f,add);};Y.Building093={id:ID,render,world,local,width:W,depth:D};
  }
  // 094
  {const prev=A.render,ID='way/986745065',O=[99.171,-406.142],R=Math.atan2(1.244,8.95),W=53.8511,D=26.898,world=BK.world(O,R),local=BK.local(O,R),C=BASE_C,H={base:.52,floor:4.12,eave:7.10,ridge:10.30};
   function render(b,f){
    b.id=f.properties.pickId;const poly=f.geometry.coordinates[0].slice(0,-1).map(local);
    const {group,slab,face,bays,roof,paintedBeam}=createCourtyardHelper(b,'094',C,H,{closure:true,belt:w=>beltStd(b,w,C,H)});
    b.local(O[0],0,O[1],R,()=>{
     slab('base',poly,H.base,H.base-.02,true);slab('upper-floor',poly,H.floor,.24,false);slab('eaves',poly,H.eave-.16,.14,false);
     const counts=[0,3,1,3,0,3,5,3,0,5,0,1,5,1,4,2,0,3];
     for(let i=0;i<poly.length;i++){
      const oA=poly[(i+1)%poly.length],oC=poly[i],dx=oC[0]-oA[0],dz=oC[1]-oA[1],w=Math.hypot(dx,dz),normal=[-dz/w,dx/w],gallery=[5,6,7].includes(i),depth=gallery?1.10:0,a=[oA[0]-normal[0]*depth,oA[1]-normal[1]*depth],c=[oC[0]-normal[0]*depth,oC[1]-normal[1]*depth],count=counts[i],holes=count?bays(w,count):[];
      face('face-'+i,a,c,holes,width=>{if(count){group('piers-'+i,()=>{for(let j=0;j<=count;j++)b.box(width*j/count,(H.base+H.eave-.30)/2,.03,.19,H.eave-.30-H.base,.16,C.red,6);});paintedBeam('painted-'+i,width,H.eave-.29);}});
      if(gallery){
       b.local(oA[0],0,oA[1],-Math.atan2(dz,dx),()=>group('court-gallery-'+i,()=>{b.box(w/2,H.floor-.12,-depth/2,w,.24,depth+.12,C.stone,24);for(let j=0;j<=count;j++)b.cyl(w*j/count,H.base,-.12,.13,H.eave-.38-H.base,C.red,12,1,6);for(const y of[H.floor+.20,H.floor+.90])b.box(w/2,y,-.12,w,.08,.10,C.red,6);for(let x=.20;x<w;x+=.52){b.box(x,H.floor+.55,-.12,.06,.70,.08,C.red,6);b.box(x+.14,H.floor+.57,-.12,.28,.055,.08,C.red,6);}}));
       if(i===7)face('gallery-return-'+i+'-a',oA,a,[]);if(i===5)face('gallery-return-'+i+'-b',c,oC,[]);
      }
     }
     const inset=i=>{const a=poly[i+1],c=poly[i],dx=c[0]-a[0],dz=c[1]-a[1],w=Math.hypot(dx,dz),n=[-dz/w,dx/w];return{a:[a[0]-n[0]*1.10,a[1]-n[1]*1.10],c:[c[0]-n[0]*1.10,c[1]-n[1]*1.10],d:[dx/w,dz/w]};};
     for(const i of[5,6]){const wing=inset(i),cross=inset(i+1),p=wing.a,q=cross.c,u=wing.d,v=cross.d,det=u[0]*v[1]-u[1]*v[0],t=((q[0]-p[0])*v[1]-(q[1]-p[1])*v[0])/det,m=[p[0]+t*u[0],p[1]+t*u[1]];face('gallery-corner-'+i+'-wing',m,p,[]);face('gallery-corner-'+i+'-cross',q,m,[]);}
     const longitudinal=(name,cx,z0,z1,half,rise)=>b.local(cx,0,0,-Math.PI/2,()=>roof(name,z0,z1,0,half,H.eave,rise,true));
     longitudinal('west-finger',4.529,-.50,13.79,5.03,2.55);longitudinal('middle-finger',19.522,.55,16.72,5.61,2.80);longitudinal('east-finger',48.698,1.22,22.24,5.72,2.80);
     roof('west-crosspiece',6.53,24.45,16.91,5.16,H.eave,1.90,true);roof('south-room',23.35,43.82,19.29,8.17,H.eave,3.20,true);
    });
    return{id:ID,strategy:'building094-v46',floors:2,eaveHeight:H.eave,ridgeHeight:H.ridge,roofAxes:['north-south','north-south','north-south','east-west','east-west'],roofSegments:5,northCourtRecesses:2,originalOutline:true,mainEntranceVerified:false,limits:'Three longitudinal roof fingers and the south crosspiece registered from satellite and aerial; central/east inner galleries show two levels. West wing, outer openings, south elevation, joints, height and use remain fitted.'};
   }
   A.render=function(b,f,add){return f.properties.id===ID?render(b,f,add):prev(b,f,add);};Y.Building094={id:ID,render,world,local,width:W,depth:D};
  }
  // 095
  {const prev=A.render,ID='way/986745066',O=[117.319,-384.301],R=Math.atan2(.722,5.295),W=32.611,D=20.192,world=BK.world(O,R),local=BK.local(O,R),C=BASE_C,H={base:.52,floor:0,eave:4.85,ridge:8.25};
   function render(b,f){
    b.id=f.properties.pickId;const poly=f.geometry.coordinates[0].slice(0,-1).map(local);
    const {group,slab,face,roof,paintedBeam}=createCourtyardHelper(b,'095',C,H,{lattice:true,rTip:.38,eaveRedBeam:.24,goldDrop:true,belt:(w,holes)=>beltCut(b,w,holes,C,H,1)});
    b.local(O[0],0,O[1],R,()=>{
     const frontMid=(poly[12][0]+poly[10][0])/2,frontZ=(poly[12][1]+poly[10][1])/2,stairW=4.75,base=poly.slice(0,11).concat([[frontMid+stairW/2,frontZ],[frontMid+stairW/2,frontZ-.96],[frontMid-stairW/2,frontZ-.96],[frontMid-stairW/2,frontZ]],poly.slice(11));
     slab('base',base,H.base,H.base-.02,true);
     const core=[poly[3],poly[4],poly[5],poly[6],[poly[6][0],poly[9][1]],poly[9],poly[10],poly[11],poly[12],poly[13],[poly[3][0],poly[13][1]]],westWing=[poly[2],poly[3],[poly[3][0],poly[13][1]],poly[13],poly[14],poly[15]],eastWing=[poly[6],poly[7],poly[8],poly[9],[poly[6][0],poly[9][1]]],westReturn=[poly[0],poly[1],poly[2],poly[15],poly[16]];
     slab('core-ceiling',core,H.eave-.16,.14);for(const [name,p]of[['west-wing',westWing],['east-wing',eastWing],['west-return',westReturn]])slab(name+'-ceiling',p,3.54,.14);
     const row=(width,count,eave)=>Array.from({length:count},(_,i)=>({x:width*(i+.5)/count,w:width/count*.73,lo:1.04,hi:eave-.59})),counts=[0,2,2,0,3,0,2,0,2,0,0,0,0,2,0,0,2];
     for(let i=0;i<poly.length;i++){
      if(i===10||i===11)continue;
      const a=poly[(i+1)%poly.length],c=poly[i],w=Math.hypot(c[0]-a[0],c[1]-a[1]),eave=[3,4,5,9,12].includes(i)?H.eave:3.70;
      face('face-'+i,a,c,counts[i]?row(w,counts[i],eave):[],width=>{if(counts[i]){paintedBeam('painted-'+i,width,eave-.24);group('posts-'+i,()=>{for(let j=0;j<=counts[i];j++)b.cyl(width*j/counts[i],H.base,-.03,.12,eave-.30-H.base,C.red,12,1,6);});}},eave);
     }
     const a=poly[12],c=poly[10],width=c[0]-a[0],z=(a[1]+c[1])/2,doorWidth=4.15,doorHigh=3.50,depth=.96;
     const openings=[{x:width/2,w:doorWidth,lo:H.base,hi:doorHigh,door:true},...[-1,1].map(s=>({x:width/2+s*4.50,w:3.44,lo:1.22,hi:4.04,panes:4}))];
     face('south-front',[a[0],z-depth],[c[0],z-depth],openings,w=>{
      group('south-entry',()=>{b.box(w/2,2.05,-.18,doorWidth+.25,3.18,.12,C.dark,6);for(const side of[-1,1]){const x=w/2+side*doorWidth/4;b.box(x,2.02,-.09,doorWidth/2-.04,2.98,.14,C.red,6);for(let row=0;row<7;row++)for(let col=0;col<5;col++)b.box(x-doorWidth/4+.25+col*(doorWidth/2-.50)/4,1.01+row*.33,.004,.066,.066,.040,C.gold,9);}b.box(w/2,2.03,.006,.055,2.98,.035,C.wood,6);for(const x of[w/2-doorWidth/2-.12,w/2+doorWidth/2+.12])b.box(x,2.02,.055,.19,3.06,.24,C.wood,6);for(const y of[.55,3.53])b.box(w/2,y,.055,doorWidth+.40,.16,.24,C.wood,6);for(let j=0;j<4;j++)b.box(w/2-1.3+j*.86,3.73,.12,.13,.13,.10,'#405d77',6);});
      paintedBeam('south-front-beam',w,4.59);
      group('south-front-posts',()=>{for(const x of[.22,w/2-doorWidth/2-.45,w/2+doorWidth/2+.45,w-.22])b.cyl(x,H.base,depth-.12,.145,3.99,C.red,12,1,6);});
      group('south-front-transom',()=>{for(const x of[w/2-4.50,w/2+4.50]){b.box(x,4.28,.025,3.50,.23,.11,C.red,6);for(let dx=-1.5;dx<=1.5;dx+=.3)b.box(x+dx,4.28,.093,.040,.20,.045,C.gold,6);}});
      group('south-steps',()=>{for(let j=0;j<3;j++){const top=.17*(j+1);b.box(w/2,top/2,depth-.32*j-.16,stairW,top,.32,C.stone,24);}});
     });
     face('front-return-west',[a[0],z],[a[0],z-depth],[],null,H.eave);face('front-return-east',[c[0],z-depth],[c[0],z],[],null,H.eave);
     b.local(2.678,0,0,-Math.PI/2,()=>roof('west-return',-.43,11.00,0,3.12,3.70,1.55,true));
     roof('west-wing',3.66,12.50,14.48,4.24,3.70,1.65,true);roof('east-wing',25.15,33.06,14.39,4.16,3.70,1.65,true);roof('central-hall',10.62,26.59,14.40,6.34,H.eave,3.40,true);
    });
    return{id:ID,strategy:'building095-v46',floors:1,eaveHeight:H.eave,ridgeHeight:H.ridge,roofAxes:['north-south','east-west','east-west','east-west'],roofSegments:4,originalOutline:true,southDoorPresent:true,doorWidth:4.15,stepsWithinOriginalProjection:true,limits:'South single-storey red lattice front, central doorway and higher centre registered with aerial / ground photographs; exact identity, north elevation, west return, heights and ornament remain unverified.'};
   }
   A.render=function(b,f,add){return f.properties.id===ID?render(b,f,add):prev(b,f,add);};Y.Building095={id:ID,render,world,local,width:W,depth:D};
  }
  // 096
  {const prev=A.render,ID='way/986745067',O=[79.699,-347.06],R=Math.atan2(2.865,19.993),W=20.19723431561856,D=16.299383314349512,world=BK.world(O,R),local=BK.local(O,R),C=BASE_C,H={base:.52,floor:0,eave:4.15,ridge:7.0};
   function render(b,f){
    b.id=f.properties.pickId;const poly=f.geometry.coordinates[0].slice(0,-1).map(local);
    const {group,mesh,slab,face}=createCourtyardHelper(b,'096',C,H,{lattice:true,belt:w=>b.box(w/2,.64,.015,w,.11,.06,C.stone,24)});
    function roof(name,cx,westHalf,eastHalf,outer){
     const x0=-.46,x1=D+.46,span=x1-x0,eave=H.eave,rise=H.ridge-eave;
     b.local(cx,0,0,-Math.PI/2,()=>{
      const point=(x,t,side)=>[x,eave+rise*Math.pow(t,1.3)+.30*Math.pow(Math.abs((x-(x0+x1)/2)/(span/2)),10)*(1-t),side*(side>0?westHalf:eastHalf)*(1-t)];
      const surface=new G.Geometry(),tiles=new G.Geometry(),patch=(g,a,c,t,u,side,dy=0)=>{const p=[point(a,t,side),point(c,t,side),point(c,u,side),point(a,u,side)].map(q=>[q[0],q[1]+dy,q[2]]);if(side>0)g.quad(...p);else g.quad(p[1],p[0],p[3],p[2]);};
      for(const side of[-1,1]){for(let i=0;i<24;i++)for(let j=0;j<14;j++)patch(surface,x0+span*i/24,x0+span*(i+1)/24,j/14,(j+1)/14,side);for(let x=x0+.035;x<x1-.07;x+=.235)for(let j=0;j<14;j++)for(let k=0;k<3;k++)patch(tiles,x+k*.025,Math.min(x+(k+1)*.025,x1),j/14,(j+1)/14,side,.018+Math.sin((k+.5)*Math.PI/3)*.035);}
      tiles.detailWidth=.025;mesh('roof-'+name+'-surface',surface,C.roof,2);mesh('roof-'+name+'-tiles',tiles,C.tile,2);
      const gables=new G.Geometry(),southRed=new G.Geometry();
      for(const x of[0,D])for(const side of[-1,1])for(let i=0;i<14;i++){const a=point(x,i/14,side),q=point(x,(i+1)/14,side),p=[[x,eave,a[2]],a,q,[x,eave,q[2]]];if((x>D/2)===(side>0))p.reverse();gables.quad(...p);if(x===D){const a=point(x,.19+.81*i/14,side),q=point(x,.19+.81*(i+1)/14,side),p=[[x+.014,eave+.15,a[2]],[x+.014,a[1]-.16,a[2]],[x+.014,q[1]-.16,q[2]],[x+.014,eave+.15,q[2]]];if(side>0)p.reverse();southRed.quad(...p);}}
      mesh('roof-'+name+'-gables',gables,C.brick,30);mesh('roof-'+name+'-south-red-gable',southRed,C.red,6);
      group('roof-'+name+'-trim',()=>{b.box((x0+x1)/2,H.ridge+.10,0,span+.08,.22,.32,C.tile,2);for(const x of[x0,x1])for(const side of[-1,1])for(let i=0;i<14;i++){const a=point(x,i/14,side),q=point(x,(i+1)/14,side);b.beam([a[0],a[1]-.12,a[2]],[q[0],q[1]-.12,q[2]],.16,C.stone,24);b.beam(a,q,.08,C.tile,2);}const side=outer;for(let i=0;i<24;i++){const a=point(x0+span*i/24,0,side),q=point(x0+span*(i+1)/24,0,side);b.beam([a[0],a[1]-.24,a[2]],[q[0],q[1]-.24,q[2]],.16,C.red,6);}for(let x=x0+.12;x<x1;x+=.235){const p=point(x,0,side);b.box(x,p[1]-.11,p[2],.11,.12,.30,C.tile,2);b.box(x,p[1]-.34,p[2]-.06*side,.085,.12,.15,C.gold,6);}for(const x of[x0+.23,x1-.23])b.beam([x,H.ridge,0],[x+(x<D/2?-.13:.13),H.ridge+.46,0],.13,C.tile,2);});
     });
    }
    b.local(O[0],0,O[1],R,()=>{
     slab('base',poly,H.base,H.base-.02,true);slab('ceiling',poly,H.eave-.16,.14);
     for(let i=0;i<4;i++){const a=poly[(i+1)%4],c=poly[i],w=Math.hypot(c[0]-a[0],c[1]-a[1]),n=i%2?3:4;face('face-'+i,a,c,Array.from({length:n},(_,j)=>({x:w*(j+.5)/n,w:w/n*.57,lo:1.10,hi:3.32,panes:4})),w=>group('face-'+i+'-red-beam',()=>b.box(w/2,3.87,.015,w,.22,.14,C.red,6)));}
     roof('west',W/4,W/4+.46,W/4,1);roof('east',W*3/4,W/4,W/4+.46,-1);
     group('central-valley',()=>{const z0=-.46,z1=D+.46,mid=(z0+z1)/2,half=(z1-z0)/2,y=z=>H.eave+.30*Math.pow(Math.abs((z-mid)/half),10)+.014;for(let i=0;i<24;i++){const a=z0+(z1-z0)*i/24,c=z0+(z1-z0)*(i+1)/24;b.beam([W/2,y(a),a],[W/2,y(c),c],.105,C.dark,24);}});
    });
    return{id:ID,strategy:'building096-v46',floors:1,storeysVerified:false,eaveHeight:H.eave,ridgeHeight:H.ridge,roofAxes:['north-south','north-south'],roofSegments:2,originalOutline:true,sharedValley:true,southRedGables:2,mainEntranceVerified:false,limits:'Twin north-south roofs and red south gables registered with native satellite and aerial frame 24; one storey, wall openings, roof details, exact height and independent identity remain unverified.'};
   }
   A.render=function(b,f,add){return f.properties.id===ID?render(b,f,add):prev(b,f,add);};Y.Building096={id:ID,render,world,local,width:W,depth:D};
  }
  // 097
  {const prev=A.render,ID='way/986745068',O=[89.597,-327.907],R=0.1446875647034871,W=27.721663604480888,D=12.591249211449895,world=BK.world(O,R),local=BK.local(O,R),C=BASE_C,H={base:.52,floor:3.48,eave:6.40,ridge:9.25};
   function render(b,f){
    b.id=f.properties.pickId;const poly=f.geometry.coordinates[0].slice(0,-1).map(local);
    const {group,slab,face,roof}=createCourtyardHelper(b,'097',C,H,{lattice:true,clipLattice:true,nx:32,rTip:.36,singleRoof:true,W0:0,W1:W,eaveRedBeam:.23,belt:w=>b.box(w/2,.64,.015,w,.11,.06,C.stone,24)});
    b.local(O[0],0,O[1],R,()=>{
     slab('base',poly,H.base,H.base-.02,true);slab('floor',poly,H.floor,.18);slab('ceiling',poly,H.eave-.16,.14);
     for(let i=0;i<4;i++){
      const a=poly[(i+1)%4],c=poly[i],width=Math.hypot(c[0]-a[0],c[1]-a[1]),long=i%2===0,n=long?7:2,openings=[];
      for(const [lo,hi]of[[1.06,2.92],[4.17,5.98]])for(let j=0;j<n;j++)openings.push({x:width*(j+.5)/n,w:long?width/n*.64:1.55,lo,hi,panes:long?4:2});
      face('face-'+i,a,c,openings,w=>{group('face-'+i+'-storey-belt',()=>b.box(w/2,3.55,.025,w,.80,.13,C.stone,24));group('face-'+i+'-red-beam',()=>{for(const y of[3.03,6.18])b.box(w/2,y,.015,w,.14,.14,C.red,6);});});
     }
     roof('',-.50,W+.50,D/2,D/2+.52,H.eave,H.ridge-H.eave,true);
    });
    return{id:ID,strategy:'building097-v46',floors:2,southTwoWindowBandsRegistered:true,allStoreysVerified:false,eaveHeight:H.eave,ridgeHeight:H.ridge,roofAxes:['east-west'],roofSegments:1,originalOutline:true,mainEntranceVerified:false,limits:'Aerial frame 24 registers the roadside transverse building, curved tiled gable and two red window bands; precise openings, hidden elevations, entrance, height and independent identity remain unverified.'};
   }
   A.render=function(b,f,add){return f.properties.id===ID?render(b,f,add):prev(b,f,add);};Y.Building097={id:ID,render,world,local,width:W,depth:D};
  }
 })();

 // --- Family C: 6-floor L-wing dorm blocks (098, 099, 100) ---
 (function(){
  const H={floor:3.3,wall:19.8,hall:3.3},cells=xs=>xs.slice(1).map((e,i)=>[xs[i],e]);
  function makeDorm6(spec){
   const {tag,id,O,R,C,entrances,stairBays,south,north,west,inner,eastRange,westStart,hallBox,hallReturn,balconySize,stairV,innerV1,apronId,hasWingSouth}=spec;
   const world=BK.world(O,R),local=BK.local(O,R),prev=A.render;
   function hallApproach(road){
    if(!road||road.geometry.type!=='LineString'||!(road.properties.width>0))return null;
    const q=entrances[2],outer=q.v+1.5+.18+(Math.round(q.sill/.15)-1)*.36+.37/2,us=[q.u-(q.width+.3)/2,q.u+(q.width+.3)/2],ribbon=G.ribbon(road.geometry.coordinates,road.properties.width,.12,false).v;let best=null;
    for(let i=0;i<ribbon.length;i+=48)for(const [j,k]of[[0,8],[40,16]]){
     const a=local([ribbon[i+j],ribbon[i+j+2]]),c=local([ribbon[i+k],ribbon[i+k+2]]),du=c[0]-a[0];if(Math.abs(du)<1e-8)continue;
     const ts=us.map(u=>(u-a[0])/du);if(ts.some(t=>t<0||t>1))continue;
     const vs=ts.map(t=>a[1]+t*(c[1]-a[1]));if(vs.some(v=>!Number.isFinite(v)||v<=outer+.01||v>outer+4))continue;
     const score=vs[0]+vs[1];if(!best||score<best.score)best={front:us.map(u=>world(u,outer)),edge:us.map((u,k)=>world(u,vs[k])),score};
    }return best;
   }
   function render(b,f,add){
    const pid=f.properties.pickId;b.id=pid;const group=(name,fn)=>CK.group(b,tag+'-',name,fn);
    function facade(a,c,name,openingsForFloor,floors=6){const dx=c[0]-a[0],dz=c[1]-a[1],len=Math.hypot(dx,dz);
     b.local(a[0],0,a[1],Math.atan2(-dz,dx),()=>group('facade-'+name,()=>{
      const panel=(s,e,y0,y1)=>{if(e>s&&y1>y0)b.box((s+e)/2,(y0+y1)/2,-.035,e-s,y1-y0,.07,C.wall,24);};
      for(let floor=0;floor<floors;floor++){const base=floor*H.floor,qs=openingsForFloor(floor,len).sort((a,b)=>a.s-b.s);let cursor=0;
       for(const q of qs){const bottom=base+(q.door?(floor===0?.3:.12):.85),top=base+2.7;panel(cursor,q.s,base,base+H.floor);panel(q.s,q.e,base,bottom);panel(q.s,q.e,top,base+H.floor);
        const w=q.e-q.s,h=top-bottom,y=(top+bottom)/2,x=(q.s+q.e)/2,depth=q.door?.30:.5;
        for(const xx of[q.s,q.e])b.box(xx,y,-depth/2,.045,h,depth,C.frame,24);for(const yy of[bottom,top])b.box(x,yy,-depth/2,w,.045,depth,C.frame,24);
        b.box(x,y,-depth,w-.08,h-.06,.055,q.service?C.service:q.door?C.door:C.glass,q.service?24:5);
        for(const xx of[q.s+.04,x,q.e-.04])b.box(xx,y,-depth+.04,.045,h,.06,C.frame,6);for(const yy of[bottom+.035,top-.035])b.box(x,yy,-depth+.04,w,.05,.06,C.frame,6);
        if(!q.door)b.box(x,base+1.93,-depth+.05,w,.035,.06,C.frame,6);cursor=q.e;
       }
       panel(cursor,len,base,base+H.floor);b.box(len/2,base+H.floor-.06,.025,len,.12,.15,C.frame,24);
      }
      b.box(len/2,floors*H.floor+.1,.025,len,.2,.15,C.frame,24);
     }));
    }
    const ring=F.polygons(f.geometry)[0][0],positive=F.area(ring)>0;
    for(let level=0;level<6;level++)add(tag+'-floor-'+level,F.surface(f.geometry,level*H.floor+.12),C.stone,24,pid);
    add(tag+'-source-roof',F.surface(f.geometry,H.wall),C.roof,24,pid);
    for(let i=1;i<ring.length;i++){
     let a=ring[i-1],c=ring[i];if(positive)[a,c]=[c,a];
     const la=local(a),lc=local(c),du=lc[0]-la[0],dv=lc[1]-la[1],horiz=Math.abs(du)>Math.abs(dv),mx=(la[0]+lc[0])/2,mv=(la[1]+lc[1])/2,len=Math.hypot(c[0]-a[0],c[1]-a[1]);
     let name='return',source=[];
     if(horiz&&mv>24){name='south';source=south;}
     else if(horiz&&mv>11&&mv<12){name='court-north';source=north.filter(([s,e])=>!stairBays.some(([a,b])=>(s+e)/2>a&&(s+e)/2<b));}
     else if(horiz&&mv<.1){name='wing-north';source=[[5.5,7.3]];}
     else if(hasWingSouth&&horiz&&mv>17&&mv<18){name='wing-south';source=[[5.5,7.3]];}
     else if(!horiz){name=mx<1?'wing-west':mx<20?(spec.barWest&&mv>17?'bar-west':'wing-east'):'east';source=name==='wing-west'?west:name==='wing-east'?((spec.wingEastFilter&&mv>=12)?[]:inner):eastRange;}
     const ax=horiz?0:1,d=horiz?du:dv,positions=source.map(([s,e])=>{const t0=(s-la[ax])/d*len,t1=(e-la[ax])/d*len,mid=(t0+t1)/2,w=Math.abs(t1-t0)*.60;return{s:Math.max(.12,mid-w/2),e:Math.min(len-.12,mid+w/2),mid,original:(s+e)/2};}).filter(q=>q.mid>0&&q.mid<len&&q.e-q.s>.4);
     facade(a,c,name,floor=>{
      let qs=positions.map(q=>({...q}));
      if(name==='wing-west')qs=qs.flatMap(q=>q.original>westStart?[{...q,e:q.s+.78,door:true},{...q,s:q.s+.88}]:[q]);
      if(floor===0&&(name==='bar-west'||(hasWingSouth&&name==='wing-south')))qs=[];
      if(name==='south'&&(!spec.southGroundDoorOnly||floor===0))for(const door of entrances.slice(0,2)){const x=(door.u-la[0])/du*len,w=spec.southGroundDoorOnly?door.width:(floor===0?door.width:1.35),s=x-w/2,e=x+w/2;qs=qs.filter(q=>q.e<s-.1||q.s>e+.1);qs.push({s,e,door:true,service:spec.hasService&&floor===0&&door.service});}
      return qs;
     });
    }
    b.local(O[0],0,O[1],R,()=>{
     group('wing-balconies',()=>{const e=hallBox[2],w=e-westStart;for(let floor=0;floor<6;floor++){const y=floor*H.floor+(floor===0?.3:.12);b.box(-.50,y-.08,(westStart+e)/2,1.18,.16,w,C.stone,24);b.box(-1.04,y+1,(westStart+e)/2,.06,.06,w,C.frame,6);for(let v=westStart;v<e+.1;v+=.7)b.box(-1.04,y+(spec.balcPostY??.52),Math.min(v,e),.05,spec.balcPostH??1,.05,C.frame,6);for(const v of[westStart,e])b.box(-.5,y+(spec.balcPostY??.52),v,1.18,spec.balcPostH??1,.06,C.wall,24);}});
     group('southwest-hall',()=>{const[u0,u1,v0,v1]=hallBox,door=entrances[2],s=door.u-door.width/2,e=door.u+door.width/2;
      b.box((u0+u1)/2,H.hall,(v0+v1)/2,u1-u0,.16,v1-v0,C.roof,24);b.box(u0,H.hall/2,(v0+v1)/2,.08,H.hall,v1-v0,C.wall,24);
      for(const[l,r]of[[u0,s],[e,u1]])b.box((l+r)/2,H.hall/2,v1,r-l,H.hall,.08,C.wall,24);
      b.box(door.u,.225,v1,door.width,.45,.08,C.stone,24);b.box(door.u,3.14,v1,door.width,.32,.08,C.wall,24);b.box(door.u,1.7,v1-.25,door.width,2.5,.05,C.door,5);
      for(const x of[s,door.u,e])b.box(x,1.7,v1-.2,.05,2.5,.08,C.frame,6);for(const y of[.45,2.95])b.box(door.u,y,v1-.2,door.width,.05,.08,C.frame,6);
      if(hallReturn==='reveal')group('reveal-returns',()=>{for(const x of[s,e])b.box(x,1.725,v1-.13,.05,2.55,.22,C.frame,24);b.box(door.u,2.9625,v1-.13,door.width,.075,.22,C.frame,24);});
     });
     if(hallReturn==='door-099')group('hall-door-returns',()=>{const q=entrances[2],back=q.v-.28,front=q.v+.04,z=(back+front)/2,d=front-back;for(const x of[q.u-q.width/2-.04,q.u+q.width/2+.04])b.box(x,1.705,z,.08,2.55,d,C.wall,24);b.box(q.u,3.01,z,q.width,.08,d,C.wall,24);b.box(q.u,q.sill-.05,z,q.width,.10,d,C.stone,24);});
     if(hallReturn==='door-100')group('hall-door-returns',()=>{const q=entrances[2],s=q.u-q.width/2,e=q.u+q.width/2,z=q.v-.14;b.box(q.u,.225,z,q.width+.09,.45,.30,C.stone,24);for(const x of[s-.015,e+.015])b.box(x,1.715,z,.06,2.55,.30,C.wall,24);b.box(q.u,2.98,z,q.width+.09,.08,.30,C.wall,24);});
     if(balconySize)group('south-upper-balconies',()=>{const[bw,bd,py,ph]=balconySize;for(const q of entrances.slice(0,2))for(let floor=1;floor<6;floor++){const y=floor*H.floor+.12,z=q.v+bd/2;b.box(q.u,y-.08,z,bw,.16,bd+.02,C.stone,24);b.box(q.u,y+1.02,q.v+bd,bw,.055,.055,C.frame,6);for(const x of[q.u-bw/2,q.u+bw/2])b.box(x,y+1.02,z,.055,.055,bd,C.frame,6);for(let j=0;j<=8;j++)b.box(q.u-bw/2+bw*j/8,y+py,q.v+bd,.045,ph,.045,C.frame,6);for(const x of[q.u-bw/2,q.u+bw/2])for(const zz of[q.v+.22,q.v+.66])b.box(x,y+py,zz,.045,ph,.045,C.frame,6);}});
     for(const q of entrances)group('entrance-'+q.name,()=>{
      const hall=q.name==='southwest-hall',d=hall?1.5:.8;
      if(spec.exactFrontSill){const rec=hall?.25:.30,rear=q.v-rec-.03,front=q.v+d+.01;b.box(q.u,q.sill/2,(rear+front)/2,q.width+.3,q.sill,front-rear,C.stone,24);}
      else b.box(q.u,q.sill/2,q.v+d/2-.02,q.width+.3,q.sill,d+.06,C.stone,24);
      for(let k=0,n=Math.round(q.sill/.15);k<n;k++){const h=.15*(n-k);b.box(q.u,h/2,q.v+d+.18+k*.36,q.width+.3,h,.37,C.stone,24);}
     });
    });
    for(const[s,e]of stairBays){facade(world(e,stairV),world(s,stairV),'north-stair',()=>[{s:.65,e:e-s-.65}]);b.local(O[0],0,O[1],R,()=>group('north-stair-sides',()=>{for(const u of[s,e])b.box(u,H.wall/2,(stairV+innerV1)/2,.08,H.wall,innerV1-stairV,C.wall,24);b.box((s+e)/2,H.wall,(stairV+innerV1)/2,e-s,.12,innerV1-stairV,C.roof,24);}));}
    if(apronId){const approach=hallApproach(Y.CAMPUS?.features.find(f=>f.properties.id===apronId));if(approach){const g=new G.Geometry();g.quad([approach.front[0][0],.025,approach.front[0][1]],[approach.edge[0][0],.12,approach.edge[0][1]],[approach.edge[1][0],.12,approach.edge[1][1]],[approach.front[1][0],.025,approach.front[1][1]]);add(tag+'-hall-road-apron',g,C.stone,7,pid);}}
    return spec.meta;
   }
   A.render=function(b,f,add){return f.properties.id===id?render(b,f,add):prev(b,f,add);};
   const exp={id,render,world,local,heights:H,entrances,stairBays};
   if(apronId)exp.hallApproach=hallApproach;
   Y['Building'+tag]=exp;
  }
  const p98=x=>12.725072+(x-407)/(1824-407)*(73.515517-12.725072),w98=y=>(y-407)/(801-407)*16.969442;
  makeDorm6({tag:'098',id:'way/986745069',O:[-391.252,492.971],R:Math.atan2(2.476,60.740),C:{...DORM_C,door:'#514c44'},
   entrances:[{name:'unit-west',u:p98(763),v:24.8076,width:2.4,sill:.3},{name:'unit-east',u:p98(1473),v:24.8025,width:2.4,sill:.3},{name:'southwest-hall',u:6.22,v:24.810,width:3.4,sill:.45}],
   stairBays:[[714,811],[1422,1521]].map(([s,e])=>[p98(s),p98(e)]),
   south:cells([407,490,568,645,722,803,881,958,1036,1117,1199,1277,1354,1431,1512,1590,1668,1745,1824].map(p98)),
   north:cells([407,490,568,645,714,811,881,958,1036,1117,1199,1277,1354,1422,1521,1590,1668,1745,1824].map(p98)),
   west:cells([407,486,564,643,721,801].map(w98)),inner:cells([407,486,564,643,686].map(y=>(y-407)/(686-407)*11.575899)),
   eastRange:[[17.60,19.20]],wingEastFilter:true,westStart:w98(486),southGroundDoorOnly:true,hallBox:[.009,12.433804,16.969442,24.810018],hallReturn:'reveal',exactFrontSill:true,stairV:10.45,innerV1:11.575899,
   meta:{strategy:'building098-v46',floors:6,heightAbout20mIn2025Tender:true,estimatedHeight:true,sourceOutline:true,lowSouthwestHall:true,southUnitEntrances:2,groundPlanEntrances:3,westWingBalconies:true,northStairProjections:2,fullFacadeVerified:false,currentRenovationVerified:false,planDate:2018}});
  const p99=x=>13.250513+(x-428)/(1736-428)*(66.829616-13.250513),w99=y=>(y-392)/(799-392)*17.047877;
  makeDorm6({tag:'099',id:'way/986745070',O:[-382.84,541.049],R:Math.atan2(2.965,53.497),C:{...DORM_C,door:'#526762',service:'#677065'},
   entrances:[{name:'electrical-room',u:p99(794.5),v:24.7756,width:1.45,sill:.3,service:true},{name:'unit-east',u:p99(1369.5),v:24.7767,width:1.85,sill:.3},{name:'southwest-hall',u:6.30,v:24.774914,width:3.4,sill:.45}],
   stairBays:[[744,846],[1318,1421]].map(([s,e])=>[p99(s),p99(e)]),
   south:cells([428,511,591,672,753,836,916,997,1083,1166,1246,1327,1412,1491,1572,1652,1736].map(p99)),
   north:cells([428,511,591,672,744,846,916,997,1083,1166,1246,1318,1421,1491,1572,1652,1736].map(p99)),
   west:cells([392,475,555,635,715,799].map(w99)),inner:cells([392,475,555,635,681].map(y=>(y-392)/(681-392)*11.398734)),
   eastRange:[[17.32,19.05]],barWest:true,hasService:true,westStart:w99(475),hallBox:[.013613,12.612314,17.047877,24.774914],hallReturn:'door-099',balconySize:[3.72,1.28,.54,1.02],stairV:10.34,innerV1:11.398734,apronId:'way/628032110',
   meta:{strategy:'building099-v46',floors:6,heightAbout20mIn2025Tender:true,estimatedHeight:true,sourceOutline:true,lowSouthwestHall:true,southUnitEntrances:1,principalPlanEntrances:2,electricalRoomDoors:1,groundPlanEntrances:3,southUpperBalconyStacks:2,southUpperBalconyLevels:5,westWingBalconies:true,northStairProjections:2,fullFacadeVerified:false,currentRenovationVerified:false,planDate:2018}});
  const p100=x=>13.050096+(x-466)/(1774-466)*(65.479741-13.050096),w100=y=>(y-367)/(774-367)*17.085689,s100V=u=>24.879829+(u-12.50015)/(65.485632-12.50015)*(24.896575-24.879829);
  makeDorm6({tag:'100',id:'way/986745071',O:[-379.808,581.909],R:Math.atan2(2.521,52.369),C:{...DORM_C,door:'#606b66'},
   entrances:[{name:'unit-west',u:p100(832),v:s100V(p100(832)),width:1.95,sill:.3},{name:'unit-east',u:p100(1407),v:s100V(p100(1407)),width:1.95,sill:.3},{name:'southwest-hall',u:6.25,v:24.879829,width:3.6,sill:.45}],
   stairBays:[[782,883],[1356,1458]].map(([s,e])=>[p100(s),p100(e)]),
   south:cells([466,550,629,708,788,875,955,1035,1120,1205,1285,1362,1452,1530,1610,1690,1774].map(p100)),
   north:cells([466,550,629,708,782,883,955,1035,1120,1205,1285,1356,1458,1530,1610,1690,1774].map(p100)),
   west:cells([367,450,531,610,690,774].map(w100)),inner:cells([367,450,531,610,657].map(y=>(y-367)/(657-367)*11.500797)),
   eastRange:[[17.4,19.15]],barWest:true,hasWingSouth:true,westStart:w100(450),balcPostY:.505,balcPostH:1.03,hallBox:[-.001541,12.50015,17.085689,24.879829],hallReturn:'door-100',balconySize:[3.60,1.18,.52,1.06],stairV:10.40,innerV1:11.500797,
   meta:{strategy:'building100-v46',floors:6,heightAbout20mIn2025Tender:true,estimatedHeight:true,sourceOutline:true,lowSouthwestHall:true,southUnitEntrances:2,principalPlanEntrances:3,electricalRoomDoors:0,groundPlanEntrances:3,southUpperBalconyStacks:2,southUpperBalconyLevels:5,westWingBalconies:true,northStairProjections:2,fullFacadeVerified:false,currentRenovationVerified:false,planDate:2018}});
 })();
})(YY);
