/* Consolidated offline zone: Core Refinements & Entry Hooks (library-cluster, details-recovery, building-cluster, details-refinements43) */
;
(function(Y){'use strict';
 const A=Y.Architecture30,F=Y.Footprints,G=Y.Geo,BK=Y.BuilderKit,CK=Y._CK,P=Y.Builder.prototype;

 // --- Library East (relation/3249649) & Hospital Canteen (relation/13059309) ---
 {const previous=A.render,ID='relation/3249649',GROUND=.12*43.5/32.5,near=(a,b)=>Math.abs(a-b)<1e-7;
  function clipEdge(poly,a,b,inside){const out=[],side=p=>(b[0]-a[0])*(p[2]-a[2])-(b[2]-a[2])*(p[0]-a[0]);for(let i=0;i<poly.length;i++){const p=poly[i],q=poly[(i+1)%poly.length],u=side(p),v=side(q),pin=inside?u>=0:u<=0,qin=inside?v>=0:v<=0;if(pin)out.push(p);if(pin!==qin){const t=u/(u-v);out.push(p.map((x,k)=>x+(q[k]-x)*t));}}return out;}
  function apron(r,m){
   const M=Y.M,g=new G.Geometry(),inv=M.inverse(m),cuts=[],points=[];
   for(let i=0;i<r.g.v.length;i+=8){const v=r.g.v.slice(i,i+8),p=M.apply(m,[...v.slice(0,3),1]),n=M.norm([inv[0]*v[3]+inv[1]*v[4]+inv[2]*v[5],inv[4]*v[3]+inv[5]*v[4]+inv[6]*v[5],inv[8]*v[3]+inv[9]*v[4]+inv[10]*v[5]]);points.push([...p.slice(0,3),...n,...v.slice(6,8)]);}
   const bb=[Math.min(...points.map(p=>p[0])),Math.min(...points.map(p=>p[2])),Math.max(...points.map(p=>p[0])),Math.max(...points.map(p=>p[2]))];
   for(const f of Y.CAMPUS.features){const p=f.properties,b=p.bounds;if(p.kind!=='road'||f.geometry.type!=='LineString'||!b||b[0]>bb[2]+p.width||b[2]<bb[0]-p.width||b[1]>bb[3]+p.width||b[3]<bb[1]-p.width)continue;const road=Y.Road717Join.clip(f,Y.Road511Join.clip(f,Y.Road748Join.clip(f,Y.StudentCenterSouth46.clipGroundRibbon(Y.Landscape42.warp(G.ribbon(f.geometry.coordinates,p.width,.12,false)))))),v=new Float32Array(road.v);for(let i=0;i<v.length;i+=24){const t=[0,8,16].map(k=>Array.from(v.slice(i+k,i+k+3)));if((t[1][0]-t[0][0])*(t[2][2]-t[0][2])-(t[1][2]-t[0][2])*(t[2][0]-t[0][0])<0)t.reverse();cuts.push(t);}}
   for(let i=0;i<points.length;i+=3){let parts=[points.slice(i,i+3)];for(const t of cuts){const next=[];for(let poly of parts){for(let k=0;k<3&&poly.length;k++){const outside=clipEdge(poly,t[k],t[(k+1)%3],false);if(outside.length>=3)next.push(outside);poly=clipEdge(poly,t[k],t[(k+1)%3],true);}}parts=next;}for(const p of parts)for(let j=1;j<p.length-1;j++)for(const v of[p[0],p[j],p[j+1]])g.vertex(v.slice(0,3),v.slice(3,6),v.slice(6,8));}
   return g;
  }
  A.render=function(b,f,add){if(f.properties.id!==ID)return previous.call(this,b,f,add);
   const adapter=Y.ArchitectureAdapter,adapt=adapter.render,extras=[];let sourceBase;
   adapter.render=function(builder,feature,method,source,options){if(method!=='libraryEast')return adapt.call(this,builder,feature,method,source,options);
    const emit=builder.e.add;let root;builder.e.add=function(key,g,m,c,p,uv){if(!root&&sourceBase&&key==='v30-box'&&c==='#b3b2a8')root=Y.M.multiply(m,Y.M.inverse(sourceBase));return emit.call(this,key,g,m,c,p,uv);};
    try{const result=adapt.call(this,builder,feature,method,source,options);if(root)for(const r of extras)emit.call(builder.e,'library57-entry-apron',apron(r,Y.M.multiply(root,r.m)),Y.M.identity(),r.c,[r.p[0],feature.properties.pickId,0,r.p[3]],r.uv);return result;}finally{builder.e.add=emit;}
   };
   const old=b.libraryEast,own=Object.prototype.hasOwnProperty.call(b,'libraryEast');
   b.libraryEast=function(p,w,d){const box=this.box,had=Object.prototype.hasOwnProperty.call(this,'box');let steps=false;
    this.box=function(x,y,z,bw,h,bd,c,...rest){
     if(near(x,0)&&near(y,.30)&&near(z,0)&&near(bw,w+1.5)&&near(h,.60)&&near(bd,d+1.5)){const side=(bw-50)/2;sourceBase=Y.M.transform([-(25+side/2),y,0],[side,h,bd],0);for(const s of[-1,1])box.call(this,s*(25+side/2),y,z,side,h,bd,c,...rest);return box.call(this,0,y,(-bd/2+23.4)/2,50,h,23.4+bd/2,c,...rest);}
     const external=(...args)=>{const emit=this.e.add;this.e.add=(key,g,m,c,p,uv)=>extras.push({key,g,m:new Float32Array(m),c,p:[...p],uv});try{return box.call(this,...args);}finally{this.e.add=emit;}};
     if(near(x,0)&&near(y,.16)&&near(z,40.7)&&near(bw,119)&&near(h,.28)&&near(bd,31)){const half=7.35,side=bw/2-half;for(const sign of[-1,1])box.call(this,sign*(half+side/2),y,z,side,h,bd,c,...rest);box.call(this,0,y,(26+56.2)/2,14.7,h,56.2-26,c,...rest);return external(0,GROUND/2,25.6,14.7,GROUND,.8,c,...rest);}
     for(let i=0;i<3;i++)if(near(x,0)&&near(y,.14+i*.17)&&near(z,17.7-i*.64)&&near(bw,14.7)&&near(h,.28)&&near(bd,1.33)){if(!steps){steps=true;for(let j=0;j<4;j++){const top=GROUND+(j+1)*(.6-GROUND)/4;box.call(this,0,top/2,25.2-(j+.5)*.45,14.7,top,.45,c,...rest);}}return;}
     return box.call(this,x,y,z,bw,h,bd,c,...rest);
    };
    try{return old.call(this,p,w,d);}finally{if(had)this.box=box;else delete this.box;}
   };
   try{return previous.call(this,b,f,add);}finally{adapter.render=adapt;if(own)b.libraryEast=old;else delete b.libraryEast;}
  };
 }
 {const previous=A.render,ID='relation/13059309';
  const arc=[[361.25,-408.129],[355.912,-408.307],[354.716,-407.807],[353.486,-406.764],[352.47,-405.676],[351.966,-404.488],[351.659,-403.477],[351.582,-401.745]],origin=[353.486,-406.764],angle=-2.390,cs=Math.cos(angle),sn=Math.sin(angle),local=BK.local(origin,angle);
  const seg=(p,a,b)=>{const dx=b[0]-a[0],dz=b[1]-a[1],t=((p[0]-a[0])*dx+(p[1]-a[1])*dz)/(dx*dx+dz*dz);return t>-.0001&&t<1.0001&&Math.abs((p[0]-a[0])*dz-(p[1]-a[1])*dx)<.002;};
  const onArc=p=>arc.slice(1).some((q,i)=>seg(p,arc[i],q));
  function withoutArc(g){const out=new G.Geometry();for(let i=0;i<g.v.length;i+=24){if([0,8,16].map(j=>[g.v[i+j],g.v[i+j+2]]).every(onArc))continue;out.v.push(...g.v.slice(i,i+24));}return out;}
  A.render=function(b,f,add){if(f.properties.id!==ID)return previous(b,f,add);
   const addBase=(k,g,...args)=>add(k,/^v30-(walls|plinth)-17-hospital$/.test(k)?withoutArc(g):g,...args);
   A.footprint(b,f,addBase,{key:'hospital',style:'modern',roof:'flat',renderFacade:(builder,e)=>onArc(e.a)&&onArc(e.c)});b.id=17;
   const path=Y.CAMPUS.features.find(q=>q.properties.pickId===699),[pa,pb]=path.geometry.coordinates,pdx=pb[0]-pa[0],pdz=pb[1]-pa[1],plen=Math.hypot(pdx,pdz),edge=[pa[0]-pdz/plen*path.properties.width/2,pa[1]+pdx/plen*path.properties.width/2],edgeAt=z=>edge[0]+pdx/pdz*(z-edge[1]),world=(u,y,v)=>[origin[0]+u*cs+v*sn,y,origin[1]-u*sn+v*cs];
   const approach=[world(-2.5,.03,1.25),world(2.5,.03,1.25),[edgeAt(-413),.12,-413],[edgeAt(-418),.12,-418]].reverse(),paving=new G.Geometry();
   paving.quad(...approach);const low=approach.map(q=>[q[0],.01,q[2]]);for(let i=0;i<4;i++){const j=(i+1)%4;paving.quad(low[i],low[j],approach[j],approach[i]);}paving.quad(...low.slice().reverse());
   add('hospital17-entrance-approach',paving,'#cbc7b7',7,17);
   const box=(key,...a)=>b.mesh(key,b.geo(key,G.box),...a),glass=new G.Geometry(),lower=.03,top=f.properties.height,doorHalf=2.43,doorTop=3.02;
   for(let i=1;i<arc.length;i++){const a=arc[i-1],q=arc[i],ua=local(a)[0],uq=local(q)[0],cuts=[0,1];for(const u of[-doorHalf,doorHalf]){const t=(u-ua)/(uq-ua);if(t>0&&t<1)cuts.push(t);}cuts.sort((a,b)=>a-b);
    for(let j=1;j<cuts.length;j++){const p=t=>[a[0]+(q[0]-a[0])*t,a[1]+(q[1]-a[1])*t],l=p(cuts[j-1]),r=p(cuts[j]),inDoor=Math.abs(local(p((cuts[j-1]+cuts[j])/2))[0])<doorHalf;glass.quad([l[0],inDoor?doorTop:lower,l[1]],[r[0],inDoor?doorTop:lower,r[1]],[r[0],top,r[1]],[l[0],top,l[1]]);}
    const dx=q[0]-a[0],dz=q[1]-a[1],len=Math.hypot(dx,dz),r=-Math.atan2(dz,dx),n=Math.ceil(len/.8);
    for(let j=0;j<n;j++){const t=j/n,x=a[0]+dx*t,z=a[1]+dz*t,lo=Math.abs(local([x,z])[0])<doorHalf?doorTop:lower;b.local(x,0,z,r,()=>box('hospital17-curve-mullion',0,(lo+top)/2,.035,.055,top-lo,.07,'#bbc0b8',29));}
    for(const y of[3.2,6.4,10.1,13.5,17.5])b.local((a[0]+q[0])/2,0,(a[1]+q[1])/2,r,()=>box('hospital17-curve-transom',0,y,.035,len,.065,.07,'#bbc0b8',29));
   }
   add('hospital17-registered-curve-glass',glass,'#637572',28,17);
   b.local(origin[0],0,origin[1],angle,()=>{
    const rearAt=u=>{for(let i=1;i<arc.length;i++){const a=local(arc[i-1]),q=local(arc[i]);if((u-a[0])*(u-q[0])<=0){const t=(u-a[0])/(q[0]-a[0]);return a[1]+(q[1]-a[1])*t;}}throw Error('door jamb outside registered curve');};
    const left=rearAt(-doorHalf),right=rearAt(doorHalf),front=1.25,back=Math.min(left,right)-.08,canopyFront=u=>1.67+Math.sqrt(81-u*u)-9;
    box('hospital17-vestibule-floor',0,.015,(front+back)/2,5.0,.03,front-back,'#afb5a9',10);
    function curvedPlate(key,half,lo,hi,outset,col,mat){const g=new G.Geometry(),count=24;for(let i=0;i<count;i++){const x=-half+2*half*i/count,q=-half+2*half*(i+1)/count,az=canopyFront(x)+outset,bz=canopyFront(q)+outset,ar=rearAt(x)-.12,br=rearAt(q)-.12;g.quad([x,hi,az],[q,hi,bz],[q,hi,br],[x,hi,ar]);g.quad([x,lo,ar],[q,lo,br],[q,lo,bz],[x,lo,az]);g.quad([x,lo,az],[q,lo,bz],[q,hi,bz],[x,hi,az]);g.quad([q,lo,br],[x,lo,ar],[x,hi,ar],[q,hi,br]);if(i===0)g.quad([x,lo,ar],[x,lo,az],[x,hi,az],[x,hi,ar]);if(i===count-1)g.quad([q,lo,bz],[q,lo,br],[q,hi,br],[q,hi,bz]);}b.mesh(key,g,0,0,0,1,1,1,col,mat);}
    curvedPlate('hospital17-canopy',2.775,3.01,3.43,0,'#d3d3c8',24);curvedPlate('hospital17-canopy-glass-cap',2.85,3.43,3.49,.06,'#6f8176',28);
    CK.group(b,'hospital17-','canopy-trim',()=>{for(let i=0;i<24;i++){const a=-2.775+5.55*i/24,q=-2.775+5.55*(i+1)/24;for(const y of[3.035,3.415])b.beam([a,y,canopyFront(a)+.015],[q,y,canopyFront(q)+.015],.045,'#b8c0b8',29);}});
    for(const side of[-1,1]){const rear=side<0?left:right;box('hospital17-vestibule-side',side*doorHalf,1.525,(front+rear)/2,.055,2.99,front-rear,'#748781',28);for(const z of[front,rear])box('hospital17-vestibule-post',side*doorHalf,1.525,z,.075,2.99,.075,'#b8c0b8',29);}
    for(let i=0;i<4;i++){const w=4.86/4,x=-4.86/2+(i+.5)*w;box('hospital17-door-leaf',x,1.405,front,w-.045,2.75,.055,'#748781',28);for(const d of[-1,1])box('hospital17-door-stile',x+d*(w-.045)/2,1.405,front+.04,.055,2.75,.065,'#c3c8bf',29);for(const y of[.05,1.02,2.78])box('hospital17-door-rail',x,y,front+.04,w,.06,.065,'#c3c8bf',29);box('hospital17-door-handle',x+(i%2===0?.43:-.43),1.32,front+.105,.035,.42,.045,'#d3d6cd',29);}
    box('hospital17-vestibule-front-transom',0,2.90,front,4.86,.23,.055,'#748781',28);b.econCaption('成府园食堂',0,4.0,.82,5.0,.64,'hospital17-canteen-title','#d3c9b9',.6);
   });
   return{id:ID,strategy:'hospital-canteen',entryOnly:true,entryRegistered:true,doorLeaves:4,dimensionsMeasured:false};
  };
  Y.Hospital17Entry={arc,origin,angle,local};
  const feature=Y.CAMPUS.features.find(f=>f.properties.id===ID);if(feature){feature.properties.frontAngle46=angle;feature.properties.frontElevation46=.20;feature.properties.frontObservation46={target:[353.281159,2.3,-406.983181],bounds:[350.174737,0,-410.025074,356.387581,4.6,-403.941288],yaw:angle,elevation:.20};}
 }

 // --- Builder prototype recovery entries (v32) ---
 P.guanghuaMotto32=function(){this.noPlant(0,0,8,2);this.box(0,.02,0,7.2,.36,.84,'#62665f',24);this.box(0,.91,0,7,1.52,.42,'#292e2b',9);this.econCaption('团结  博采  实践  创新',0,.99,.213,6.35,.75,'v32-gsm-gold','#cfad51',.8);};
 P.gsmEntry32=function(){const n=16,front=x=>1.0+1.45*Math.cos(x/14*Math.PI);
  for(let i=0;i<n;i++){const a=-7+i*14/n,c=a+14/n,z1=front(a),z2=front(c),angle=-Math.atan2(z2-z1,c-a),w=Math.hypot(c-a,z2-z1);
   this.local((a+c)/2,0,(z1+z2)/2,angle,()=>{this.box(0,2.8,0,w,5.2,.065,'#83a29d',28);this.box(-w/2,2.8,.075,.065,5.2,.06,'#c5d0ca',29);for(const y of[.3,2.6,5.15])this.box(0,y,.075,w,.065,.06,'#c5d0ca',29);this.box(0,5.45,.015,w,.40,.16,'#606965',29);this.box(0,5.78,.44,w+.025,.09,1.14,'#a6bdb3',28);this.box(0,5.73,.44,.05,.05,1.14,'#d1d9cf',29);if(i>=7&&i<=10){this.box(w*.34,1.35,.17,.035,.55,.06,'#d6ddd4',29);this.box(0,.27,.72,w,.1,1.5,'#b8bcae',24);}});
  }
 };
 P.economicsMarker32=function(){const g=this.geo('v32-economics-slab',()=>{const q=new G.Geometry(),a=[[-2.75,.08,-.34],[2.75,.08,-.34],[2.75,.08,.34],[-2.75,.08,.34]],b=[[-2.27,1.95,-.31],[2.25,1.95,-.31],[2.25,1.95,.28],[-2.27,1.95,.28]];q.quad(...a);q.quad(b[3],b[2],b[1],b[0]);for(let i=0;i<4;i++)q.quad(a[i],b[i],b[(i+1)%4],a[(i+1)%4]);return q;});
  this.mesh('v32-economics-slab',g,0,.09,0,1,1,1,'#b8ac95',24,.5);this.box(0,.09,0,5.7,.18,1.05,'#858b80',24);this.econCaption('经济学院',.46,1.28,.313,3.22,.75,'v32-econ-name','#d3a339',.7);this.econCaption('School of Economics',.45,.70,.335,3.22,.35,'v32-econ-en','#b68d35',.7);
 };
 P.canteenEntry32=function(){
  for(let i=0;i<12;i++){const a=-.72+i*.12,x=Math.sin(a)*6,z=Math.cos(a)*6-5.4;this.local(x,0,z,-a,()=>{this.box(0,3.9,0,.73,7.1,.12,'#637572',28);this.box(-.35,3.9,.07,.06,7.1,.07,'#c4c8c2',29);for(const y of[1.5,3.2,5.1,7.25])this.box(0,y,.08,.73,.07,.07,'#bbc0b8',29);});}
  this.box(0,3.2,1.07,5.1,.43,1.2,'#d3d3c8',24);this.box(0,3.47,1.07,5.5,.08,1.3,'#6f8176',28);
  for(const x of[-2.43,2.43])this.box(x,1.53,1.59,.09,3.05,.09,'#b8c0b8',29);
  for(const x of[-.63,.63]){this.box(x,1.35,1.62,1.22,2.7,.055,'#748781',28);for(const dx of[-.59,.59])this.box(x+dx,1.35,1.66,.06,2.7,.045,'#c3c8bf',29);this.box(x+(x<0?.43:-.43),1.2,1.75,.04,.5,.07,'#d3d6cd',29);}
  this.econCaption('成府园食堂',0,4.16,.9,4.9,.64,'v32-canteen-title','#d3c9b9',.6);
 };

 // --- Sports32 ---
 {const layouts={'way/880624094':{type:'basketball',cols:8,rows:1},'way/226703020':{type:'basketball',cols:4,rows:1},'way/226702940':{type:'tennis',cols:5,rows:1},'way/531129100':{type:'volleyball',cols:4,rows:2},'way/880624092':{type:'volleyball',cols:4,rows:1},'way/880624093':{type:'football',cols:1,rows:3}};
  function runningTrack(b,f){const fr=Y.ArchitectureAdapter.frame(f.geometry),long=Math.max(fr.w,fr.d),short=Math.min(fr.w,fr.d),rot=fr.r+(fr.w>fr.d?Math.PI/2:0),radius=short*.41,straight=Math.max(0,long*.48-radius);
   const capsule=(r,c)=>{const p=[];for(let i=0;i<=64;i++){const a=i*Math.PI/64;p.push([Math.cos(a)*r,c+Math.sin(a)*r]);}for(let i=0;i<=64;i++){const a=Math.PI+i*Math.PI/64;p.push([Math.cos(a)*r,-c+Math.sin(a)*r]);}p.push(p[0]);return p;};
   b.id=f.properties.pickId;b.local(fr.centre[0],0,fr.centre[1],rot,()=>{
    let scale=1;for(let n=0;n<30;n++){if(capsule(radius*scale,straight*scale).every(p=>{const q=b.world([p[0],0,p[1]]);return F.inside([q[0],q[2]],f.geometry);}))break;scale*=.985;}
    const outer=radius*scale,c=straight*scale,lane=Math.min(1.22,outer*.028),inner=outer-8*lane;
    b.mesh('track40-infield',F.surface({type:'Polygon',coordinates:[capsule(inner,c)]},.18),0,0,0,1,1,1,'#88a58a',7);
    const lines=new G.Geometry();for(let i=0;i<=8;i++)for(const v of G.ribbon(capsule(inner+i*lane,c),.10,.235,false).v)lines.v.push(v);for(const v of G.ribbon([[inner,c*.55],[outer,c*.55]],.12,.237,false).v)lines.v.push(v);
    b.mesh('track40-lanes',lines,0,0,0,1,1,1,'#ece9d9',10);
   });return true;
  }
  function tennisNet177(b,w){const half=(w+1)/2,bottom=.247,top=x=>1.12+.12*(x/half)**2,make=(key,fn)=>b.geo(key+'-'+w.toFixed(4),fn);
   const wire=(g,a,c,width,depth)=>{const dy=c[1]-a[1],dx=c[0]-a[0],len=Math.hypot(dx,dy),ux=dx/len,uy=dy/len,raw=G.box().v;for(let j=0;j<raw.length;j+=8){const x=raw[j]*width,y=raw[j+1]*len,z=raw[j+2]*depth,nx=raw[j+3],ny=raw[j+4];g.v.push((a[0]+c[0])/2+x*uy+y*ux,(a[1]+c[1])/2-x*ux+y*uy,z,nx*uy+ny*ux,-nx*ux+ny*uy,raw[j+5],raw[j+6],raw[j+7]);}};
   const grid=make('tennis50-net177-grid',()=>{const g=new G.Geometry(),n=Math.ceil(2*half/.045);for(let j=0;j<=n;j++){const x=-half+2*half*j/n;wire(g,[x,bottom],[x,top(x)-.024],.003,.003);}for(let y=bottom;y<1.24-.0275;y+=.045){const min=1.12-.0275;if(y<=min)wire(g,[-half,y],[half,y],.003,.003);else{const x=half*Math.sqrt((y-min)/.12);if(half-x>.001){wire(g,[-half,y],[-x,y],.003,.003);wire(g,[x,y],[half,y],.003,.003);}}}return g;});
   const band=make('tennis50-net177-band',()=>{const g=new G.Geometry(),N=48;for(let j=0;j<N;j++){const a=-half+2*half*j/N,c=-half+2*half*(j+1)/N,ya=top(a),yc=top(c),h=.0275,z=.008,A2=[a,ya-h,-z],B2=[c,yc-h,-z],C2=[c,yc+h,-z],D2=[a,ya+h,-z],E2=[a,ya-h,z],F2=[c,yc-h,z],H2=[a,ya+h,z],I2=[c,yc+h,z];g.quad(A2,D2,C2,B2);g.quad(E2,F2,I2,H2);g.quad(D2,H2,I2,C2);g.quad(A2,B2,F2,E2);if(!j)g.quad(A2,E2,H2,D2);if(j===N-1)g.quad(B2,C2,I2,F2);}return g;});
   const strap=make('tennis50-net177-strap',()=>{const g=new G.Geometry();for(const z of[-.011,.011]){const raw=G.box().v;for(let j=0;j<raw.length;j+=8)g.v.push(raw[j]*.045,.6875+raw[j+1]*.921,z+raw[j+2]*.006,...raw.slice(j+3,j+8));}const raw=G.box().v;for(let j=0;j<raw.length;j+=8)g.v.push(raw[j]*.045,1.148+raw[j+1]*.006,raw[j+2]*.028,...raw.slice(j+3,j+8));return g;});
   for(const s of[-1,1])b.box(s*half,(1.26+.198)/2,0,.08,1.26-.198,.08,'#6b8177',29);
   b.mesh('tennis50-net177-grid',grid,0,0,0,1,1,1,'#343c37',29);b.mesh('tennis50-net177-band',band,0,0,0,1,1,1,'#e2e0d2',22);b.mesh('tennis50-net177-strap',strap,0,0,0,1,1,1,'#e2e0d2',22);
  }
  function render(b,f){if(Y.Refinements41?.sport(b,f))return true;if(f.properties.id==='way/783033430')return runningTrack(b,f);const cfg=layouts[f.properties.id];if(!cfg)return false;const fr=Y.ArchitectureAdapter.frame(f.geometry),cw=(fr.w-2)/cfg.cols,cd=(fr.d-2)/cfg.rows,id=f.properties.pickId;
   b.id=id;b.local(fr.centre[0],0,fr.centre[1],fr.r,()=>{
    for(let row=0;row<cfg.rows;row++)for(let col=0;col<cfg.cols;col++)b.local((col-(cfg.cols-1)/2)*cw,0,(row-(cfg.rows-1)/2)*cd,0,()=>{
     const basketball=cfg.type==='basketball',volley=cfg.type==='volleyball',tennis=cfg.type==='tennis',w=Math.min(cw-2,basketball?15:volley?9:tennis?10.97:34),d=Math.min(cd-3,basketball?28:volley?18:tennis?23.77:20);
     b.box(0,.215,0,w,.024,d,basketball?'#bc8b78':volley?'#c69b87':tennis?'#a88473':'#799b75',f.properties.id==='way/226702940'?21:7);
     const lineGeometry=new G.Geometry(),line=points=>{for(const v of G.ribbon(points,.095,.245,false).v)lineGeometry.v.push(v);},circle=(cx,cz,r,a0=0,a1=Math.PI*2)=>line(Array.from({length:41},(_,i)=>[cx+Math.cos(a0+(a1-a0)*i/40)*r,cz+Math.sin(a0+(a1-a0)*i/40)*r]));
     line([[-w/2,-d/2],[w/2,-d/2],[w/2,d/2],[-w/2,d/2],[-w/2,-d/2]]);if(f.properties.id!=='way/226702940')line(cfg.type==='football'?[[0,-d/2],[0,d/2]]:[[-w/2,0],[w/2,0]]);
     if(f.properties.id==='way/226702940')for(const side of[-1,1]){const offset=side<0?0:96,a=lineGeometry.v.slice(offset,offset+3),c=lineGeometry.v.slice(offset+8,offset+11),edge=x=>a[2]+(c[2]-a[2])*(x-a[0])/(c[0]-a[0]),left=[-.025,.245,edge(-.025)],right=[.025,.245,edge(.025)],corners=[left,right,[.025,.245,right[2]-side*.10],[-.025,.245,left[2]-side*.10]];if(side<0)corners.reverse();lineGeometry.quad(...corners,[0,1,0]);}
     if(basketball){circle(0,0,1.8);for(const s of[-1,1]){const end=s*d/2,free=end-s*5.8;line([[-2.45,end],[-2.45,free],[2.45,free],[2.45,end]]);circle(0,free,1.8);const arc=[];for(let j=0;j<=32;j++){const a=j/32*Math.PI;arc.push([Math.cos(a)*6.2,end-s*(1.6+Math.sin(a)*6.2)]);}line(arc);b.box(0,1.45,end-s*.15,.17,2.9,.17,'#587e73',29);b.beam([0,2.8,end-s*.15],[0,3.2,end-s*1.3],.065,'#779289',29);b.box(0,3.47,end-s*1.3,1.8,1.05,.07,'#d9e0d5',29);const hoop=[];for(let j=0;j<=16;j++)hoop.push([Math.cos(j*Math.PI/8)*.23,3.05,end-s*1.7+Math.sin(j*Math.PI/8)*.23]);for(let j=1;j<hoop.length;j++)b.beam(hoop[j-1],hoop[j],.025,'#be785a',29);}}
     else if(volley||tennis){if(volley)for(const s of[-1,1])line([[-w/2,s*3],[w/2,s*3]]);else{for(const s of[-1,1]){line([[-4.115,s*6.4],[4.115,s*6.4]]);line([[s*4.115,-d/2],[s*4.115,d/2]]);}line([[0,-6.4],[0,6.4]]);}if(f.properties.id==='way/226702940')tennisNet177(b,w);else{const h=volley?2.43:1.02,nw=w+1;for(const s of[-1,1]){if(id===198||id===287)b.box(s*nw/2,(h+.24+.198)/2,0,.08,h+.24-.198,.08,'#6b8177',29);else b.box(s*nw/2,h/2+.24,0,.08,h,.08,'#6b8177',29);}for(let y=volley?h-.9:.2;y<=h+.01;y+=.18)b.beam([-nw/2,y+.24,0],[nw/2,y+.24,0],.013,'#69776e',29);for(let q=-nw/2;q<=nw/2;q+=.35)b.beam([q,volley?h-.66:.44,0],[q,h+.24,0],.009,'#728078',29);b.beam([-nw/2,h+.24,0],[nw/2,h+.24,0],.035,'#e2e0d2',29);}}
     else{circle(0,0,2.2);for(const s of[-1,1]){const end=s*w/2;line([[end,-5],[end-s*5,-5],[end-s*5,5],[end,5]]);for(const zz of[-1.5,1.5])b.beam([end,.25,zz],[end,2.15,zz],.045,'#e2e2d5',29);b.beam([end,2.15,-1.5],[end,2.15,1.5],.045,'#e2e2d5',29);}}
     b.mesh('court32-lines-'+id,lineGeometry,0,0,0,1,1,1,'#f0eedb',10);
    });
   });return true;
  }
  const volleySouth=Y.CAMPUS?.features?.find(f=>f.properties?.id==='way/880624092');if(volleySouth){const p=volleySouth.properties;p.label=p.displayName=p.name='五四东侧排球场';}
  Y.Sports32={render,layouts};
 }

 // --- Science Two & Yingjie (v35) ---
 {const previous=A.render,two=Y.CAMPUS.features.find(f=>f.properties.id==='relation/14962081'),link=Y.CAMPUS.features.find(f=>f.properties.id==='relation/14962080');
  const southPiece=F.polygons(Y.SCIENCE_LINK35.geometry).find(p=>p[0].every(q=>q[0]>390&&q[1]>300)),sourceFrame=Y.ArchitectureAdapter.frame(two.geometry,0),eq=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1])<1e-6;
  const sourcePolygon=F.polygons(two.geometry)[0],ring=sourcePolygon[0],extension=southPiece[0].slice(0,-1);let unionRing=null;
  for(let i=0;i<ring.length-1;i++){const a=extension.findIndex(p=>eq(p,ring[i])),c=extension.findIndex(p=>eq(p,ring[i+1]));if(a<0||c<0)continue;const direction=(a+1)%extension.length===c?-1:1,path=[];let k=a;while(k!==c){path.push(extension[k]);k=(k+direction+extension.length)%extension.length;}unionRing=[...ring.slice(0,i),...path,...ring.slice(i+1)];break;}
  if(!unionRing)throw Error('Science Two southern source edge changed: re-register before rendering');
  const setPlan=(f,geometry)=>{const points=F.flat(geometry.coordinates),p=f.properties;p.scienceVisual46={originalGeometry:f.geometry,sourceFrame:f===two?sourceFrame:undefined,scope:'Science Two south stepped-wing reassignment; original OSM retained separately.'};f.geometry=geometry;p.bounds=[Math.min(...points.map(q=>q[0])),Math.min(...points.map(q=>q[1])),Math.max(...points.map(q=>q[0])),Math.max(...points.map(q=>q[1]))];p.centre=[(p.bounds[0]+p.bounds[2])/2,(p.bounds[1]+p.bounds[3])/2];const fr=Y.ArchitectureAdapter.frame(geometry,0);p.envelopeMetres=[fr.w,fr.d].map(v=>Math.round(v*10)/10);};
  setPlan(two,{type:'Polygon',coordinates:[unionRing,...sourcePolygon.slice(1)]});setPlan(link,{type:'MultiPolygon',coordinates:F.polygons(Y.SCIENCE_LINK35.geometry).filter(p=>p!==southPiece)});
  function steppedWing(b){const c=Math.cos(sourceFrame.r),s=Math.sin(sourceFrame.r),local=p=>{const x=p[0]-sourceFrame.centre[0],z=p[1]-sourceFrame.centre[1];return[c*x-s*z,s*x+c*z];};
   const ext=southPiece[0].map(local),north=ext.slice(0,-1).sort((a,b)=>a[1]-b[1]).slice(0,2).sort((a,b)=>a[0]-b[0]),left=north[0][0],right=north[1][0],back=31.5;
   const ne=ext.findIndex(p=>eq(p,north[1])),nw=ext.findIndex(p=>eq(p,north[0])),loop=ext.slice(0,-1),outer=[[left,back],[right,back]];let ix=ne;const direction=(ne+1)%loop.length===nw?-1:1;while(true){outer.push(loop[ix]);if(ix===nw)break;ix=(ix+direction+loop.length)%loop.length;}outer.push(outer[0]);
   const base={type:'Polygon',coordinates:[outer]},end=Math.max(...ext.map(p=>p[1])),first=Math.max(...north.map(p=>p[1])),tiers=Array.from({length:5},(_,i)=>({front:first+(end-first)*i/4,height:18-3.4*i})),clip=(lo,hi)=>A.clipGeometry(base,[-1000,lo,1000,hi]),height=z=>tiers.find(t=>z<=t.front+1e-7)?.height||tiers[4].height,mesh=(key,g,col,mat=24)=>b.mesh('science2-'+key,g,0,0,0,1,1,1,col,mat),body=new G.Geometry(),entryX=(left+right)/2,entryHalf=3.25,entryTop=3.95,entryBack=end-1.25;
   for(let i=1;i<outer.length;i++){const a=outer[i-1],q=outer[i],cuts=[0,1];if(Math.abs(q[1]-a[1])>1e-8)for(const t of tiers){const u=(t.front-a[1])/(q[1]-a[1]);if(u>1e-7&&u<1-1e-7)cuts.push(u);}cuts.sort((a,b)=>a-b);
    for(let j=1;j<cuts.length;j++){const p0=a.map((v,k)=>v+(q[k]-v)*cuts[j-1]),p1=a.map((v,k)=>v+(q[k]-v)*cuts[j]),h=height((p0[1]+p1[1])/2);if(Math.min(p0[1],p1[1])>end-.20&&Math.abs(p1[0]-p0[0])>1){const ts=[0,1];for(const x of[entryX-entryHalf,entryX+entryHalf]){const u=(x-p0[0])/(p1[0]-p0[0]);if(u>0&&u<1)ts.push(u);}ts.sort((a,b)=>a-b);for(let k=1;k<ts.length;k++){const aa=p0.map((v,n)=>v+(p1[n]-v)*ts[k-1]),bb=p0.map((v,n)=>v+(p1[n]-v)*ts[k]),inside=Math.abs((aa[0]+bb[0])/2-entryX)<entryHalf-1e-6,lo=inside?entryTop:0;body.quad([bb[0],lo,bb[1]],[aa[0],lo,aa[1]],[aa[0],h,aa[1]],[bb[0],h,bb[1]]);}}else body.quad([p1[0],0,p1[1]],[p0[0],0,p0[1]],[p0[0],h,p0[1]],[p1[0],h,p1[1]]);}
   }
   function section(z){const xs=[];for(let i=1;i<outer.length;i++){const a=outer[i-1],p=outer[i];if(Math.abs(p[1]-a[1])<1e-8)continue;const t=(z-a[1])/(p[1]-a[1]);if(t>=-1e-7&&t<=1+1e-7)xs.push(a[0]+(p[0]-a[0])*t);}return[Math.min(...xs),Math.max(...xs)];}
   for(let i=0;i<tiers.length;i++){const t=tiers[i],start=i?tiers[i-1].front:back,part=clip(start,t.front);body.v.push(...F.surface(part,t.height).v);if(i<4){const[l,r]=section(t.front);body.quad([l,tiers[i+1].height,t.front],[r,tiers[i+1].height,t.front],[r,t.height,t.front],[l,t.height,t.front]);}const z=t.front-.09,[l,r]=section(z),run=Math.min(1.15,(t.front-start)*.65),top=t.height+.86,low=t.height+.14;mesh('step-apron-'+i,new G.Geometry().quad([l-.15,low,z+.16],[r+.15,low,z+.16],[r+.15,top,z-run],[l-.15,top,z-run]),'#696168',2);b.s19box('science2-step-fascia',(l+r)/2,low-.12,z+.13,r-l+.52,.28,.24,'#e8e9df',24,1.85);for(const x of[l-.10,r+.10]){const cheek=new G.Geometry(),w=.22;cheek.quad([x-w/2,t.height,z-run],[x+w/2,t.height,z-run],[x+w/2,top+.24,z-run],[x-w/2,top+.24,z-run]);for(const side of[-1,1]){const p=[[x+side*w/2,t.height,z+.24],[x+side*w/2,t.height,z-run],[x+side*w/2,top+.24,z-run],[x+side*w/2,low+.24,z+.24]];if(side<0)p.reverse();cheek.quad(...p);}mesh('step-cheek-'+i+'-'+x,cheek,'#e5e5dc');}for(let x=l+.25;x<r;x+=.28)b.beam([x,low+.025,z+.16],[x,top+.025,z-run],.025,'#8b8287',29,2.27);if(i<4)for(let j=0;j<4;j++)b.s19Window(l+(j+.5)*(r-l)/4,t.height-1.54,t.front+.045,Math.min(3.6,(r-l)/4*.83),2.04);}
   mesh('continuous-step-body',body,'#e5e5dc');
   for(let j=0;j<5;j++){const y=2.02+3.4*j,z1=tiers[4-j].front-.35,z0=back+.28;if(z1<=z0)continue;for(const side of[-1,1])b.local(side<0?left-.045:right+.045,y,(z0+z1)/2,side*Math.PI/2,()=>{const len=z1-z0;b.s19Window(0,0,0,len,2.02);for(let u=-len/2+1.45;u<len/2;u+=1.45)b.s19box('science2-side-mullion',u,0,.10,.075,2.12,.14,'#b2c3bf',29,.76);});}
   const doorX=(left+right)/2,doorZ=end+.055,ebox=(name,x,y,z,w,h,d,c,mat=24)=>b.s19box('science2-entry299-'+name,doorX+x,y,z,w,h,d,c,mat),sill=.195,top=3.65,split=2.80,bronze='#786143',glass='#91aaa4',front=end+.52;
   for(const side of[-1,1])ebox('jamb',side*3.35,entryTop/2,(front+entryBack)/2,.20,entryTop,front-entryBack,'#e5e5dc');
   ebox('floor',0,sill/2,(front+entryBack)/2,6.7,sill,front-entryBack,'#959c98',24);ebox('soffit',0,3.94,(front+entryBack)/2,6.7,.20,front-entryBack,'#e7e8df');
   for(let i=0;i<=6;i++)ebox('coffer-long',-3.15+i*1.05,3.785,(front+entryBack)/2,.10,.11,front-entryBack,'#d9ddd4');for(let i=0;i<=2;i++)ebox('coffer-cross',0,3.785,entryBack+i*(front-entryBack)/2,6.4,.11,.10,'#d9ddd4');
   const edges=[-2.9,-1.6,-.8,0,.8,1.6,2.9],rail=.065;
   for(let i=0;i<6;i++){const l=edges[i],r=edges[i+1],w=r-l;ebox(i===0||i===5?'fixed-glass':'leaf-glass',(l+r)/2,(sill+split)/2,entryBack,w-rail,split-sill-rail,.035,glass,5);ebox('transom-glass',(l+r)/2,(split+top)/2,entryBack,w-rail,top-split-rail,.035,glass,5);}
   for(const x of edges)ebox('bronze-vertical',x,(sill+top)/2,entryBack+.025,rail,top-sill,.09,bronze,29);for(const y of[sill+rail/2,split,top-rail/2])ebox('bronze-horizontal',0,y,entryBack+.025,5.865,rail,.09,bronze,29);
   for(const side of[-1,1])ebox('rear-side',side*3.085,(sill+entryTop)/2,entryBack,.37,entryTop-sill,.12,'#e5e5dc');ebox('rear-header',0,(top+entryTop)/2,entryBack,5.865,entryTop-top,.12,'#e5e5dc');
   const entryAdd=b.e.add;b.e.add=function(){};try{b.lettering('理科二号楼',doorX,3.74,doorZ,8,.48,0,'#4b514a');}finally{b.e.add=entryAdd;}
   for(const x of[left+2.1,right-2.1])b.s19Window(x,2.0,end+.025,2.9,2.05);b.solid((left+right)/2,(back+end)/2,right-left,end-back);
   return{base,tiers,sourceProjection:southPiece,door:[doorX,2,doorZ],heightBasis:'Five eave bands from complete laboratory photograph; heights/intermediate setbacks fitted, not surveyed.'};
  }
  function science(b){const wing=(x,z,w,d,h,levels,roof=true)=>b.local(x,0,z,0,()=>{b.s19Wall(w,d,h,levels,Math.max(3,Math.round(w/4.1)));if(roof)b.s19Roof(w,d,h+.45,6.2,Math.max(3,Math.round(w/4.1)),1.35);});wing(0,-25.3,43,14,22.2,5);b.local(-24,0,-1.5,Math.PI/2,()=>{b.s19Wall(45,10.8,22.2,5,11);b.s19Roof(45,10.8,22.65,6.2,11,.8);});wing(-1,22,43,19,22.2,6);wing(22.10,-.575,15.40,55.15,22.2,5,false);b.s19box('science2-east-deck',22.10,22.32,-.575,15.40,.24,55.15,'#aeb6b0',10,1.4);return steppedWing(b);}
  A.render=function(b,f,add){const type=f.properties.architecture?.strategy;if(f.properties.id==='relation/14962080'){const g=Y.SCIENCE_LINK35.geometry;for(const[bb,h,n,key]of[[[-1000,-1000,1000,235],11.55,3,'north'],[[-1000,235,1000,265],11.55,3,'crosslink'],[[-1000,265,390,1000],1,1,'south-plinth']]){const part=A.clipGeometry(g,bb);if(Y.Footprints.polygons(part).length)A.footprint(b,{...f,geometry:part},add,{height:h,floors:n,style:'science',roof:'flat',key:'science-link35-'+key});}const old=[b.origin,b.rotation,b.id,b.anim];b.origin=[358.5,.15,285.8];b.rotation=Math.PI/2+.0482;b.id=f.properties.pickId;b.anim=0;try{b.s19Wall(40,11.2,22.2,5,10);b.s19Roof(40,11.2,22.65,6.2,10,1.0);}finally{[b.origin,b.rotation,b.id,b.anim]=old;}return{id:f.properties.id,strategy:'science-link35-difference',sourceArea:Y.SCIENCE_LINK35.originalArea,renderArea:Y.SCIENCE_LINK35.renderArea-Math.abs(F.area(southPiece[0]))};}
   if(!['science2','yingjie'].includes(type)||(type==='science2'&&f!==two))return previous(b,f,add);
   const fr=type==='science2'?sourceFrame:Y.ArchitectureAdapter.frame(f.geometry,0),old=[b.origin,b.rotation,b.id,b.anim];b.origin=[fr.centre[0],.15,fr.centre[1]];b.rotation=fr.r;b.id=f.properties.pickId;b.anim=0;let stepped;
   try{if(type==='science2')stepped=science(b);else b.yingjieConference({},47,35);}finally{[b.origin,b.rotation,b.id,b.anim]=old;}
   const result={id:f.properties.id,strategy:type+'-native35',frame:fr,scale:[1,1,1],sourceOutline:false,limits:'分楼翼拟合；立面朝向、楼翼深度和未见背面未实测。'};if(stepped)result.steppedWing=stepped;return result;
  };
  for(const f of Y.CAMPUS.features){const p=f.properties,t=p.architecture?.strategy;if(t==='science2')p.architecture.summary='南侧主翼的六排窗托起大坡屋顶，东南端五道短坡檐逐级降低，入口朝南。';if(t==='yingjie')p.architecture.summary='重做低层入口、整段坡屋面和前场；与理一、理二分别建模。';if(t==='science2')p.scopeNote='楼高、各级退距和檐口宽度为照片拟合；未见的背面细部仍待核实。';if(t==='yingjie')p.scopeNote='平面点位沿用公开地图；楼翼深度、立面朝向与未见背面仍为照片拟合。';}
 }

 // --- Refinements41 ---
 {function teacher(b,f,add){const p=f.properties;if(!['way/1075644760','way/1075644761'].includes(p.id))return false;const h=p.id==='way/1075644760'?6.8:3.8;b.id=p.pickId;
   add('teacher41-plinth-'+p.pickId,F.walls(f.geometry,-.35,.18),'#a4a59b',21,p.pickId);add('teacher41-walls-'+p.pickId,F.walls(f.geometry,.15,h),'#d2cec1',24,p.pickId);add('teacher41-roof-'+p.pickId,F.surface(f.geometry,h+.18),'#828c88',22,p.pickId);
   for(const ring of F.polygons(f.geometry).flat())for(let i=1;i<ring.length;i++){const a=ring[i-1],c=ring[i],len=Math.hypot(c[0]-a[0],c[1]-a[1]),ux=(c[0]-a[0])/len,uz=(c[1]-a[1])/len,n=F.area(ring)>0?1:-1,nx=uz*n,nz=-ux*n;
    b.beam([a[0],h+.22,a[1]],[c[0],h+.22,c[1]],.19,'#939d98',29);if(p.id==='way/1075644761')b.local((a[0]+c[0])/2,0,(a[1]+c[1])/2,Math.atan2(nx,nz),()=>b.box(0,h+.30,-.10,len,.24,.22,'#b7b9b0',21));
    const minLen=p.id==='way/1075644761'?4.2:7;if(len<minLen)continue;const startT=len<7?len*.5:3,stepT=len<7?999:5.5;
    for(let t=startT;t<len-(len<7?0:2);t+=stepT)b.local(a[0]+ux*t+nx*.08,0,a[1]+uz*t+nz*.08,Math.atan2(nx,nz),()=>{const wh=h-1.6;b.box(0,.8+wh/2,0,2.5,wh,.10,'#344a4b',28);for(const dx of[-1.29,1.29])b.box(dx,.8+wh/2,.05,.10,wh+.15,.14,'#4f5e5b',29);b.box(0,2.05,.075,2.6,.16,.12,'#596560',29);});
   }
   if(p.id==='way/1075644760'){
    b.local(199.55,0,-102.0,-Math.PI/2+.02,()=>{b.box(0,3.4,.17,3.0,6.6,.25,'#d4cebd',24);for(const[i,ch]of[...'北京大学教师之家'].entries())b.lettering(ch,0,6.2-i*.56,.33,.5,.5,0,'#a37c56');b.box(0,.18,.35,6,.32,.65,'#c3bfaf',10);});
    b.local(199.72,0,-94.55,-Math.PI/2+.02,()=>{b.box(0,1.45,.08,2.95,2.65,.18,'#3a484b',29);b.box(0,1.45,.15,2.72,2.45,.06,'#526d72',28);for(const dx of[-1.36,0,1.36])b.box(dx,1.45,.18,.075,2.48,.08,'#4f5b5d',29);b.box(0,2.22,.18,2.76,.075,.08,'#4f5b5d',29);b.box(0,2.96,.68,3.60,.16,1.35,'#727b79',29);b.box(0,.09,.55,3.70,.36,1.10,'#b6b5aa',21);});
   }return{strategy:'teacher41',height:h,limits:'官方照片与用户定位；层高、后立面、窗位为近似'};
  }
  function football(b,f){const fr=Y.ArchitectureAdapter.frame(f.geometry),w=68,d=105,rot=fr.r+(fr.w>fr.d?Math.PI/2:0);b.id=f.properties.pickId;
   b.local(fr.centre[0],0,fr.centre[1],rot,()=>{
    for(let i=0;i<14;i++)b.box(0,.225,-d/2+(i+.5)*d/14,w,.025,d/14,i%2?'#7d9b76':'#879f7c',0);
    const g=new G.Geometry(),line=p=>{g.v.push(...G.ribbon(p,.12,.253,false).v);},arc=(x,z,r,start=0,end=Math.PI*2)=>line(Array.from({length:65},(_,i)=>[x+r*Math.cos(start+(end-start)*i/64),z+r*Math.sin(start+(end-start)*i/64)]));
    line([[-w/2,-d/2],[w/2,-d/2],[w/2,d/2],[-w/2,d/2],[-w/2,-d/2]]);line([[-w/2,0],[w/2,0]]);arc(0,0,9.15);arc(0,0,.16);
    for(const s of[-1,1]){const end=s*d/2;for(const[ww,depth]of[[40.32,16.5],[18.32,5.5]])line([[-ww/2,end],[-ww/2,end-s*depth],[ww/2,end-s*depth],[ww/2,end]]);arc(0,end-s*11,.16);arc(0,end-s*11,9.15,s===1?Math.PI+Math.asin(5.5/9.15):Math.asin(5.5/9.15),s===1?2*Math.PI-Math.asin(5.5/9.15):Math.PI-Math.asin(5.5/9.15));for(const x of[-3.66,3.66]){b.beam([x,.25,end],[x,2.69,end],.065,'#e8e8db',29);b.beam([x,2.69,end],[x,.25,end+s*2],.045,'#bcc6bd',29);}b.beam([-3.66,2.69,end],[3.66,2.69,end],.065,'#e8e8db',29);for(let x=-3.6;x<=3.6;x+=.4)b.beam([x,.26,end+s*2],[x,2.65,end],.012,'#c7d0be',29);for(let y=.4;y<2.69;y+=.35)b.beam([-3.66,y,end+s*2*(1-(y-.25)/2.44)],[3.66,y,end+s*2*(1-(y-.25)/2.44)],.012,'#c7d0be',29);}
    b.mesh('football41-lines',g,0,0,0,1,1,1,'#e9e9d9',10);
    const corners=new G.Geometry(),clip=(poly,axis)=>{const out=[];for(let i=0;i<poly.length;i++){const a=poly[i],c=poly[(i+1)%poly.length],ia=a[axis]>=.06,ic=c[axis]>=.06;if(ia)out.push(a);if(ia!==ic){const t=(.06-a[axis])/(c[axis]-a[axis]);out.push(a.map((v,k)=>k===axis?.06:v+(c[k]-v)*t));}}return out;};
    for(const sx of[-1,1])for(const sz of[-1,1])for(let i=0;i<32;i++){const a=i*Math.PI/64,c=(i+1)*Math.PI/64,poly=clip(clip([[.94*Math.cos(a),.94*Math.sin(a)],[1.06*Math.cos(a),1.06*Math.sin(a)],[1.06*Math.cos(c),1.06*Math.sin(c)],[.94*Math.cos(c),.94*Math.sin(c)]],0),1),at=p=>[sx*(w/2-p[0]),.253,sz*(d/2-p[1])];for(let j=1;j+1<poly.length;j++){const q=[at(poly[0]),at(poly[j]),at(poly[j+1])];if(sx*sz>0)[q[1],q[2]]=[q[2],q[1]];corners.tri(...q);}}
    b.mesh('eastfield49-corner-arcs',corners,0,0,0,1,1,1,'#e9e9d9',10);
    for(const x of[-1,1])for(const z of[-1,1]){b.cyl(x*42,.2,z*57,.15,16,'#8a9790',10,1,29);b.box(x*42,16,z*57,3,.35,.3,'#8a9790',29);for(const dx of[-.9,0,.9])b.box(x*42+dx,16.3,z*57,.62,.62,.18,'#d9e0d5',29);}
   });return true;
  }
  function climbing(b,f){b.id=f.properties.pickId;
   if(f.properties.id==='way/320679832')b.local(106.4,0,-288.5,-.24,()=>{const h=15,w=7.6,d=5.5;for(const x of[-w/2,w/2])for(const z of[-d/2,d/2])b.box(x,h/2,z,.18,h,.18,'#687e78',29);b.box(0,h+.25,0,w+1.6,.28,d+1.6,'#6f7b77',29);for(const side of[0,1,2,3])b.local(0,0,0,side*Math.PI/2,()=>{const ww=side%2?d:w,zz=side%2?w/2:d/2;for(let row=0;row<6;row++)for(let col=0;col<3;col++){const x=(col-1)*ww/3,y=.3+row*2.4,out=(row===2||row===3)&&col===1?.65:0;b.box(x,y+1.2,zz+out,ww/3-.04,2.36,.15,col===1&&row>=2?'#869fa2':side%2?'#bdbaa7':'#bfa186',24);for(let j=0;j<5;j++)b.sphere(x+(j%2?-.55:.45)+Math.sin(row*9+col*3+j)*.25,y+.3+j*.42,zz+out+.14,.11,.09,.09,['#a58c58','#648374','#92776b','#697e9a'][j%4],29);}for(const x of[-ww*.3,0,ww*.3])b.beam([x,.35,zz+.2],[x,h-.3,zz+.2],.016,'#d0ccb8',29);});for(const x of[-w/2,w/2])for(let y=0;y<13;y+=3)b.beam([x,y,-d/2],[x,y+3,d/2],.05,'#657b73',29);b.box(0,.22,7,13,.08,6,'#a4b49b',7);b.local(0,0,13,0,()=>{b.box(0,1.8,0,10,3.6,.7,'#acb3a5',24);b.box(0,3.75,.25,11,.24,2,'#7b8783',29);for(let x=-4.5;x<4.5;x+=.7)for(let y=.5;y<3.4;y+=.6)b.sphere(x,y,.46,.12,.10,.12,(Math.round(x*10+y*10)%2)?'#628f99':'#b5a16f',29);});});
   else b.local(146,0,-295,-.24,()=>{for(const x of[-6,6])b.cyl(x,.2,0,.14,10.5,'#67989f',12,1,29);b.beam([-6,10.6,0],[6,10.6,0],.14,'#67989f',29);for(const x of[-4,4])b.beam([x,.5,.05],[x,10.5,.05],.022,'#aaa99a',29);for(const y of[1.2,3.2,5.5,8])b.beam([-4,y,0],[4,y,0],.14,'#9d8b6c',6);b.box(0,.22,0,17,.08,9,'#abb4a0',7);});
   return true;
  }
  function bell(b,f){if(f.properties.id!=='manual/teacher-bell41')return false;b.id=f.properties.pickId;
   b.local(f.properties.centre[0],0,f.properties.centre[1],0,()=>{
    b.box(0,.06,0,3.5,.40,2.6,'#b7b5a6',10);
    for(const x of[-1.25,1.25]){b.box(x,1.8,0,.20,3.35,.23,'#606858',29);b.box(x,.28,0,.38,.06,.40,'#474f45',29);for(const z of[-.8,.8])b.box(x,.27,z,.24,.04,.24,'#474f45',29);b.beam([x,.25,-.8],[x,2,0],.08,'#606858',29);b.beam([x,.25,.8],[x,2,0],.08,'#606858',29);}
    b.box(0,3.46,0,2.9,.22,.25,'#606858',29);b.beam([0,2.70,0],[0,3.4,0],.09,'#736a4f',29);b.box(0,2.80,0,.28,.16,.14,'#635d42',29);
    const g=new G.Geometry(),profile=[[.84,.98],[.81,1.16],[.69,1.30],[.60,1.78],[.48,2.45],[.30,2.68],[.10,2.75]];
    for(let j=1;j<profile.length;j++)for(let i=0;i<48;i++){const a=i*Math.PI/24,c=(i+1)*Math.PI/24,[r,y]=profile[j-1],[rr,yy]=profile[j];g.quad([r*Math.cos(a),y,r*Math.sin(a)],[r*Math.cos(c),y,r*Math.sin(c)],[rr*Math.cos(c),yy,rr*Math.sin(c)],[rr*Math.cos(a),yy,rr*Math.sin(a)]);}
    const sums=new Map(),vk=p=>p.map(v=>v.toFixed(6)).join(',');for(let t=0;t<g.v.length;t+=24){const p=[0,8,16].map(k=>g.v.slice(t+k,t+k+3)),n=Y.M.cross(Y.M.sub(p[1],p[0]),Y.M.sub(p[2],p[0]));for(const q of p){const k=vk(q);sums.set(k,Y.M.add(sums.get(k)||[0,0,0],n));}}for(let i=0;i<g.v.length;i+=8){const n=Y.M.norm(sums.get(vk(g.v.slice(i,i+3))));for(let k=0;k<3;k++)g.v[i+3+k]=n[k];}
    b.mesh('bell41-bronze',g,0,0,0,1,1,1,'#7b7455',29);b.cyl(0,1.30,0,.705,.045,'#645e43',48,1,29);b.cyl(0,1.80,0,.61,.04,'#645e43',48,1,29);b.cyl(0,1.01,0,.78,.07,'#343a30',48,1,29);b.beam([0,1,0],[0,1.5,0],.07,'#4c4e3a',29);
   });return true;
  }
  Y.Refinements41={teacher,sport:(b,f)=>f.properties.id==='way/226702532'?football(b,f):['way/320679832','manual/outdoor-zone'].includes(f.properties.id)?climbing(b,f):false,bell};
 }

 // --- Refinements42 ---
 {function mathPart(b,f,add,g,height,key){const id=f.properties.pickId,edges=F.polygons(g).flatMap(pg=>pg.flatMap((r,ri)=>r.slice(1).map((c,i)=>{const a=r[i],len=Math.hypot(c[0]-a[0],c[1]-a[1]),sgn=(F.area(r)>0?1:-1)*(ri?-1:1);return{a,c,len,ux:(c[0]-a[0])/len,uz:(c[1]-a[1])/len,nx:(c[1]-a[1])/len*sgn,nz:-(c[0]-a[0])/len*sgn};}))),profile=p=>height+Math.min(...edges.map(e=>F.distSegment(p,e.a,e.c)))*.58;
   add('math42-plinth-'+key,F.walls(g,.08,.40),'#a5aba0',10,id);add('math42-wall-'+key,F.walls(g,.4,height),'#d8d4c8',24,id);add('math42-continuous-roof-'+key,F.profiledSurface(g,profile,.75),'#707873',25,id);b.id=id;
   for(const e of edges){const r=Math.atan2(e.nx,e.nz),cx=(e.a[0]+e.c[0])/2,cz=(e.a[1]+e.c[1])/2;b.local(cx,0,cz,r,()=>{b.box(0,height-.12,0,e.len,.25,.26,'#3b695c',6);b.box(0,height-.44,.03,e.len,.16,.15,'#915747',6);b.box(0,height+.02,0,e.len,.13,.58,'#737b73',25);});
    if(e.len<3.6)continue;const n=Math.max(1,Math.floor(e.len/3.65)),step=e.len/n;
    for(let k=0;k<n;k++)b.local(e.a[0]+e.ux*(k+.5)*step+e.nx*.06,0,e.a[1]+e.uz*(k+.5)*step+e.nz*.06,r,()=>{for(const y of(height>6?[2.0,5.55]:[2.15])){const w=Math.min(2.5,step*.79),h=height>6?2.05:2.35;b.box(0,y,0,w+.15,h+.18,.12,'#934f3b',6);b.box(0,y,.071,w,h,.035,'#456358',28);for(let j=-2;j<=2;j++)b.box(j*w/5,y,.10,.047,h,.055,'#a36b4c',6);for(const yy of[-.65,0,.65])b.box(0,y+yy,.10,w,.048,.055,'#aa7653',6);}b.box(-step*.47,height/2,.06,.15,height-.35,.16,'#9a5940',6);});
   }
  }
  function gallery(b,a,c,id){const len=Math.hypot(c[0]-a[0],c[1]-a[1]);b.id=id;b.local((a[0]+c[0])/2,0,(a[1]+c[1])/2,Math.atan2(c[0]-a[0],c[1]-a[1]),()=>{b.box(0,.25,0,2.25,.32,len,'#b7b7a6',10);for(let j=0;j<=Math.ceil(len/3.5);j++){const z=-len/2+j*len/Math.ceil(len/3.5);for(const s of[-1,1]){b.cyl(s*.87,.41,z,.10,2.90,'#3e765b',12,1,6);if(j<Math.ceil(len/3.5))b.box(s*.87,1.0,z+len/Math.ceil(len/3.5)/2,.09,.12,len/Math.ceil(len/3.5),'#9a5640',6);}}for(const s of[-1,1])b.box(s*.87,3.15,0,.18,.28,len,'#a05a42',6);b.roof(0,3.4,0,len+1.0,2.8,1.0,'#6e7872',Math.PI/2,.82);});}
  function math(b,f,add){const p=f.properties;if(!['relation/14320160','way/1075644757','way/1075644758','way/1075644754','way/1075644756'].includes(p.id))return false;
   if(p.id==='relation/14320160'){
    mathPart(b,f,add,A.clipGeometry(f.geometry,[-100,-500,50,-419]),7.2,p.pickId+'-rear');mathPart(b,f,add,A.clipGeometry(f.geometry,[-100,-419,50,-300]),4.35,p.pickId+'-courts');
    for(const hole of F.polygons(f.geometry).flatMap(pg=>pg.slice(1)))add('math42-court-grass-'+p.pickId+'-'+hole[0][0],F.surface({type:'Polygon',coordinates:[hole]},.075),'#8fa875',0,p.pickId);
    for(const[x,z,w,d]of[[-39.6,-414.8,9.0,8.1],[-37.1,-395.8,8.3,5.6],[-34.7,-380.2,7.7,4.8]]){b.id=p.pickId;b.local(x,0,z,.17,()=>{b.box(0,.055,0,w,.045,d,'#91a779',0);b.box(0,.085,0,1.05,.015,d,'#c2c3b1',7);});}
    for(const[a,c]of[[[-49.0,-420.5],[-46.8,-407.0]],[[-45.7,-400.9],[-44.1,-390.4]],[[-42.8,-383.8],[-41.2,-373.2]]])gallery(b,a,c,p.pickId);
    b.id=p.pickId;b.local(-19.0,0,-357.9,.17,()=>{b.box(0,1.8,.09,3.5,3.1,.14,'#814733',6);for(const x of[-1.8,1.8])b.box(x,1.8,.15,.18,3.4,.25,'#a1593e',6);b.sign('怀新园',0,3.57,.22,3.7,.58);for(let j=0;j<3;j++)b.box(0,.08+j*.10,1.0-j*.25,4.7,.15,.7,'#bdc0b2',10);});
   }else mathPart(b,f,add,f.geometry,p.id==='way/1075644754'?4.8:4.35,p.pickId);
   return{id:p.id,strategy:'math42-continuous',sourceOutline:true,limits:'按映射轮廓连续成面，照片复原高低层与游廊；高度、背面和回廊落点近似'};
  }
  function pavilion(b,f){const p=f.properties;if(p.id!=='way/1056350630')return false;b.id=p.pickId;
   b.local(p.centre[0],0,p.centre[1],.02,()=>{b.box(0,.18,0,7.7,.36,7.7,'#aeb3a2',10);b.box(0,.42,0,7.25,.16,7.25,'#c0c3b2',10);for(const x of[-2.58,2.58])for(const z of[-2.58,2.58]){b.cyl(x,.49,z,.23,3.95,'#477660',16,1,6);b.box(x,.61,z,.59,.24,.59,'#bfc2af',10);}for(const side of[-1,1]){b.box(0,3.9,side*2.58,5.65,.42,.3,'#326b61',6);b.box(side*2.58,3.9,0,.30,.42,5.65,'#326b61',6);}b.roof(0,4.23,0,8.25,8.25,1.65,'#707e73',0,.02);for(const s of[-1,1]){b.box(0,5.12,s*1.95,4.15,.96,.18,'#496d61',6);b.box(s*1.95,5.12,0,.18,.96,4.15,'#496d61',6);for(let i=-2;i<=2;i++){b.box(i*.73,5.13,s*2.05,.53,.45,.035,'#91a388',6);b.box(s*2.05,5.13,i*.73,.035,.45,.53,'#91a388',6);}}b.roof(0,5.69,0,6.55,6.55,2.04,'#687a6b',0,.02);b.cyl(0,7.6,0,.18,.45,'#a3a77f',12,.6,10);b.sphere(0,8.06,0,.25,.22,.25,'#afb18e',10,0,true);for(const s of[-1,1])b.sign('校景亭',0,3.68,s*2.79,2.1,.46,s<0?Math.PI:0);});
   return{strategy:'xiaojing42-open-double-eaves',height:8.3,limits:'官方四角重檐照片与土山记载；尺寸和彩画为近似'};
  }
  Y.Refinements42={render:(b,f,add)=>f.properties.id==='way/1086578218'?(add('office42-duplicate-outline',F.surface(f.geometry,.045),'#b5bbae',10,f.properties.pickId),{strategy:'duplicate-office-outline',parent:'way/240832216'}):(math(b,f,add)||pavilion(b,f)),math,pavilion};
 }

 // --- MASKS43, Refinements43 & Refinements44 ---
 Y.MASKS43={"sisConnectors":{"type":"MultiPolygon","coordinates":[[[[-300.647,189.447],[-299.93,220.992],[-298.128,220.948],[-297.948,229.12],[-294.413,229.042],[-295.326,185.017],[-293.866,185.05],[-294.028,177.611],[-299.229,178.088],[-298.965,189.403],[-300.647,189.447]]],[[[-295.702,131.831],[-296.01,117.363],[-300.895,117.474],[-300.459,136.461],[-296.496,136.306],[-296.599,131.853],[-295.702,131.831]]]]},"parts":["way/1086578215","way/1086578214","way/1086578216"],"note":"Rendering-only difference of existing source polygons; no geographic coordinates edited."};
 {const previous=A.render,by=new Map(Y.CAMPUS.features.map(f=>[f.properties.id,f]));
  function sis(b,f,add){const id=f.properties.pickId;
   for(const[sid,roof,key]of[['way/1086578215','hip','north'],['way/1086578214','hip','middle'],['way/1086578216','flat','south']])A.footprint(b,{...f,geometry:by.get(sid).geometry},add&&((k,g,c,m,owner)=>add(k,g,k.includes('flat-roof')?'#b7977d':k.includes('walls')?'#9a9d94':c,m,owner)),{height:roof==='hip'?14.8:11.8,floors:3,style:'science',roof,key:'sis43-'+key});
   const g=Y.MASKS43.sisConnectors;add('sis43-glass-link-walls',F.walls(g,.3,10.7),'#617d7b',28,id);add('sis43-glass-link-roof',F.surface(g,10.7),'#748c89',28,id);b.id=id;
   for(const pg of F.polygons(g))for(const ring of pg)for(let i=1;i<ring.length;i++){const a=ring[i-1],c=ring[i],len=Math.hypot(c[0]-a[0],c[1]-a[1]);for(let t=1;t<len;t+=1.7)b.box(a[0]+(c[0]-a[0])*t/len,5.5,a[1]+(c[1]-a[1])*t/len,.09,10.4,.09,'#a9b7b2',29);for(const y of[3.6,7,10.7])b.beam([a[0],y,a[1]],[c[0],y,c[1]],.09,'#a9b7b2',29);}
   return{strategy:'sis43-three-wings',sourceOutline:true,parts:3};
  }
  function shouren(b,f,add){const p=f.properties,g=f.geometry,id=p.pickId,fr=Y.ArchitectureAdapter.frame(g),cs=Math.cos(fr.r),sn=Math.sin(fr.r),across=fr.w>=fr.d?1:0,width=Math.min(fr.w,fr.d),body=4.65;
   const profile=q=>{const v=[cs*(q[0]-fr.centre[0])-sn*(q[1]-fr.centre[1]),sn*(q[0]-fr.centre[0])+cs*(q[1]-fr.centre[1])][across],t=Math.max(0,1-Math.abs(v)/(width/2));return body+2.85*Math.sin(Math.PI/2*Math.pow(t,1.3));};
   add('shouren43-plinth-'+id,F.walls(g,.04,.55),'#989e92',10,id);add('shouren43-grey-brick-'+id,F.walls(g,.55,body),'#969b91',18,id);add('shouren43-coiled-roof-'+id,F.profiledSurface(g,profile,.5),'#70766d',19,id);
   const ends=new G.Geometry();b.id=id;
   for(const pg of F.polygons(g))for(const ring of pg){const sign=F.area(ring)>0?1:-1;for(let i=1;i<ring.length;i++){const a=ring[i-1],c=ring[i],len=Math.hypot(c[0]-a[0],c[1]-a[1]),ux=(c[0]-a[0])/len,uz=(c[1]-a[1])/len,nx=uz*sign,nz=-ux*sign,steps=Math.max(1,Math.ceil(len/.5));
    for(let j=0;j<steps;j++){const q=[a[0]+ux*len*j/steps,a[1]+uz*len*j/steps],r=[a[0]+ux*len*(j+1)/steps,a[1]+uz*len*(j+1)/steps];ends.quad([q[0],body,q[1]],[r[0],body,r[1]],[r[0],profile(r),r[1]],[q[0],profile(q),q[1]]);if(len<width*1.4)b.beam([q[0],profile(q)+.015,q[1]],[r[0],profile(r)+.015,r[1]],.06,'#bbc0b3',10);}
    if(len>width*1.4){b.beam([a[0],body-.12,a[1]],[c[0],body-.12,c[1]],.20,'#565e53',10);b.beam([a[0],body-.38,a[1]],[c[0],body-.38,c[1]],.16,'#744837',6);for(let t=2;t<len-1;t+=3.4)b.v9Lattice(a[0]+ux*t+nx*.09,2.5,a[1]+uz*t+nz*.09,2.1,2.6,Math.atan2(nx,nz),false);}
   }}add('shouren43-hard-gable-'+id,ends,'#9a9d91',18,id);return{strategy:'shouren43-grey-red-coiled-roof',sourceOutline:true};
  }
  A.render=function(b,f,add){const p=f.properties;if(p.supersededBy43){add('v43-reference-outline-'+p.pickId,F.surface(f.geometry,.045),'#b5bbae',10,p.pickId);return{strategy:'source-record-only',parent:p.supersededBy43};}if(p.id==='way/240832232')return sis(b,f,add);if(p.architecture?.strategy==='shouren43')return shouren(b,f,add);return previous(b,f,add);};
  Y.Refinements43={sis,shouren};
 }
 {const previous=A.render;
  function edges(g){const out=[];for(const pg of F.polygons(g))for(const ring of pg){const sign=F.area(ring)>0?1:-1;for(let i=1;i<ring.length;i++){const a=ring[i-1],c=ring[i],l=Math.hypot(c[0]-a[0],c[1]-a[1]);if(l>.01)out.push({a,c,l,ux:(c[0]-a[0])/l,uz:(c[1]-a[1])/l,nx:(c[1]-a[1])/l*sign,nz:-(c[0]-a[0])/l*sign});}}return out;}
  function shell(b,f,add,h,floors,style){const id=f.properties.pickId,g=f.geometry,isTwo=style==='dorm';add('shaoyuan44-body-'+id,F.walls(g,.25,h),isTwo?'#d9ded4':'#d2cbb6',24,id);add('shaoyuan44-plinth-'+id,F.walls(g,.035,.25),'#a7afa1',10,id);add('shaoyuan44-roof-'+id,F.surface(g,h),'#909b91',22,id);b.id=id;
   for(const e of edges(g)){const rot=Math.atan2(e.nx,e.nz),fh=h/floors,count=Math.max(1,Math.floor(e.l/(isTwo?3.7:5.6))),stride=e.l/count,cuts=[0,1];
    if(isTwo&&Math.abs(e.c[1]-e.a[1])>1e-8)for(const z of[169.75,182.45]){const t=(z-e.a[1])/(e.c[1]-e.a[1]);if(t>0&&t<1)cuts.push(t);}cuts.sort((a,b)=>a-b);
    for(let i=1;i<cuts.length;i++){const lo=cuts[i-1],hi=cuts[i],mid=(lo+hi)/2;if(isTwo&&e.a[1]+(e.c[1]-e.a[1])*mid>169.75&&e.a[1]+(e.c[1]-e.a[1])*mid<182.45)continue;const len=e.l*(hi-lo);b.local(e.a[0]+(e.c[0]-e.a[0])*mid,0,e.a[1]+(e.c[1]-e.a[1])*mid,rot,()=>{b.box(0,h+.28,-.12,len,.56,.25,isTwo?'#e1e4db':'#d2cbb6',24);b.box(0,h+.57,-.12,len+.03,.10,.36,'#b6bfb1',29);});}
    if(e.l<3)continue;for(let j=0;j<floors;j++)for(let i=0;i<count;i++){const t=(i+.5)*stride,x=e.a[0]+e.ux*t+e.nx*.075,z=e.a[1]+e.uz*t+e.nz*.075;if(isTwo&&e.nx>.7&&Math.abs(z-176.1)<6.8)continue;const ww=isTwo?Math.min(2.65,stride*.82):Math.min(4.7,stride*.88),wh=isTwo?1.85:2.25;b.local(x,.55+(j+.48)*fh,z,rot,()=>{if(isTwo)b.box(0,-fh*.36,-.015,stride-.14,.62,.04,'#b7846c',24);b.box(0,0,0,ww+.15,wh+.13,.12,'#dfe3d8',29);b.box(0,0,.075,ww,wh,.03,'#738783',28);for(const s of[-1,1])b.box(s*ww*.26,0,.10,.06,wh,.055,'#d9e0d5',29);b.box(0,wh*.18,.11,ww,.055,.04,'#d8dfd3',29);b.box(0,-wh/2-.12,.10,ww+.23,.10,.25,'#dfe1d6',24);});}
   }return{height:h,sourceOutline:true};
  }
  function seven(b,f,add){shell(b,f,add,12.2,3,'stone');b.id=f.properties.pickId;
   b.local(-320.2,0,324,Math.PI/2,()=>{b.box(0,2.1,1.8,13.4,4.2,.10,'#4c615d',28);for(let x=-6;x<=6;x+=2.4)b.box(x,2.1,1.87,.12,4.2,.15,'#705647',29);for(const x of[-8,-3.6,3.6,8])b.box(x,2.3,3.1,.58,4.6,.65,'#d8d1bc',24);for(const x of[-5.8,5.8]){for(let i=-4;i<=4;i++)b.box(x+i*.37,2.18,3.05,.04,3.85,.06,'#646c63',29);for(let y=.5;y<4;y+=.39)b.box(x,y,3.05,3.15,.045,.06,'#656c63',29);}b.box(0,4.8,1.8,18.5,.4,4.1,'#715345',29);b.box(0,5.03,1.8,18.8,.10,4.3,'#4e544a',29);b.box(0,3.65,3.5,11.5,.75,.18,'#704e3b',6);b.lettering('北京大学正大国际中心',0,3.69,3.62,10.8,.55,0,'#e4e1d1');for(let j=0;j<4;j++)b.box(0,.08+j*.105,5.02-j*.37,17,.16,1.0,'#b9bdaf',10);b.lettering('勺 园',0,13.95,-2.3,7.6,.7,0,'#adae9b');});
   return{strategy:'shaoyuan7-44',floors:3,entrance:'east photograph; fitted'};
  }
  function shaoyuanPanelRail(b,y){const width=11.8,unit=G.box(),bottom=.09,capUnderside=.945,panelTop=bottom+(capUnderside-bottom)*.7075,openings=[[0,.066],[.202,.253],[.696,.755],[.939,1]];
   function build(metal){const g=new G.Geometry(),box=(x,cy,z,w,h,d)=>{for(let i=0;i<unit.v.length;i+=8){const v=unit.v;g.vertex([x+v[i]*w,cy+v[i+1]*h,z+v[i+2]*d],v.slice(i+3,i+6),v.slice(i+6,i+8));}};
    if(!metal){for(let i=1;i<openings.length;i++){const a=openings[i-1][1],c=openings[i][0];box(((a+c)/2-.5)*width,(bottom+panelTop)/2,0,(c-a)*width,panelTop-bottom,.071);}box(0,1.015,0,width,.14,.17);}
    else{for(const[a,c]of openings)for(let j=0;j<=4;j++)box((a+(c-a)*j/4-.5)*width,.52,0,.035,.85,.045);for(const f of[.105,.173,.274,.348,.421,.494,.568,.64,.79,.866,.922])for(let j=-1;j<=1;j++)box((f-.5)*width+j*.055,(panelTop+capUnderside)/2,0,.036,capUnderside-panelTop,.060);}return g;
   }for(const metal of[false,true]){const k=metal?'shaoyuan2-balcony-rod-groups':'shaoyuan2-balcony-panels-cap';b.mesh(k,b.geo(k,()=>build(metal)),0,y,1,1,1,1,metal?'#bfc8c0':'#dadccf',metal?29:24);}
  }
  function two(b,f,add){shell(b,f,add,15.7,5,'dorm');b.id=f.properties.pickId;b.local(-351.16,0,176.1,Math.PI/2,()=>{
    for(const x of[-6.1,6.1])b.box(x,9.52,.15,.5,18.94,.6,'#e1e4db',24);for(const[a,c]of[[-6.35,-5.05],[-2.95,-1.05],[1.05,2.95],[5.05,6.35]])b.box((a+c)/2,17.505,-.35,c-a,3.61,.14,'#d9ded4',24);for(const[a,c]of[[15.7,16.475],[18.625,19.31]])b.box(0,(a+c)/2,-.35,12.7,c-a,.14,'#d9ded4',24);
    for(let j=1;j<6;j++){const y=j*3.14+.15;b.box(0,y,.5,11.8,.18,1.1,'#dee1d6',24);if(j===2)shaoyuanPanelRail(b,y);else{b.box(0,y+1.05,1.0,11.8,.07,.09,'#c7d2c5',29);for(let x=-5.7;x<=5.7;x+=.65)b.box(x,y+.58,1.0,.035,.91,.045,'#c5d1c5',29);}for(const x of[-4,0,4])b.window(x,y+1.7,-.07,2.1,2.15,0,'#e4e6dd');}
    b.box(0,1.65,-.03,5.5,3.3,.14,'#536964',28);b.box(0,3.6,.15,6.2,.25,1.0,'#dfe3d9',24);b.lettering('勺园2号楼',0,4.30,1.02,4.8,.55,0,'#536154');b.box(0,19.39,.2,12.8,.16,1.15,'#d8ded2',24);
   });
   const xsAt=z=>{const xs=[];for(const e of edges(f.geometry)){if((e.a[1]<=z&&e.c[1]>=z)||(e.c[1]<=z&&e.a[1]>=z)){const dz=e.c[1]-e.a[1];if(Math.abs(dz)>1e-8)xs.push(e.a[0]+(e.c[0]-e.a[0])*(z-e.a[1])/dz);}}return xs;},backAt=z=>Math.min(...xsAt(z)),frontAt=z=>Math.max(...xsAt(z));
   const front=-351.44,z0=169.75,z1=182.45,ring=[[front,z0],[front,z1],[backAt(z1),z1],[backAt(z0),z0],[front,z0]],upper={type:'Polygon',coordinates:[ring]},sides=F.walls(upper,15.7,19.31),open=new G.Geometry();
   for(let i=0;i<sides.v.length;i+=24){if([0,8,16].every(j=>Math.abs(sides.v[i+j]-front)<1e-5))continue;for(let j=0;j<24;j+=8)open.vertex(sides.v.slice(i+j,i+j+3),sides.v.slice(i+j+3,i+j+6),sides.v.slice(i+j+6,i+j+8));}
   const gapTop=new G.Geometry(),gapBottom=new G.Geometry(),gapSides=new G.Geometry();
   for(const e of edges(f.geometry)){if(e.nx<.7)continue;let lo=Math.max(z0,Math.min(e.a[1],e.c[1])),hi=Math.min(z1,Math.max(e.a[1],e.c[1]));if(hi<=lo)continue;const xAt=z=>e.a[0]+(e.c[0]-e.a[0])*(z-e.a[1])/(e.c[1]-e.a[1]);if(xAt(lo)>=front&&xAt(hi)>=front)continue;if((xAt(lo)-front)*(xAt(hi)-front)<0){const cross=e.a[1]+(front-e.a[0])*(e.c[1]-e.a[1])/(e.c[0]-e.a[0]);if(xAt(lo)<front)hi=cross;else lo=cross;}
    const gap={type:'Polygon',coordinates:[[[xAt(lo),lo],[front,lo],[front,hi],[xAt(hi),hi],[xAt(lo),lo]]]},top=F.surface(gap,15.7),bottom=F.surface(gap,15.54),edge=F.walls(gap,15.54,15.7);
    for(const[dst,src]of[[gapTop,top],[gapSides,edge]])for(let i=0;i<src.v.length;i+=8)dst.vertex(src.v.slice(i,i+3),src.v.slice(i+3,i+6),src.v.slice(i+6,i+8));for(let i=0;i<bottom.v.length;i+=24)for(const j of[0,16,8])gapBottom.vertex(bottom.v.slice(i+j,i+j+3),bottom.v.slice(i+j+3,i+j+6).map(n=>-n),bottom.v.slice(i+j+6,i+j+8));
   }
   add('shaoyuan194-upper-floor-gap',gapTop,'#909b91',22,f.properties.pickId);add('shaoyuan194-upper-floor-gap-underside',gapBottom,'#d8ded2',24,f.properties.pickId);add('shaoyuan194-upper-floor-gap-edge',gapSides,'#d9ded4',24,f.properties.pickId);
   add('shaoyuan194-upper-three-walls',open,'#d9ded4',24,f.properties.pickId);add('shaoyuan194-upper-roof-edge',F.walls(upper,19.31,19.65),'#d8ded2',24,f.properties.pickId);add('shaoyuan194-upper-roof',F.surface(upper,19.47),'#909b91',22,f.properties.pickId);
   const ceiling=F.surface(upper,19.31),under=new G.Geometry();for(let i=0;i<ceiling.v.length;i+=24)for(const j of[0,16,8])under.vertex(ceiling.v.slice(i+j,i+j+3),ceiling.v.slice(i+j+3,i+j+6).map(n=>-n),ceiling.v.slice(i+j+6,i+j+8));add('shaoyuan194-upper-ceiling',under,'#d8ded2',24,f.properties.pickId);
   const pingRoof=new G.Geometry(),pingRibs=new G.Geometry();
   const emitWingHip=(zA,zB,eaveY,ridgeY,inset=.28,hipA=true,hipB=true)=>{const n=Math.max(1,Math.ceil(Math.abs(zB-zA)/2.2)),wA=backAt(zA)+inset,eA=frontAt(zA)-inset,wB=backAt(zB)+inset,eB=frontAt(zB)-inset,span=Math.min(eA-wA,eB-wB),hipLen=Math.min(span/2,(zB-zA)*.35),zRa=hipA?zA+hipLen:zA,zRb=hipB?zB-hipLen:zB,midX=z=>(backAt(z)+frontAt(z))/2;
    for(let i=0;i<n;i++){const za=zA+(zB-zA)*i/n,zb=zA+(zB-zA)*(i+1)/n,wa=backAt(za)+inset,ea=frontAt(za)-inset,ma=midX(za),wb=backAt(zb)+inset,eb=frontAt(zb)-inset,mb=midX(zb),rha=za<zRa?eaveY+(ridgeY-eaveY)*(za-zA)/Math.max(.1,zRa-zA):za>zRb?eaveY+(ridgeY-eaveY)*(zB-za)/Math.max(.1,zB-zRb):ridgeY,rhb=zb<zRa?eaveY+(ridgeY-eaveY)*(zb-zA)/Math.max(.1,zRa-zA):zb>zRb?eaveY+(ridgeY-eaveY)*(zB-zb)/Math.max(.1,zB-zRb):ridgeY;pingRoof.quad([wa,eaveY,za],[ma,rha,za],[mb,rhb,zb],[wb,eaveY,zb]);pingRoof.quad([ma,rha,za],[ea,eaveY,za],[eb,eaveY,zb],[mb,rhb,zb]);}
    if(hipA)pingRoof.tri([wA,eaveY,zA],[eA,eaveY,zA],[midX(zRa),ridgeY,zRa]);if(hipB)pingRoof.tri([eB,eaveY,zB],[wB,eaveY,zB],[midX(zRb),ridgeY,zRb]);
    for(let z=zA+.4;z<zB-.3;z+=.60){const wz=backAt(z)+inset,ez=frontAt(z)-inset,mz=midX(z),rh=z<zRa?eaveY+(ridgeY-eaveY)*(z-zA)/Math.max(.1,zRa-zA):z>zRb?eaveY+(ridgeY-eaveY)*(zB-z)/Math.max(.1,zB-zRb):ridgeY;pingRibs.quad([wz,eaveY+.02,z-.02],[mz,rh+.02,z-.02],[mz,rh+.02,z+.02],[wz,eaveY+.02,z+.02]);pingRibs.quad([mz,rh+.02,z-.02],[ez,eaveY+.02,z-.02],[ez,eaveY+.02,z+.02],[mz,rh+.02,z+.02]);}
    b.beam([midX(zRa),ridgeY+.04,zRa],[midX(zRb),ridgeY+.04,zRb],.09,'#b5c5ce',25);
   };
   emitWingHip(145.4,169.65,15.80,16.95,.32,true,false);emitWingHip(182.55,207.0,15.80,16.95,.32,false,true);
   {const uz0=z0+.30,uz1=z1-.30,uw0=backAt(z0)+.30,ue0=front-.30,uw1=backAt(z1)+.30,ue1=front-.30,umx=((uw0+ue0)/2+(uw1+ue1)/2)/2,rY=20.48,eY=19.50,rN=[umx,rY,uz0+3.2],rS=[umx,rY,uz1-3.2];
    pingRoof.quad([uw0,eY,uz0],rN,rS,[uw1,eY,uz1]);pingRoof.quad(rN,[ue0,eY,uz0],[ue1,eY,uz1],rS);pingRoof.tri([uw0,eY,uz0],[ue0,eY,uz0],rN);pingRoof.tri([ue1,eY,uz1],[uw1,eY,uz1],rS);
    for(let z=uz0+.5;z<uz1-.4;z+=.60){const wz=backAt(z)+.30,ez=front-.30,t=z<rN[2]?(z-uz0)/3.2:z>rS[2]?(uz1-z)/3.2:1,rh=eY+(rY-eY)*Math.max(0,Math.min(1,t));pingRibs.quad([wz,eY+.02,z-.02],[umx,rh+.02,z-.02],[umx,rh+.02,z+.02],[wz,eY+.02,z+.02]);pingRibs.quad([umx,rh+.02,z-.02],[ez,eY+.02,z-.02],[ez,eY+.02,z+.02],[umx,rh+.02,z+.02]);}
    b.beam([rN[0],rY+.04,rN[2]],[rS[0],rY+.04,rS[2]],.09,'#b5c5ce',25);
   }
   pingRibs.detailWidth=.04;add('shaoyuan194-pinggaipo-roof',pingRoof,'#9db0bc',25,f.properties.pickId);add('shaoyuan194-pinggaipo-ribs',pingRibs,'#b5c5ce',25,f.properties.pickId);b.noPlant(-331.5,175.6,30,52);
   const savedId=b.id;b.id=0;
   try{
    add('shaoyuan-courtyard-plaza',F.surface({type:'Polygon',coordinates:[[[-351.2,148.5],[-317.8,150.3],[-315.6,198.8],[-349.1,203.0],[-351.2,148.5]]]},.105),'#c6c2b4',7,0);
    const cx=-331.5,cz=175.6,yaw=.044,co=Math.cos(yaw),si=Math.sin(yaw),pt=(u,v)=>[cx+u*co+v*si,cz-u*si+v*co],oval=(rx,rz,n=40)=>Array.from({length:n+1},(_,i)=>{const a=i/n*Math.PI*2;return pt(rx*Math.cos(a),rz*Math.sin(a));});
    const curbGeo=new G.Geometry(),outerO=oval(8.75,19.55),innerO=oval(8.35,19.15);
    for(let i=0;i<outerO.length-1;i++){const a=outerO[i],c=outerO[i+1],d=innerO[i+1],e=innerO[i];curbGeo.quad([a[0],.22,a[1]],[c[0],.22,c[1]],[d[0],.22,d[1]],[e[0],.22,e[1]]);curbGeo.quad([a[0],.09,a[1]],[c[0],.09,c[1]],[c[0],.22,c[1]],[a[0],.22,a[1]]);curbGeo.quad([e[0],.22,e[1]],[d[0],.22,d[1]],[d[0],.165,d[1]],[e[0],.165,e[1]]);}
    add('shaoyuan-courtyard-oval-curb',curbGeo,'#b8b8ac',10,0);add('shaoyuan-courtyard-oval-lawn',F.surface({type:'Polygon',coordinates:[oval(8.35,19.15)]},.165),'#7d9466',23,0);add('shaoyuan-courtyard-central-bed',F.surface({type:'Polygon',coordinates:[oval(3.2,6.8,32)]},.225),'#4c6d44',33,0);
    b.id=savedId;for(const[u,v,r]of[[-4.8,-12.5,.85],[4.8,-12.5,.85],[0,-15.5,1.05],[-4.8,12.5,.85],[4.8,12.5,.85],[0,15.5,1.05],[-6.2,0,.80],[6.2,0,.80]]){const q=pt(u,v);b.sphere(q[0],.78,q[1],r*1.15,.85,r*1.15,'#557a49',33);}
   }finally{b.id=savedId;}
   return{strategy:'shaoyuan2-44',floors:5,centralFloors:6,centralBalconies:5,centralHeightFitted:true};
  }
  function coiledRoof(x,y,z,w,d,h,rotation=0){this.local(x,y,z,rotation,()=>{const slope=t=>t<.85?.92*Math.pow(t/.85,1.34):.92+.08*Math.sin(((t-.85)/.15)*(Math.PI/2)),H=(t,u)=>slope(t)+.052*Math.pow(Math.abs(u),6)*(1-t)*(1-t),half=t=>.5-.14*Math.min(1,t/.54);
   const roof=this.geo('langrun44-coiled-hip',()=>{const g=new G.Geometry(),N=28,U=20;for(const side of[-1,1])for(let j=0;j<N;j++)for(let i=0;i<U;i++){const f=(t,u)=>[u*half(t),H(t,u),side*.5*(1-t)],t=j/N,s=(j+1)/N,u=-1+2*i/U,v=-1+2*(i+1)/U;g.quad(f(t,u),f(t,v),f(s,v),f(s,u));}for(const side of[-1,1])for(let j=0;j<14;j++)for(let i=0;i<12;i++){const f=(t,u)=>[side*half(t),H(t,1),u*.5*(1-t)],t=j/14*.54,s=(j+1)/14*.54,u=-1+2*i/12,v=-1+2*(i+1)/12;g.quad(f(t,u),f(t,v),f(s,v),f(s,u));}return g;});
   this.mesh('langrun44-coiled-hip',roof,0,0,0,w,h,d,'#656e67',2,2.1);
   const panel=this.geo('langrun44-curved-gable',()=>{const g=new G.Geometry();for(let j=0;j<18;j++){const t=.54+.46*j/18,s=.54+.46*(j+1)/18;g.quad([0,H(t,1),-.5*(1-t)],[0,H(t,1),.5*(1-t)],[0,H(s,1),.5*(1-s)],[0,H(s,1),-.5*(1-s)]);}return g;}),verge=this.geo('langrun44-verge-trim',()=>{const g=new G.Geometry();for(let j=0;j<18;j++){const t=.54+.46*j/18,s=.54+.46*(j+1)/18,yt=H(t,1)+.018,ys=H(s,1)+.018;g.quad([-.08,yt,-.5*(1-t)],[-.08,ys,-.5*(1-s)],[.08,ys,-.5*(1-s)],[.08,yt,-.5*(1-t)]);g.quad([-.08,yt,.5*(1-t)],[.08,yt,.5*(1-t)],[.08,ys,.5*(1-s)],[-.08,ys,.5*(1-s)]);}return g;});
   for(const side of[-1,1]){this.mesh('langrun44-curved-gable',panel,side*w*.356,0,0,1,h,d,'#7c6c61',6,2.06);this.mesh('langrun44-verge-trim',verge,side*w*.36,0,0,1,h,d,'#7f8479',25,2.08);this.box(0,-.14,side*d*.5,w,.23,.25,'#4a645f',6,1.9);}
   this.box(0,h+.04,0,w*.72+.12,.14,.22,'#7c8277',25);
  });}
  A.render=function(b,f,add){const p=f.properties;if(p.id==='way/240832237')return seven(b,f,add);if(p.id==='way/445016207')return two(b,f,add);if(p.coiledRoof44){const old=b.n17Roof;b.n17Roof=coiledRoof;try{return previous(b,f,add);}finally{b.n17Roof=old;}}return previous(b,f,add);};
  Y.Refinements44={seven,two,coiledRoof};
 }
})(YY);
