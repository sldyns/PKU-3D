/* Consolidated M2c1 Stage-1 Late Assemblies: Honghu242, CeramicUV162, Jianzhai200-238,
   Gutters1121-311, Langrun374-porch321, Dorm45-canopy338, and EastField338. */
(function(Y){'use strict';
const A=Y.Architecture30,M=Y.M,G=Y.Geo,F=Y.Footprints,P=Y.Builder.prototype,PI=Math.PI;

// --- 1. Honghu242 (ex honghu242-details.js) ---
{
 const ID='way/679485576',PICK=242,H={water:-.45,bottom:-.95},width=.90;
 const feature=Y.CAMPUS.features.find(f=>f.properties.id===ID),ring=feature.geometry.coordinates[0],sign=Math.sign(F.area(ring)),edges=ring.slice(1).map((b,i)=>{const a=ring[i],dx=b[0]-a[0],dz=b[1]-a[1],l=Math.hypot(dx,dz);return{a,b,n:[-dz/l*sign,dx/l*sign]};});
 const outer=edges.map((e,i)=>{const p=edges[(i+edges.length-1)%edges.length],s=width/(1+e.n[0]*p.n[0]+e.n[1]*p.n[1]);return[e.a[0]-(e.n[0]+p.n[0])*s,e.a[1]-(e.n[1]+p.n[1])*s];});outer.push(outer[0]);
 const profile=Y.PondTerrainProfile.create(outer),clip=Y.Water244.createClip(outer);let active=false,lastProfile=[];
 function begin(){profile.begin();active=false;lastProfile=[];}
 function render(f,add){if(f.properties.id!==ID||f.properties.pickId!==PICK)return false;active=true;add('water-'+PICK,F.surface(f.geometry,H.water),'#689a91',4,PICK);add('honghu242-bed',F.surface(f.geometry,H.bottom),'#777a68',10,PICK);const side=new G.Geometry();for(const e of edges)side.quad([e.a[0],H.bottom,e.a[1]],[e.a[0],H.water,e.a[1]],[e.b[0],H.water,e.b[1]],[e.b[0],H.bottom,e.b[1]],[e.n[0],0,e.n[1]]);
  if(sign>0)for(let i=0;i<side.v.length;i+=24)for(let j=0;j<8;j++){const v=side.v[i+8+j];side.v[i+8+j]=side.v[i+16+j];side.v[i+16+j]=v;}
  add('honghu242-submerged-side',side,'#8b8d79',10,PICK);return true;}
 function rockFaces(){const meshes=[new G.Geometry(),new G.Geometry(),new G.Geometry()],qs=[0,.16,.48,.83,1],qLift=[0,.75,1,.68,0],us=[0,.20,.65,.86,1],uLift=[0,.5,1,.3,0];
  for(let i=1;i<4;i++){const e=edges[i],a=outer[i],b=outer[i+1],nodes=lastProfile[i].nodes,len=Math.hypot(e.b[0]-e.a[0],e.b[1]-e.a[1]),count=Math.ceil(len/1.55),marks=Array.from({length:count+1},(_,j)=>j===0?0:j===count?1:j/count+.16*Math.sin(j*2.31+i)/len);
   for(let k=0;k<count;k++){const lo=marks[k]+.008/len,hi=marks[k+1]-.008/len,amp=.14*(.84+.16*Math.sin(k*1.73+i)),g=meshes[(k+i)%3],breaks=qs.map(q=>lo+(hi-lo)*q);for(const n of nodes)if(n.t>lo&&n.t<hi)breaks.push(n.t);breaks.sort((a,b)=>a-b);
    const point=(t,u,uy)=>{const q=(t-lo)/(hi-lo);let j=1;while(j<qs.length-1&&q>qs[j])j++;const lift=qLift[j-1]+(qLift[j]-qLift[j-1])*(q-qs[j-1])/(qs[j]-qs[j-1]);let n=1;while(n<nodes.length-1&&t>nodes[n].t+1e-10)n++;const p=nodes[n-1],r=nodes[n],v=(t-p.t)/(r.t-p.t),base=H.water+(u<=v?(r.y-H.water)*u:(r.y-p.y)*v+(p.y-H.water)*u),inner=[e.a[0]+(e.b[0]-e.a[0])*t,e.a[1]+(e.b[1]-e.a[1])*t],out=[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];return[inner[0]+(out[0]-inner[0])*u,base+amp*lift*uy,inner[1]+(out[1]-inner[1])*u];};
    for(let j=1;j<breaks.length;j++){if(breaks[j]-breaks[j-1]<1e-10)continue;for(let u=1;u<us.length;u++)g.quad(point(breaks[j-1],us[u-1],uLift[u-1]),point(breaks[j],us[u-1],uLift[u-1]),point(breaks[j],us[u],uLift[u]),point(breaks[j-1],us[u],uLift[u]));}
   }}return meshes;}
 function finish(add){if(!active)return;const soil=new G.Geometry(),stone=new G.Geometry();lastProfile=edges.map((e,i)=>({edge:i,nodes:profile.segments(outer[i],outer[i+1])}));
  const tri=(g,a,b,c)=>{const n=M.cross(M.sub(b,a),M.sub(c,a));if(Math.hypot(...n)>1e-10)g.tri(a,b,c);};
  for(let i=0;i<edges.length;i++){const e=edges[i],a=outer[i],b=outer[i+1],nodes=lastProfile[i].nodes,g=i>=1&&i<4?stone:soil;const p=(n,out)=>out?[a[0]+(b[0]-a[0])*n.t,n.y,a[1]+(b[1]-a[1])*n.t]:[e.a[0]+(e.b[0]-e.a[0])*n.t,H.water,e.a[1]+(e.b[1]-e.a[1])*n.t];for(let j=1;j<nodes.length;j++){const s=nodes[j-1],t=nodes[j],A=p(s,false),B=p(t,false),C=p(t,true),D=p(s,true);tri(g,A,B,C);tri(g,A,C,D);}
   const before=lastProfile[(i+edges.length-1)%edges.length].nodes.at(-1).y,after=nodes[0].y;tri(g,[e.a[0],H.water,e.a[1]],[a[0],after,a[1]],[a[0],before,a[1]]);
  }
  add('honghu242-natural-bank',soil,'#8b957c',0,PICK);add('honghu242-northeast-stone-bank',stone,'#aeafa0',10,PICK);rockFaces().forEach((g,i)=>add('honghu242-northeast-rock-face-'+i,g,['#bcbca6','#aeb29b','#c3c0aa'][i],10,PICK));active=false;}
 Y.Honghu242={id:ID,pickId:PICK,ring,outer,heights:H,descriptor:{id:ID,ring:outer,clip,observe:profile.observe,begin},begin,render,finish,get profile(){return lastProfile;}};begin();
}

// --- 2. Ceramic UV162 (ex ceramic-uv162.js) ---
{
 const prior=A.render,targets=new Map([[96,'v30-clipped-96-pagoda-#b0aa95|25|0'],[400,'400-wing102-retained-math42-continuous-roof-400'],[401,'math42-continuous-roof-401'],[402,'math42-continuous-roof-402'],[403,'math42-continuous-roof-403']]);
 A.render=function(b,f,add){const key=targets.get(f.properties.pickId);if(!key)return prior.call(this,b,f,add);
  const emit=b.e.add,own=Object.prototype.hasOwnProperty.call(b.e,'add');let matches=0;
  b.e.add=function(k,g,m,c,p,uv){if(k!==key)return emit.call(this,k,g,m,c,p,uv);
   if(p[0]!==25)throw Error('Ceramic UV162 requires material25: '+k);
   const normalized=new G.Geometry();normalized.v=Array.from(g.v);if(g.detailWidth!==undefined)normalized.detailWidth=g.detailWidth;
   for(let i=0;i<normalized.v.length;i+=8){normalized.v[i+6]=normalized.v[i];normalized.v[i+7]=normalized.v[i+2];}
   matches++;return emit.call(this,k,normalized,m,c,p,uv);
  };
  let result;try{result=prior.call(this,b,f,add);}finally{if(own)b.e.add=emit;else delete b.e.add;}
  if(matches!==1)throw Error('Ceramic UV162 final mesh registration changed: '+key+'/'+matches);
  return result;
 };
}

// --- 3. Jianzhai200 Facade + Stair + Entry (ex jianzhai200-{facade,stair,entry}238.js) ---
{
 const old=P.northJian,Adapter=Y.ArchitectureAdapter,adapt=Adapter.render,H={lowX:7.43,upperX:26,halfDoor:1.40,ground:.12/1.0068476066617453,lowTop:2.68,landing:3.16/1.0068476066617453,upperTop:5.55};
 let options=null;
 Adapter.render=function(b,f,method,source,opts={}){if(f.properties.pickId!==200)return adapt.call(this,b,f,method,source,opts);const previous=options,copy={...opts};options=copy;try{return adapt.call(this,b,f,method,source,copy);}finally{options=previous;}};
 P.northJian=function(p,w,d){
  if(this.id!==200)return old.call(this,p,w,d);
  const b=this,emit=b.e.add,records=[];b.e.add=function(k,g,m,c,params,uv){records.push({k,g,m:new Float32Array(m),c,params:Array.from(params),uv});};
  try{old.call(b,p,w,d);}finally{b.e.add=emit;}
  const bounds=[Infinity,Infinity,Infinity,-Infinity,-Infinity,-Infinity];
  for(const r of records){const q=[Infinity,Infinity,Infinity,-Infinity,-Infinity,-Infinity];for(let i=0;i<r.g.v.length;i+=8){const v=M.apply(r.m,[...r.g.v.slice(i,i+3),1]);for(let j=0;j<3;j++){q[j]=Math.min(q[j],v[j]);q[j+3]=Math.max(q[j+3],v[j]);}}if(q[4]<1.3)continue;for(let j=0;j<3;j++){bounds[j]=Math.min(bounds[j],q[j]);bounds[j+3]=Math.max(bounds[j+3],q[j+3]);}}
  if(!options)throw Error('Jian facade requires original Adapter frame');
  options.sourceFrame={w:bounds[3]-bounds[0],d:bounds[5]-bounds[2],centre:[(bounds[0]+bounds[3])/2,(bounds[2]+bounds[5])/2]};
  const gallery=new Set(['v17-gallery-slab','v17-gallery-rail','v17-red-column','v17-painted-gold']),lowerRoof=[],saved=b.e.add;
  b.e.add=(k,g,m,c,params)=>lowerRoof.push(JSON.stringify([k,Array.from(m),c,Array.from(params)]));
  try{b.n17Roof(0,5.18,d/2+2,w-2,4.6,1.5);}finally{b.e.add=saved;}
  const canopy=new Set(lowerRoof),openings=[[H.lowX-H.halfDoor,H.lowX+H.halfDoor,H.ground,H.lowTop],[H.upperX-H.halfDoor,H.upperX+H.halfDoor,H.landing,H.upperTop]];
  function openedBox(k,x,y,z,width,height,depth,c,mat,part){
   const bottom=y-height/2,top=y+height/2,front=z+depth/2,skin=Math.min(1.20,depth),cuts=[-width/2+x,width/2+x];
   for(const h of openings)cuts.push(Math.max(cuts[0],Math.min(x+width/2,h[0])),Math.max(cuts[0],Math.min(x+width/2,h[1])));
   const xs=[...new Set(cuts)].sort((a,b)=>a-b);
   if(depth>skin)b.n17Box(k+'-core',x,y,z-skin/2,width,height,depth-skin,c,mat,part);
   for(let i=1;i<xs.length;i++){const lo=xs[i-1],hi=xs[i],mid=(lo+hi)/2,hole=openings.find(h=>mid>h[0]&&mid<h[1]);const spans=hole?[[bottom,Math.min(top,hole[2])],[Math.max(bottom,hole[3]),top]]:[[bottom,top]];for(const [a,z1]of spans)if(z1-a>1e-6)b.n17Box(k+'-front',mid,(a+z1)/2,front-skin/2,hi-lo,z1-a,skin,c,mat,part);}
  }
  for(const r of records){
   if(r.k==='v17-plaster-wall'||r.k==='v17-stone-plinth'||r.k==='v17-floor-belt'){openedBox('jian238-'+r.k,r.m[12],r.m[13],r.m[14],r.m[0],r.m[5],r.m[10],r.c,r.params[0],r.params[3]);continue;}
   if(r.m[12]>w/2&&['v17-glass','v17-window-frame','v17-lattice'].includes(r.k))continue;
   if(gallery.has(r.k)||canopy.has(JSON.stringify([r.k,Array.from(r.m),r.c,r.params])))continue;
   if(r.m[14]>d/2&&(['v17-glass','v17-window-frame','v17-lattice','v17-painted-frieze'].includes(r.k)||(r.k==='cyl12_1'&&r.params[0]===10)||(r.k==='cyl8_1'&&r.params[0]===6)))continue;
   emit.call(b.e,r.k,r.g,r.m,r.c,r.params,r.uv);
  }
  openedBox('jian238-stone-facing',0,1.575,d/2+.10,w,3.15,.20,'#b8b5a2',10,.56);b.n17Box('jian238-east-stone',w/2+.10,1.575,0,.20,3.15,d+.20,'#b8b5a2',10,.56);
  for(const [u,y,width,height] of[[.38,5.82,.10,1.20],[.86,5.28,.18,2.30],[.66,2.15,.15,1.20]]){
   const redInfill=y===5.28?'#a34d39':y===2.15?'#b56b58':null,box=b.n17Box,ownsBox=Object.prototype.hasOwnProperty.call(b,'n17Box');
   if(redInfill)b.n17Box=function(k,...args){if(k==='v17-glass'){args[6]=redInfill;args[7]=20;}return box.call(this,k,...args);};
   try{b.n17Lattice(w/2+.24,y,(.5-u)*d,d*width,height,PI/2);}finally{if(redInfill){if(ownsBox)b.n17Box=box;else delete b.n17Box;}}
  }
  b.n17Lattice(w/2+.24,8.05,0,d*.33,1.20,PI/2);
  const bays=Math.max(3,Math.round(w/4.6)),bay=w/bays;
  for(let i=0;i<=bays;i++)b.n17Box('jian238-red-pilaster',-w/2+i*bay,6.59,d/2+.15,.16,6.88,.10,'#934838',6,.8);
  for(const y of[1.56,4.73,8.05])for(let i=0;i<bays;i++){const x=-w/2+(i+.5)*bay;if(openings.some(h=>x+1.45>h[0]&&x-1.45<h[1]&&y+1.10>h[2]&&y-1.10<h[3]))continue;b.n17Lattice(x,y,d/2+.24,Math.min(2.9,bay*.59),2.10,0);}
  for(const h of openings){const x=(h[0]+h[1])/2,y=(h[2]+h[3])/2,height=h[3]-h[2];
   for(const side of[-1,1])b.n17Box('jian238-door-reveal',x+side*(H.halfDoor+.07),y,d/2-.42,.14,height,1.04,'#b8b5a2',10,.6);
   b.n17Box('jian238-door-lintel',x,h[3]+.07,d/2-.42,2*H.halfDoor+.28,.14,1.04,'#b8b5a2',10,.6);b.n17Box('jian238-door-threshold',x,h[2]-.045,d/2-.05,2*H.halfDoor,.09,1.50,'#b8b5a2',10,.6);
   if(x===H.upperX){b.n17Box('jian238-unverified-upper-recess',x,y,d/2-.95,2*H.halfDoor,height,.08,'#343a35',24,.65);continue;}
   for(const side of[-1,1]){b.n17Box('jian238-low-red-leaf',x+side*.68,y-.20,d/2-.65,1.32,height-.40,.10,'#843f31',6,.8);b.n17Box('jian238-low-inset-panel',x+side*.68,y-.20,d/2-.585,.98,height-.77,.04,'#74352c',6,.81);}
   b.n17Box('jian238-low-transom',x,h[3]-.18,d/2-.62,2.66,.31,.08,'#465750',5,.8);
   for(const xx of[h[0]+.04,x,h[1]-.04])b.n17Box('jian238-low-stile',xx,y,d/2-.55,.08,height,.15,'#934838',6,.82);
  }
 };
 Y.JianFacade238={H};

 const fit=Object.freeze({width:2.30,run:5.85,rise:3.04,steps:20,landing:1.10,rail:.92,foundation:.12,stone:'#b8b5a2',metal:'#356951'});
 function sideProfile(){const n=32,outer=[[0,-fit.foundation],[fit.run,-fit.foundation],[fit.run,fit.rise-.14],[0,0],[0,-fit.foundation]],hole=[[4.22-.68,.08],[4.22+.68,.08],[4.22+.68,.69]];for(let i=1;i<=n;i++){const a=PI*i/n;hole.push([4.22+.68*Math.cos(a),.69+.68*Math.sin(a)]);}hole.push([4.22-.68,.08]);return{outer,hole};}
 function cheek(side){const{outer,hole}=sideProfile(),g=new G.Geometry(),x=side*(fit.width/2-.02),back=x-side*.14,point=(p,xx)=>[xx,p[1],fit.run-p[0]];for(const t of F.capTriangles([outer,hole])){const ps=t.map(p=>point(p,x));if(side>0)ps.reverse();g.tri(...ps);}for(const t of F.capTriangles([outer])){const ps=t.map(p=>point(p,back));if(side<0)ps.reverse();g.tri(...ps);}for(const [ring,isHole]of[[outer,false],[hole,true]]){const area=F.area(ring);for(let i=1;i<ring.length;i++){let a=ring[i-1],b=ring[i];if((area>0)!==!isHole)[a,b]=[b,a];const ps=[point(a,x),point(b,x),point(b,back),point(a,back)];if(side>0)ps.reverse();g.quad(...ps);}}return g;}
 function buildStair(b){const h=fit.rise/fit.steps,d=fit.run/fit.steps;for(let i=0;i<fit.steps;i++)b.box(0,(i+1)*h-.09,fit.run-(i+.5)*d,fit.width,.18,d+.008,fit.stone,10,.15);b.box(0,fit.rise-.12,-fit.landing/2,fit.width,.24,fit.landing,fit.stone,10,.15);for(const side of[-1,1]){const key='jian238-stair-cheek-'+side;b.mesh(key,b.geo(key,()=>cheek(side)),0,0,0,1,1,1,fit.stone,10,.18);const x=side*(fit.width/2-.10),y=u=>h+u/fit.run*(fit.rise-h);for(const offset of[.14,fit.rail])b.beam([x,y(0)+offset,fit.run],[x,y(fit.run)+offset,0],.048,fit.metal,29,.8);for(let i=0;i<=8;i++){const u=fit.run*i/8;b.beam([x,y(u),fit.run-u],[x,y(u)+fit.rail,fit.run-u],.045,fit.metal,29,.8);}for(let i=0;i<8;i++){const a=fit.run*(i+.18)/8,z=fit.run*(i+.82)/8,pts=[[a,.29],[z,.29],[z,.70],[a,.70],[a,.29]];for(let k=1;k<pts.length;k++){const p=pts[k-1],q=pts[k];b.beam([x,y(p[0])+p[1],fit.run-p[0]],[x,y(q[0])+q[1],fit.run-q[0]],.026,fit.metal,29,.81);}}b.beam([x,fit.rise+fit.rail,0],[x,fit.rise+fit.rail,-fit.landing],.048,fit.metal,29,.8);b.beam([x,fit.rise,-fit.landing],[x,fit.rise+fit.rail,-fit.landing],.045,fit.metal,29,.8);}}
 Y.JianStair238={fit,cheek,build:buildStair};

 const previous=A.render,registration=Object.freeze({pickId:200,sourceX:26,sourceZ:9,base:.12});
 function pavement(points,width){const g=G.ribbon(points,width,.122),top=g.v.slice(),edges=new Map(),tag=p=>p.map(x=>x.toFixed(7)).join(',');for(let i=0;i<top.length;i+=24){const tri=[0,8,16].map(k=>top.slice(i+k,i+k+3));g.tri(...tri.map(p=>[p[0],0,p[2]]).reverse());for(let j=0;j<3;j++){const a=tri[j],z=tri[(j+1)%3],key=[tag(a),tag(z)].sort().join('|');if(edges.has(key))edges.delete(key);else edges.set(key,[a,z]);}}for(const [a,z]of edges.values())g.quad(z,a,[a[0],0,a[2]],[z[0],0,z[2]]);return g;}
 function approaches(root,door,n){const foot=[door[0]+n[0]*(fit.landing+fit.run),door[2]+n[1]*(fit.landing+fit.run)],road=Y.CAMPUS.features.find(f=>f.properties.id==='way/240832225');if(!road)throw Error('Jian approach road missing');let nearest=null;const pts=road.geometry.coordinates;for(let i=1;i<pts.length;i++){const a=pts[i-1],z=pts[i],v=[z[0]-a[0],z[1]-a[1]],t=Math.max(0,Math.min(1,((foot[0]-a[0])*v[0]+(foot[1]-a[1])*v[1])/(v[0]*v[0]+v[1]*v[1]))),q=[a[0]+t*v[0],a[1]+t*v[1]],dist=Math.hypot(q[0]-foot[0],q[1]-foot[1]);if(!nearest||dist<nearest.dist)nearest={q,dist};}const unit=nearest.q.map((v,i)=>(foot[i]-v)/nearest.dist),end=nearest.q.map((v,i)=>v+unit[i]*road.properties.width/2),low=M.apply(root,[H.lowX,0,registration.sourceZ,1]);return{main:[foot,[(foot[0]+end[0])/2+.5,(foot[1]+end[1])/2],end],low:[[low[0]+n[0]*.18,low[2]+n[1]*.18],[low[0]+n[0]*2.2,low[2]+n[1]*2.2],[foot[0],foot[1]+.5]],roadId:road.properties.id};}
 A.render=function(b,f,add){const result=previous.call(this,b,f,add);if(f.properties.pickId!==registration.pickId)return result;if(result.strategy!=='jian'||!result.frame||!result.scale)throw Error('Jian stair source frame changed');const observed=[result.frame.r,...result.frame.centre,...result.scale],expected=[.09927785542711298,-52.848,-278.8075,.6212800346295095,1.0068476066617453,.34012399434419577];if(observed.some((v,i)=>Math.abs(v-expected[i])>1e-8))throw Error('Jian stair registration requires review after source-frame drift');const root=new Float32Array([.618220865726471,0,-.06157808005809784,0,0,1.006847620010376,0,0,.03371134027838707,0,.3384492099285126,0,-52.88318634033203,0,-279.1607666015625,1]),door=M.apply(root,[registration.sourceX,0,registration.sourceZ,1]),angle=result.frame.r,n=[Math.sin(angle),Math.cos(angle)],id=b.id;b.id=registration.pickId;try{const paths=approaches(root,door,n);for(const key of['main','low'])b.e.add('jian238-approach-'+key,pavement(paths[key],key==='main'?1.65:1.40),M.identity(),'#c3bfaf',[7,registration.pickId,0,.1]);b.local(door[0]+n[0]*fit.landing,registration.base,door[2]+n[1]*fit.landing,angle,()=>buildStair(b));}finally{b.id=id;}return{...result,entry238:'draft-awaiting-facade-and-route-review'};};
 Y.JianEntry238={registration,approaches,pavement};
}

// --- 4. Gutters1121-311 (ex gutters1121-311.js) ---
{
 const prior=Y.Heritage31.render,pieces=[{key:'east',x:-451.10,z:-79.55644,r:68.161*PI/180+PI,L:2.90,H:.70,D:.86,curve:.07},{key:'west',x:-457.10,z:-78.81972,r:89.324*PI/180,L:3.02,H:.64,D:.78,curve:.045}];
 function ears(r){let ids=r.map((_,i)=>i),out=[],cross=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);while(ids.length>3){let found=false;for(let j=0;j<ids.length;j++){let a=ids[(j+ids.length-1)%ids.length],b=ids[j],c=ids[(j+1)%ids.length];if(cross(r[a],r[b],r[c])<=1e-10)continue;if(ids.some(k=>k!==a&&k!==b&&k!==c&&cross(r[a],r[b],r[k])>=-1e-10&&cross(r[b],r[c],r[k])>=-1e-10&&cross(r[c],r[a],r[k])>=-1e-10))continue;out.push([a,b,c]);ids.splice(j,1);found=true;break;}if(!found)throw Error('Gutter profile triangulation failed');}out.push(ids);return out;}
 function extrusion(r,L,curve,steps=24){const g=new G.Geometry(),point=(i,t)=>[-L/2+L*t,r[i][1],r[i][0]+curve*(1-(2*t-1)**2)];for(let k=0;k<steps;k++)for(let i=0;i<r.length;i++){const j=(i+1)%r.length;g.quad(point(i,(k+1)/steps),point(j,(k+1)/steps),point(j,k/steps),point(i,k/steps));}for(const t of ears(r)){g.tri(...t.map(i=>point(i,0)));g.tri(...t.slice().reverse().map(i=>point(i,1)));}return g;}
 Y.Heritage31.render=function(b,f){if(f.properties.pickId!==1121||f.properties.id!=='node/9706378260')return prior.call(this,b,f);const old=[b.origin,b.rotation,b.id,b.anim];try{b.id=1121;b.anim=0;for(const p of pieces){b.origin=[p.x,0,p.z];b.rotation=p.r;const d=p.D/2,h=p.H,ring=[[-d*.66,0],[d*.66,0],[d*.70,h*.12],[d*.91,h*.25],[d*.78,h*.43],[d*.89,h*.55],[d*.89,h*.64],[d,h*.77],[d,h],[d*.75,h],[d*.65,h*.86],[-d*.65,h*.86],[-d*.75,h],[-d,h],[-d,h*.77],[-d*.89,h*.64],[-d*.89,h*.55],[-d*.78,h*.43],[-d*.91,h*.25],[-d*.70,h*.12]],key='haiyantang1121-'+p.key+'-311';b.mesh(key,b.geo(key,()=>extrusion(ring,p.L,p.curve)),0,0,0,1,1,1,'#bbb6a6',10);for(const s of[-1,1])b.box(s*(p.L/2-.05),h*.93,0,.10,h*.14,p.D*.96,'#bbb6a6',10);for(const s of[-1,1])b.sphere(s*(p.L/2-.07),h*.27,p.curve*.06,.115,h*.24,d*.92,'#b5b09f',10,0,true);const shield=[[-.22,.37],[-.15,.28],[0,.23],[.15,.28],[.22,.37],[.18,.49],[.09,.50],[0,.59],[-.09,.50],[-.18,.49]],sk=key+'-shield',sg=b.geo(sk,()=>{const g=new G.Geometry();for(let i=0;i<shield.length;i++){let j=(i+1)%shield.length;const a=shield[i],c=shield[j],z=d*.9+p.curve;g.tri([0,.41,z+.045],[a[0],a[1],z+.045],[c[0],c[1],z+.045]);g.tri([0,.41,z-.04],[c[0],c[1],z-.04],[a[0],a[1],z-.04]);g.quad([a[0],a[1],z+.045],[a[0],a[1],z-.04],[c[0],c[1],z-.04],[c[0],c[1],z+.045]);}return g;});b.mesh(sk,sg,0,0,0,1,1,1,'#bbb6a6',10);}}finally{[b.origin,b.rotation,b.id,b.anim]=old;}};
 Y.Heritage1121Fit311={pieces,alias:'大水法石构件',name:'海晏堂引水槽',centre:[-454.10,-79.18808],scope:'one existing pick for both pieces; display fit; fine relief unresolved'};
}

// --- 5. Langrun374 Porch321 (ex langrun374-porch321.js) ---
{
 const previous=A.render,D={"origin":[-49.020531749999996,-473.277144],"rotation":0.13877714828431534,"mainRoof":[[-15.763594297430947,-4.193955593545497],[15.806899476984658,-3.301710015184276],[15.791973881515338,3.6441394119052744],[-15.83527906106906,3.851526196824496]],"centralRoof":[[-5.435,-4.29],[5.36,-4.29],[5.36,4.366],[-5.435,4.366]],"groundDatum":25.206406,"profiles":{"west":[[-2.25,3.6739761253394008],[-2.0,3.7334423874357228],[-1.75,3.8128879285921826],[-1.5,3.9418467465980456],[-1.25,4.109547614274913],[-1.0,4.277248481951752],[-0.75,4.444949349628622],[-0.5,4.5971696470128975],[-0.25,4.748377112928743],[0.0,4.906937484016339],[0.25,5.098555588310248],[0.5,5.290173692604107],[0.75,5.333808588040164],[1.0,5.180954122277505],[1.25,5.0280996565148754],[1.5,4.878727931827811],[1.75,4.733530553014557],[2.0,4.588333174201331],[2.25,4.4431357953880735],[2.5,4.297938416574819],[2.75,4.152741037761565],[3.0,4.007543658948336],[3.25,3.862346280135082],[3.5,3.7171489013218277],[3.75,3.577271480560551]],"central":[[-4.25,3.9718686375534418],[-4.0,4.0933146083578436],[-3.75,4.222830892470718],[-3.5,4.418117133631554],[-3.25,4.56070556568304],[-3.0,4.681412085103823],[-2.75,4.802118604524587],[-2.5,4.9228251239453655],[-2.25,5.043531643366151],[-2.0,5.19826484515314],[-1.75,5.360778044507839],[-1.5,5.52329124386258],[-1.25,5.687391624932566],[-1.0,5.860843736271271],[-0.75,6.034295847610014],[-0.5,6.207747958948758],[-0.25,6.381200070287463],[0.0,6.554652181626206],[0.25,6.44057238447872],[0.5,6.264197006762046],[0.75,6.087821629045333],[1.0,5.911446251328616],[1.25,5.737915947632381],[1.5,5.601343063320609],[1.75,5.464770179008841],[2.0,5.328197294697105],[2.25,5.191624410385337],[2.5,5.055051526073569],[2.75,4.918478641761805],[3.0,4.781905757450062],[3.25,4.6453328731382975],[3.5,4.508759988826533],[3.75,4.37218710451479],[4.0,4.234256607601722],[4.25,4.081268811186664]],"east":[[-2.25,3.624805502402424],[-2.0,3.7380304432349085],[-1.75,3.8955331134107496],[-1.5,4.059631109201547],[-1.25,4.223729104992337],[-1.0,4.387827100783099],[-0.75,4.551925096573889],[-0.5,4.714996611731102],[-0.25,4.860525460500881],[0.0,5.006054309270695],[0.25,5.151583158040506],[0.5,5.286890596713697],[0.75,5.145743012515098],[1.0,5.00944728625587],[1.25,4.873321342259921],[1.5,4.737590234790666],[1.75,4.601859127321411],[2.0,4.466128019852185],[2.25,4.330396912382934],[2.5,4.194665804913679],[2.75,4.058934697444428],[3.0,3.9232035899752056],[3.25,3.787472482505951],[3.5,3.6517413750366963]]},"openings":{"west":[-14.014304677927898,-10.946139048946506,-7.55741880201185],"central":[-3.5086830711432584,2.8566157710718545],"east":[8.378725061951156,11.538477724633474,14.53],"door":[-0.2115498579095363]},"body":{"west":-15.35,"east":15.35,"back":-3.15,"front":3.05,"centralWest":-5.36,"centralEast":5.36,"centralBack":-3.72,"centralFront":3.79,"plinth":0.5370985,"wallThickness":0.24},"tiles":{"spacing":0.31,"courseMaximum":0.36,"sectionFacets":8,"lipThickness":0.013},"limits":["Rigid translation only; no rescaling to old OSM dimensions.","Source photo shows a short stepped threshold; three step levels and exact tread dimensions are display fits, not measured evidence.","Front eight window groups and central passage are visible; lattice micro-pattern retains prior type-fit detail, not exact joinery evidence.","Back windows remain unverified inherited type fits; west gable openings unverified, east gable blank supported by east source view.","Low rear roof strips follow the sampled horizontal source envelope; surface construction and inaccessible joints are not surveyed.","Neighbor wing edge registration residuals0.816–1.856m remain open.","Roof/source registration and all dimensions are display fits; source capture date/current state unverified."],"sourceCentralRoof":[[-5.465278440730283,-4.325528651879778],[5.41340431618939,-4.251366363675866],[5.297485009608585,4.281357766812109],[-5.404903417871526,4.450751217644391]],"centralRoofFitLimit":"Rectified within0.13m of raw four central eave points; original source quad retained. Avoids submillimetre sliver folds in physical edge tiles; no anisotropic source scaling."},ID='way/1009052036',PREFIX='langrun374-porch321-',wall='#c1c0b4',wood='#854434',tile='#71756c';
 function profile(name,z){const p=D.profiles[name];if(z<=p[0][0])return p[0][1];for(let i=1;i<p.length;i++)if(z<=p[i][0]){const a=p[i-1],b=p[i],t=(z-a[0])/(b[0]-a[0]);return a[1]+t*(b[1]-a[1]);}return p[p.length-1][1];}
 const clip=Y.BuilderKit.clip;
 function quad(g,ps,n){const cr=M.cross(M.sub(ps[1],ps[0]),M.sub(ps[2],ps[0]));if(M.dot(cr,n)<0)ps.reverse();g.quad(...ps);}
 function skin(b,name,poly,height,mat=25,color=tile){const g=new G.Geometry(),z0=Math.min(...poly.map(p=>p[1])),z1=Math.max(...poly.map(p=>p[1])),N=Math.ceil((z1-z0)/.125);for(let i=0;i<N;i++){let p=clip(clip(poly,1,z0+(z1-z0)*i/N,true),1,z0+(z1-z0)*(i+1)/N,false);if(p.length<3)continue;if(F.area([...p,p[0]])>0)p.reverse();for(let k=1;k<p.length-1;k++)for(const under of[false,true]){let vs=[p[0],p[k],p[k+1]].map(q=>[q[0],height(q[1])-(under?.075:0),q[1]]);if(under)vs.reverse();const cr=M.cross(M.sub(vs[1],vs[0]),M.sub(vs[2],vs[0]));if(Math.hypot(...cr)>1e-9)g.tri(...vs);}}for(let i=0;i<poly.length;i++){const a=poly[i],c=poly[(i+1)%poly.length],count=Math.ceil(Math.hypot(c[0]-a[0],c[1]-a[1])/.125);for(let j=0;j<count;j++){const at=t=>[a[0]+(c[0]-a[0])*t,a[1]+(c[1]-a[1])*t],p=at(j/count),q=at((j+1)/count);quad(g,[[p[0],height(p[1]),p[1]],[q[0],height(q[1]),q[1]],[q[0],height(q[1])-.075,q[1]],[p[0],height(p[1])-.075,p[1]]],[c[1]-a[1],0,a[0]-c[0]]);}}b.mesh(PREFIX+'roof-support-'+name,g,0,0,0,1,1,1,color,mat,2);}
 function roof(b,name,poly,ridge){const height=z=>profile(name,z);skin(b,name,poly,height);for(const front of[false,true]){const p=clip(poly,1,ridge,front);if(p.length<3)continue;Y.RoofTiles.render(b,{name:name+(front?'-front':'-back'),axis:1,p,y:q=>height(q[1])},{origin:[0,0],rotation:0,key:PREFIX+'physical',color:tile,eaveHigh:front,offset:.075});}}
 function wallRun(b,name,lo,hi,z,top,holes=[]){const B=D.body,bot=B.plinth,th=B.wallThickness;let stops=[lo,hi];for(const h of holes)stops.push(Math.max(lo,h.x-h.w/2),Math.min(hi,h.x+h.w/2));stops=[...new Set(stops)].filter(x=>x>=lo&&x<=hi).sort((a,b)=>a-b);for(let i=1;i<stops.length;i++){const a=stops[i-1],c=stops[i],x=(a+c)/2;if(c-a<1e-6)continue;const h=holes.find(q=>x>q.x-q.w/2-1e-6&&x<q.x+q.w/2+1e-6);for(const [y0,y1]of h?[[bot,h.lo],[h.hi,top]]:[[bot,top]])if(y1-y0>1e-6)b.box(x,(y0+y1)/2,z,c-a,y1-y0,th,wall,24,.55);}}
 function endGable(b,name,x,z0,z1,base,profileName){const g=new G.Geometry(),N=Math.ceil((z1-z0)/.125),n=[x>0?1:-1,0,0];for(let i=0;i<N;i++){const a=z0+(z1-z0)*i/N,c=z0+(z1-z0)*(i+1)/N,ya=profile(profileName,a)-.075,yc=profile(profileName,c)-.075;if(Math.min(ya,yc)<=base)continue;quad(g,[[x,base,a],[x,base,c],[x,yc,c],[x,ya,a]],n);quad(g,[[x-n[0]*.16,base,c],[x-n[0]*.16,base,a],[x-n[0]*.16,ya,a],[x-n[0]*.16,yc,c]],n.map(v=>-v));}b.mesh(PREFIX+'gable-'+name,g,0,0,0,1,1,1,wall,24,.65);}
 function ridgeCap(b){const g=new G.Geometry(),half=5.36,N=60,radius=.11,section=12,level=x=>6.64+.34*Math.pow(Math.abs(x)/half,16);for(let i=0;i<N;i++){const x0=-half+2*half*i/N,x1=-half+2*half*(i+1)/N;for(let k=0;k<section;k++){const a=k*PI*2/section,c=(k+1)*PI*2/section,p=(x,t)=>[x,level(x)+radius*Math.cos(t),.037+radius*Math.sin(t)];quad(g,[p(x0,a),p(x1,a),p(x1,c),p(x0,c)],[0,Math.cos((a+c)/2),Math.sin((a+c)/2)]);}}for(const x of[-half,half])for(let k=0;k<section;k++){const a=k*PI*2/section,c=(k+1)*PI*2/section,ps=[[x,level(x),.037],[x,level(x)+radius*Math.cos(a),.037+radius*Math.sin(a)],[x,level(x)+radius*Math.cos(c),.037+radius*Math.sin(c)]];if(M.dot(M.cross(M.sub(ps[1],ps[0]),M.sub(ps[2],ps[0])),[Math.sign(x),0,0])<0)ps.reverse();g.tri(...ps);}b.mesh(PREFIX+'source-fitted-central-ridge-cap',g,0,0,0,1,1,1,'#858679',25,2);}
 A.render=function(b,f,add){if(f.properties.id!==ID||f.properties.pickId!==374)return previous.call(this,b,f,add);
  const rows=[],old=b.e.add,desc=Object.getOwnPropertyDescriptor(b.e,'add'),savedID=b.id,capture=(k,g,m,c,p,uv)=>rows.push({k,g,m:new Float32Array(m),c,p:[...p],uv});let result;
  try{b.e.add=capture;result=previous.call(this,b,{...f,properties:{...f.properties,height:7.1,floors:1}},(k,g,c,mat,id)=>capture(k,g,M.identity(),c,[mat,id,0,0]));}finally{if(desc)Object.defineProperty(b.e,'add',desc);else delete b.e.add;}
  const oldFrame=result.frame,oldRoot=M.transform([oldFrame.centre[0],0,oldFrame.centre[1]],[1,1,1],oldFrame.r),inverse=M.inverse(oldRoot),root=M.transform([D.origin[0],0,D.origin[1]],[1,1,1],D.rotation),B=D.body;
  const windows=rows.filter(r=>/v30-v17-(glass|window-frame|lattice)$/.test(r.k)).map(r=>({...r,lm:M.multiply(inverse,r.m)})),prototype=windows.filter(r=>Math.abs(r.lm[12])<1.5&&r.lm[14]>3.2);if(prototype.length!==16)throw Error('374 prior lattice source changed');
  const originalGlass=prototype.find(r=>r.p[0]===5),originalWidth=Math.hypot(originalGlass.lm[0],originalGlass.lm[1],originalGlass.lm[2]),frontZ=originalGlass.lm[14];
  function windowAt(x,z,width){const delta=M.multiply(M.transform([x,0,z-frontZ],[1,1,1],0),M.transform([0,0,0],[width/originalWidth,1,1],0));for(const r of prototype)old.call(b.e,PREFIX+'retained-lattice-'+r.k,r.g,M.multiply(root,M.multiply(delta,r.lm)),r.c,r.p,r.uv);}
  let rearKept=0,westKept=0,eastRemoved=0;for(const r of windows){const x=r.lm[12],z=r.lm[14];if(z<-3.2&&Math.abs(x)<15){const lm=new Float32Array(r.lm);lm[14]+=Math.abs(x)<5.36?B.centralBack+frontZ:B.back+frontZ;old.call(b.e,PREFIX+'retained-rear-'+r.k,r.g,M.multiply(root,lm),r.c,r.p,r.uv);rearKept++;}else if(x<-15){const lm=new Float32Array(r.lm);lm[12]+=B.west-(-15.634872573959946);old.call(b.e,PREFIX+'retained-west-'+r.k,r.g,M.multiply(root,lm),r.c,r.p,r.uv);westKept++;}else if(x>15)eastRemoved++;}
  b.id=374;
  try{b.local(D.origin[0],0,D.origin[1],D.rotation,()=>{
   for(const [x0,x1,z0,z1]of[[B.west,B.centralWest,B.back,B.front],[B.centralWest,B.centralEast,B.centralBack,B.centralFront],[B.centralEast,B.east,B.back,B.front]])b.box((x0+x1)/2,B.plinth/2,(z0+z1)/2,x1-x0,B.plinth,z1-z0,'#a3a599',10,.1);
   const hole=(x,w)=>({x,w,lo:1.34274614,hi:3.07176173}),frontH=[...D.openings.west,...D.openings.east].map(x=>hole(x,1.55)),centerH=D.openings.central.map(x=>hole(x,2.64)),door={x:D.openings.door[0],w:2.70,lo:B.plinth,hi:3.55};
   wallRun(b,'front-west',B.west,B.centralWest,B.front,profile('west',B.front)-.075,frontH);wallRun(b,'front-east',B.centralEast,B.east,B.front,profile('east',B.front)-.075,frontH);wallRun(b,'front-central',B.centralWest,B.centralEast,B.centralFront,profile('central',B.centralFront)-.075,[...centerH,door]);
   const backCenters=Array.from({length:7},(_,i)=>(i-3)*31.269745147919892/7),backH=backCenters.map(x=>hole(x,originalWidth));wallRun(b,'back-west',B.west,B.centralWest,B.back,profile('west',-2.25)-.02-.075+.002,backH);wallRun(b,'back-east',B.centralEast,B.east,B.back,profile('east',-2.25)-.02-.075+.002,backH);wallRun(b,'back-central',B.centralWest,B.centralEast,B.centralBack,profile('central',B.centralBack)-.075,backH);
   for(const side of[-1,1]){const x=side<0?B.west:B.east;b.local(x,0,0,PI/2,()=>wallRun(b,'end',-B.front,-B.back,0,3.44,side<0?[-1.6202036,1.6202036].map(z=>hole(z,1.92)):[]));endGable(b,side<0?'west':'east',x,B.back,B.front,3.44,side<0?'west':'east');for(const [z0,z1]of[[B.centralBack,B.back],[B.front,B.centralFront]])b.box(side*5.36,2.36,(z0+z1)/2,.24,3.64,z1-z0,wall,24,.55);endGable(b,'raised-'+side,side*5.36,B.centralBack,B.centralFront,3.3,'central');}
   for(const x of[door.x-door.w/2-.09,door.x+door.w/2+.09])b.box(x,2.09,B.centralFront+.16,.18,3.10,.22,wood,6,1);
   b.box(door.x,3.65,B.centralFront+.15,door.w+.36,.20,.26,wood,6,1);
   for(let i=0;i<3;i++){const h=B.plinth*(i+1)/3,depth=(3-i)*.34;b.box(door.x,h/2,B.centralFront+depth/2,3.3,h,depth,'#a3a599',10,.1);}
   let west=clip(D.mainRoof,0,D.centralRoof[0][0],false),east=clip(D.mainRoof,0,D.centralRoof[1][0],true);
   for(const [name,p]of[['west',west],['east',east]]){const back=clip(p,1,-2.25,false);skin(b,name+'-rear-strip',back,z=>profile(name,-2.25)-.02,24,'#969a90');roof(b,name,clip(p,1,-2.25,true),name==='west'?.70:.50);}
   roof(b,'central',D.centralRoof,.037);ridgeCap(b);
  });
  for(const x of[...D.openings.west,...D.openings.east])windowAt(x,B.front+.085,1.55);for(const x of D.openings.central)windowAt(x,B.centralFront+.085,2.64);
  }finally{b.id=savedID;}
  const out={id:ID,source:result.source,sourceScope:'Source-scaled south range with central raised block; inherited rear/west and lattice joinery remain type fits',rawOSMFrame:oldFrame,modelFrame:{originXZ:D.origin,rotation:D.rotation},strategy:'langrun374-source-porch321',heightFit:7.1,floors:1,sourceScale:1,sourceTranslation:[3.4,3.2],frontWindowGroups:8,centralDoorway:true,sideRoofRidgeRange:[5.25,5.40],centralRoofRidgeBody:6.55,centralCapMax:7.09,retainedRearRecords:rearKept,retainedWestRecords:westKept,sourceBlankEastRemoved:eastRemoved,physicalTiles:true,rawOSMUnmodified:true,visualAcceptance:false,limits:D.limits};Y.Langrun374Porch321.last=out;return out;
 };Y.Langrun374Porch321={fit:D,profile,clip,skin};
}

// --- 6. Dorm45 Canopy338 (ex dorm45-canopy338.js) ---
{
 const previous=A.render,feature=Y.CAMPUS.features.find(f=>f.properties.pickId===141);feature.properties.renderBounds46=[-398,448,-313,493];
 const outline=[[-379.569,484.937],[-323.217,482.655],[-322.072,489.272],[-379.569,491.782]],height=2.65,rise=.32;
 const point=(u,v)=>{const a=outline[0].map((x,k)=>x+(outline[1][k]-x)*u),b=outline[3].map((x,k)=>x+(outline[2][k]-x)*u);return a.map((x,k)=>x+(b[k]-x)*v);};
 function render(b,f,add){const id=f.properties.pickId,roof=new G.Geometry(),underside=new G.Geometry(),edges=new G.Geometry(),h=v=>height+rise*Math.sin(PI*v),vertex=(u,v,offset=0)=>{const p=point(u,v);return[p[0],h(v)+offset,p[1]];};
  for(let i=0;i<24;i++)for(let j=0;j<12;j++){const u=i/24,U=(i+1)/24,v=j/12,V=(j+1)/12;roof.quad(vertex(u,v),vertex(u,V),vertex(U,V),vertex(U,v));underside.quad(vertex(u,v,-.08),vertex(U,v,-.08),vertex(U,V,-.08),vertex(u,V,-.08));}
  for(let j=0;j<12;j++){const v=j/12,V=(j+1)/12;for(const u of[0,1])edges.quad(vertex(u,v),vertex(u,V),vertex(u,V,-.08),vertex(u,v,-.08));}
  for(const v of[0,1])edges.quad(vertex(0,v),vertex(1,v),vertex(1,v,-.08),vertex(0,v,-.08));
  add('d45-338-south-roof',roof,'#899a9a',29,id);add('d45-338-south-soffit',underside,'#879493',29,id);add('d45-338-south-edge',edges,'#798582',29,id);
  const old=b.e.add;b.e.add=function(k,...args){return old.call(this,'d45-338-south-support-'+k,...args);};
  try{b.id=id;for(let n=0;n<=12;n++)for(const v of[.10,.90]){const u=.015+n*.97/12,p=point(u,v),top=h(v)-.075;b.box(p[0],top/2,p[1],.13,top,.13,'#788e86',29);}}finally{b.e.add=old;}
  return{roofFootprint:outline,displayFit:true,basementPortalModeled:false};
 }
 A.render=function(b,f,add){const result=previous.call(this,b,f,add);if(f.properties.id==='way/272303341'&&f.properties.pickId===141)render(b,f,add);return result;};
 Y.Dorm45Canopy338={outline,point,render,height,rise};
}

// --- 7. EastField338 (ex eastfield338.js) ---
{
 const previous=Y.Refinements41?.sport,field=Y.CAMPUS.features.find(f=>f.properties.pickId===49),fr=Y.ArchitectureAdapter.frame(field.geometry);
 field.properties.architecture={...field.properties.architecture,summary:'南北并列的两块东西向足球场'};
 field.properties.scopeNote='两块独立球场按公开正射影像拟合朝向和相邻关系；划线、尺寸与灯位为显示拟合，非测绘。';
 const climbing=Y.CAMPUS.features.find(f=>f.properties.pickId===177);climbing.properties.architecture={...climbing.properties.architecture,summary:'连续白色岩壁 · 波纹雨棚与红黑条带'};climbing.properties.scopeNote='2025年校方照片支持有棚连续岩壁；在原地图场址内配准，墙脚、尺寸、岩点与绳线为显示拟合。';
 const zoneFeature=Y.CAMPUS.features.find(f=>f.properties.pickId===768);zoneFeature.properties.scopeNote='按公开正射影像扩展显示地面，与两块球场北侧相邻；细网格及设施尺度仍为拟合。';
 const fit={centre:fr.centre.slice(),rotation:fr.r,pitches:[{z:-35,length:88,width:60},{z:29,length:88,width:60}],zone:[-51,-117,46,-67],shed:[-60,-101,12,29],tower:[114.5,-291],sourceGeometryPreserved:true,dimensionsSurveyed:false,apparatusCurrentDetailVerified:false,wallReferenceYear:2025,wallCanopySameObject:true};
 const world=(x,z)=>[fr.centre[0]+x*Math.cos(fr.r)+z*Math.sin(fr.r),fr.centre[1]-x*Math.sin(fr.r)+z*Math.cos(fr.r)];
 const zone={type:'Polygon',coordinates:[[[114.537,-308.185],[209.373,-323.472],[220.368,-286.282],[125.303,-263.238],[114.537,-308.185]]]};
 function surfaceGeometry(f){return f.properties.pickId===768?zone:null;}
 function football(b){for(const [i,p]of fit.pitches.entries())b.local(0,0,p.z,0,()=>{
  const l=p.length,w=p.width;for(let k=0;k<14;k++)b.box(-l/2+(k+.5)*l/14,.225,0,l/14,.025,w,k%2?'#7d9b76':'#879f7c',0);
  const g=new G.Geometry(),line=points=>g.v.push(...G.ribbon(points,.12,.253,false).v),arc=(x,z,r,a=0,c=2*PI)=>line(Array.from({length:65},(_,j)=>[x+r*Math.cos(a+(c-a)*j/64),z+r*Math.sin(a+(c-a)*j/64)]));
  line([[-l/2,-w/2],[l/2,-w/2],[l/2,w/2],[-l/2,w/2],[-l/2,-w/2]]);line([[0,-w/2],[0,w/2]]);arc(0,0,9.15);arc(0,0,.16);
  for(const s of[-1,1]){const x=s*l/2;for(const [ww,d]of[[36,14],[16,5]])line([[x,-ww/2],[x-s*d,-ww/2],[x-s*d,ww/2],[x,ww/2]]);arc(x-s*10,0,.16);const angle=Math.acos(4/9.15);arc(x-s*10,0,9.15,s<0?-angle:PI-angle,s<0?angle:PI+angle);for(const z of[-3.66,3.66]){b.beam([x,.25,z],[x,2.69,z],.065,'#e8e8db',29);b.beam([x,2.69,z],[x+s*2,.25,z],.045,'#bcc6bd',29);}b.beam([x,2.69,-3.66],[x,2.69,3.66],.065,'#e8e8db',29);for(let z=-3.6;z<=3.6;z+=.4)b.beam([x+s*2,.26,z],[x,2.65,z],.012,'#c7d0be',29);for(let y=.4;y<2.69;y+=.35)b.beam([x+s*2*(1-(y-.25)/2.44),y,-3.66],[x+s*2*(1-(y-.25)/2.44),y,3.66],.012,'#c7d0be',29);}
  for(const sx of[-1,1])for(const sz of[-1,1]){const a=sx<0?(sz<0?0:-PI/2):(sz<0?PI/2:PI);arc(sx*l/2,sz*w/2,1,a,a+PI/2);}
  b.mesh('eastfield338-pitch-'+i,g,0,0,0,1,1,1,'#e9e9d9',10);
 });
 for(const x of[-42,42])for(const z of[-64,64]){b.cyl(x,.2,z,.15,16,'#8a9790',10,1,29);b.box(x,16,z,3,.35,.3,'#8a9790',29);for(const dx of[-.9,0,.9])b.box(x+dx,16.3,z,.62,.62,.18,'#d9e0d5',29);}
 }
 function outdoor(b){const grid=new G.Geometry();for(let x=-32;x<=36;x+=4)grid.v.push(...G.ribbon([[x,-86],[x,-67]],.08,.225,false).v);for(let z=-86;z<=-67;z+=4)grid.v.push(...G.ribbon([[-32,z],[36,z]],.08,.225,false).v);b.mesh('eastfield338-visible-grid',grid,0,0,0,1,1,1,'#928b78',7);}
 function climbingWall(b){
  b.local(114.5,0,-291,fr.r,()=>{
   const panels=[],length=28,segments=[[-9.5,9,12.8],[0,10,15],[9.5,9,12.8]];
   for(const [z,w,h]of segments){
    b.box(-1,h/2+.2,z,1.2,h,w,'#c8cbc7',24);b.box(.9,h+.45,z,6.4,.18,w+.8,'#78898b',29);
    for(let q=-w/2-.3;q<w/2+.35;q+=.24)b.beam([-2.3,h+.56,z+q],[4.1,h+.56,z+q],.035,'#8c9999',29);
    for(const zz of[z-w/2+.3,z+w/2-.3]){b.beam([-.3,h-.5,zz],[3.5,h+.35,zz],.08,'#8d9998',29);b.beam([3.4,h-.1,zz],[3.4,h+.35,zz],.055,'#a5afad',29);}
    b.beam([3.45,h+.36,z-w/2],[3.45,h+.36,z+w/2],.07,'#859593',29);
    for(let row=0;row<Math.ceil(h/2);row++)for(let col=0;col<3;col++){
     const hh=Math.min(2,h-row*2),zz=z+(col-1)*w/3,xx=.02+(col===1&&row>2?.42:0);
     b.box(xx,.2+row*2+hh/2,zz,.20,hh-.025,w/3-.025,'#d7d9d1',24);
     if(z===0)panels.push({x:xx+.102,y0:.2+row*2+.0125,y1:.2+row*2+hh-.0125,z0:zz-w/6+.0125,z1:zz+w/6-.0125});
     for(let j=0;j<5;j++){const yy=.42+row*2+j*(hh-.35)/5,zc=zz+Math.sin(row*9+col*7+j)*w*.105;b.sphere(xx+.18,yy,zc,.10,.10+j*.016,.13,['#8b9b73','#698e95','#aa8571','#8691a0','#b49e6a'][j],29);}
    }
    for(const zz of[z-w*.28,z+w*.28])b.beam([.3,.28,zz],[.3,h-.15,zz],.016,'#d0ccb8',29);
   }
   const clip=(poly,axis,edge,sign)=>{const out=[];for(let i=0;i<poly.length;i++){const a=poly[i],c=poly[(i+1)%poly.length],da=(a[axis]-edge)*sign,dc=(c[axis]-edge)*sign;if(da>=-1e-9)out.push(a);if((da>=0)!==(dc>=0)){const t=da/(da-dc);out.push(a.map((v,k)=>k===axis?edge:v+t*(c[k]-v)));}}return out;};
   const band=(key,color,points)=>{const g=new G.Geometry();for(const tri of F.capTriangles([[...points,points[0]]]))for(const panel of panels){let poly=tri;for(const [axis,edge,sign]of[[0,panel.y0,1],[0,panel.y1,-1],[1,panel.z0,1],[1,panel.z1,-1]])poly=clip(poly,axis,edge,sign);for(let i=1;i+1<poly.length;i++){let q=[poly[0],poly[i],poly[i+1]],area=(q[1][0]-q[0][0])*(q[2][1]-q[0][1])-(q[1][1]-q[0][1])*(q[2][0]-q[0][0]);if(Math.abs(area)<1e-9)continue;if(area<0)[q[1],q[2]]=[q[2],q[1]];g.tri(...q.map(p=>[panel.x,p[0],p[1]]));}}b.mesh(key,g,0,0,0,1,1,1,color,24);};
   band('eastfield338-rock-dark','#41494c',[[.3,-3.2],[6,-2.4],[10,0],[14.8,-1.7],[14.8,-.5],[10,1.2],[6,-1],[.3,-1.8]]);
   band('eastfield338-rock-red','#bd615d',[[.3,-3.7],[6,-2.9],[10,-.5],[14.8,-2.2],[14.8,-1.7],[10,0],[6,-2.4],[.3,-3.2]]);
   b.box(3.5,.245,0,5,.09,length,'#8ca4a1',7);
  });
 }
 if(Y.Refinements41)Y.Refinements41.sport=function(b,f){if(![49,177,768].includes(f.properties.pickId))return previous.call(this,b,f);const saved=[b.origin,b.rotation,b.id,b.anim];try{b.id=f.properties.pickId;if(f.properties.pickId===177){climbingWall(b);}else{b.local(fr.centre[0],0,fr.centre[1],fr.r,()=>{if(f.properties.pickId===49)football(b);else outdoor(b);});if(f.properties.pickId===768)previous.call(this,b,f);}return{strategy:'eastfield338',sourceGeometryPreserved:true,dimensionsSurveyed:false};}finally{[b.origin,b.rotation,b.id,b.anim]=saved;}};
 Y.EastField338={fit,world,surfaceGeometry};
}
})(YY);
