/* Consolidated M2c1 Stage-1 Heritage & Perimeter: Foreign389 north entry, Northeast22
   west entry, Heritage31, Centenary1127, Heritage33, and Fences35. */
(function(Y){'use strict';
const A=Y.Architecture30,M=Y.M,G=Y.Geo,F=Y.Footprints,P=Y.Builder.prototype,PI=Math.PI,TAU=2*PI;
const {cutRecordWorld}=Y.M2c1BakeCore;

// Shared boulder loft with Catmull-Rom spline + averaged smooth vertex normals + XY UV.
function sculptBoulder(b,key,profile,centerY,ringsSpec,color,opts){
 const {subdiv=7,seed=1,footY=-.18,footStart=.04,footSpan=.34,roughScale=[.004,.022],zRough=[.2,.75],freq=[3.1,1.7,1.73,.9],zBias=.002,part=undefined,centerFirst=true,useSin2=false}=opts;
 const g=b.geo(key,()=>{
  const a=new G.Geometry(),outline=[];
  for(let i=0;i<profile.length;i++)for(let j=0;j<subdiv;j++){
   const t=j/subdiv,ps=[-1,0,1,2].map(k=>profile[(i+k+profile.length)%profile.length]);
   outline.push([0,1].map(k=>.5*((2*ps[1][k])+(-ps[0][k]+ps[2][k])*t+(2*ps[0][k]-5*ps[1][k]+4*ps[2][k]-ps[3][k])*t*t+(-ps[0][k]+3*ps[1][k]-3*ps[2][k]+ps[3][k])*t*t*t)));
  }
  const rings=ringsSpec.map(([scale,depth],l)=>outline.map(([x,y],i)=>{
   const fn2=useSin2?Math.sin:Math.cos;
   const rough=(Math.sin(i*freq[0]+l*freq[1]+seed)+fn2(i*freq[2]+seed*freq[3]))*(l===0?roughScale[0]:roughScale[1]);
   const oldY=(y-centerY)*scale+centerY,foot=M.clamp((y-footStart)/footSpan,0,1);
   return[x*scale+rough,footY+(oldY-footY)*foot,depth+rough*(l===0?zRough[0]:zRough[1])];
  }));
  const frontZ=ringsSpec[0][1]+zBias,backZ=ringsSpec[ringsSpec.length-1][1];
  for(let i=0;i<outline.length;i++){
   const j=(i+1)%outline.length;
   a.tri([0,centerY,frontZ],rings[0][j],rings[0][i]);
   a.tri([0,centerY,backZ],rings[rings.length-1][i],rings[rings.length-1][j]);
   for(let k=0;k<rings.length-1;k++)a.quad(rings[k][i],rings[k][j],rings[k+1][j],rings[k+1][i]);
  }
  const sums=new Map(),vk=p=>p.map(x=>x.toFixed(9)).join(',');
  for(let t=0;t<a.v.length;t+=24){const p=[0,8,16].map(k=>a.v.slice(t+k,t+k+3)),n=M.cross(M.sub(p[1],p[0]),M.sub(p[2],p[0]));for(const q of p){const k=vk(q);sums.set(k,M.add(sums.get(k)||[0,0,0],n));}}
  for(let i=0;i<a.v.length;i+=8){const n=M.norm(sums.get(vk(a.v.slice(i,i+3))));for(let j=0;j<3;j++)a.v[i+3+j]=n[j];a.v[i+6]=a.v[i];a.v[i+7]=a.v[i+1];}
  return a;
 });
 if(part!==undefined)b.mesh(key,g,0,0,0,1,1,1,color,22,part);
 else b.mesh(key,g,0,0,0,1,1,1,color,22);
}

function croppedAtlasSign(b,key,text,font,color,w,h,x,y,z,part){
 b.heritage31Crops??=new Map();
 let info=b.heritage31Crops.get(key);
 if(!info){
  const k=b.nSigns++,px=k%8*512,py=Math.floor(k/8)*128,ctx=b.ctx;
  ctx.save();ctx.clearRect(px,py,512,128);ctx.beginPath();ctx.rect(px+8,py+8,496,112);ctx.clip();
  ctx.textAlign='left';ctx.textBaseline='alphabetic';ctx.font=font;
  const m=ctx.measureText(text),left=m.actualBoundingBoxLeft??0,right=m.actualBoundingBoxRight??m.width;
  const asc=m.actualBoundingBoxAscent??68,desc=m.actualBoundingBoxDescent??16,iw=Math.max(right+left,1),ih=Math.max(asc+desc,1);
  ctx.fillStyle=color;ctx.fillText(text,px+(512-iw)/2+left,py+(128-ih)/2+asc);ctx.restore();
  const pad=8,l=(512-iw)/2-pad,t=(128-ih)/2-pad,cw=iw+2*pad,chBox=ih+2*pad;
  const uv=[(px+l)/4096,1-(py+t+chBox)/4096,cw/4096,chBox/4096];
  info={uv,w:w*cw/iw,h:h*chBox/ih};b.heritage31Crops.set(key,info);b.signs.set(key,uv);
 }
 b.mesh('plane',b.geo('plane',G.plane),x,y,z,info.w,info.h,1,'#ffffff',8,part,0,info.uv);
}

// --- 1. Foreign389 North133 (ex foreign389-north133.js) ---
{
 const previous=A.render,ID='way/1009052052';
 const fit={center:[212,-554.1837046897399],angle:-PI+Math.atan2(2.376,19.532),width:6.2,level:2.5,head:5.3,landing:[-.5,2,0,1.8],steps:12,foot:-5.2};
 const cuts=[{min:[-3.1,.02,-2.45],max:[3.1,5.3,.3]}];
 function frame(){const centre=fit.center,r=fit.angle,c=Math.cos(r),s=Math.sin(r);return{centre,r,local:p=>[(p[0]-centre[0])*c-(p[2]-centre[1])*s,p[1],(p[0]-centre[0])*s+(p[2]-centre[1])*c],world:(u,y,v)=>[centre[0]+c*u+s*v,y,centre[1]-s*u+c*v]};}
 function replaceMethod(o,k,v){const d=Object.getOwnPropertyDescriptor(o,k);Object.defineProperty(o,k,d&&'value'in d?{...d,value:v}:{value:v,writable:true,configurable:true,enumerable:d?d.enumerable:true});return()=>{if(d)Object.defineProperty(o,k,d);else delete o[k];};}
 function entry(b,fr){const old=b.id;b.id=389;const box=(key,x,y,z,w,h,d,c='#a4a69e',mat=24)=>b.mesh('f389-n133-'+key,b.geo('f389-n133-box',G.box),x,y,z,w,h,d,c,mat);
  try{b.local(fr.centre[0],0,fr.centre[1],fr.r,()=>{
   const metal='#adb8b5',glass='#496b75';
   box('inside-floor',0,1.25,-1.175,6.2,2.5,2.35);box('inside-back',0,3.9,-2.4,6.2,2.8,.1,'#424b49',20);box('inside-ceiling',0,5.36,-1.175,6.44,.12,2.59);
   for(const s of[-1,1])box('reveal-'+s,s*3.16,3.9,-1.175,.12,2.8,2.59);
   box('landing',.75,1.25,.9,2.5,2.5,1.8);
   const step=(-.5-fit.foot)/fit.steps;
   for(let i=0;i<fit.steps;i++){const height=(i+1)*fit.level/fit.steps;box('step-'+i,fit.foot+(i+.5)*step,height/2,.9,step,height,1.8);}
   for(const [key,lo,hi]of[['east-fixed',-3.1,-.5],['leaf-east',-.5,.75],['leaf-west',.75,2],['west-fixed',2,3.1]])box(key,(lo+hi)/2,3.65,-.12,hi-lo,2.3,.045,glass,5);
   box('transom-glass',0,5.05,-.12,6.2,.5,.045,glass,5);
   for(const x of[-3.1,-.5,.75,2,3.1])box('frame-v-'+x,x,3.9,-.055,.065,2.8,.11,metal,29);
   for(const y of[2.47,4.8,5.27])box('frame-h-'+y,0,y,-.055,6.2,.06,.11,metal,29);
   for(const x of[-.5,.75,2])box('platform-post-'+x,x,3.025,1.76,.045,1.05,.045,metal,29);
   box('west-rear-post',2,3.025,.08,.045,1.05,.045,metal,29);
   for(const h of[.24,.49,.74,1.05]){b.beam([-.5,2.5+h,1.76],[2,2.5+h,1.76],.04,metal,29);b.beam([2,2.5+h,1.76],[2,2.5+h,.08],.04,metal,29);b.beam([fit.foot,fit.level/fit.steps+h,1.76],[-.5,2.5+h,1.76],.04,metal,29);}
   for(let i=0;i<fit.steps;i+=3){const x=fit.foot+(i+.5)*step,y=(i+1)*fit.level/fit.steps;const top=fit.level/fit.steps+1.05+(x-fit.foot)/(-.5-fit.foot)*(fit.level-fit.level/fit.steps);box('stair-post-'+i,x,(y+top)/2,1.76,.045,top-y,.045,metal,29);}
  });}finally{b.id=old;}
 }
 A.render=function(b,f,add){if(f.properties.id!==ID||f.properties.pickId!==389)return previous.call(this,b,f,add);const ring=f.geometry.coordinates[0];if(JSON.stringify(ring[5])!==JSON.stringify([225.056,-555.772])||JSON.stringify(ring[6])!==JSON.stringify([205.524,-553.396]))throw Error('389 north source edge changed; re-register');
  const old=b.e.add,oldWindow=b.window,rows=[],fr=frame();let removedWindowGroups=0;
  const restoreWindow=replaceMethod(b,'window',function(...args){const emit=this.e.add,group=[],restoreEmit=replaceMethod(this.e,'add',function(k,g,m,c,p,uv){group.push({k,g,m:new Float32Array(m),c,p:[...p],uv});});try{oldWindow.apply(this,args);}finally{restoreEmit();}
   const bb=[Infinity,Infinity,Infinity,-Infinity,-Infinity,-Infinity];for(const r of group)for(let i=0;i<r.g.v.length;i+=8){const q=fr.local(M.apply(r.m,[...r.g.v.slice(i,i+3),1]));for(let j=0;j<3;j++){bb[j]=Math.min(bb[j],q[j]);bb[j+3]=Math.max(bb[j+3],q[j]);}}
   const c=cuts[0],overlap=[0,1,2].every(j=>bb[j]<c.max[j]&&bb[j+3]>c.min[j]);if(overlap){removedWindowGroups++;return;}for(const r of group)emit.call(this.e,r.k,r.g,r.m,r.c,r.p,r.uv);});
  let result,restoreAdd;try{restoreAdd=replaceMethod(b.e,'add',function(k,g,m,c,p,uv){rows.push({k,g,m:new Float32Array(m),c,p:[...p],uv});});result=previous.call(this,b,f,add);}finally{if(restoreAdd)restoreAdd();restoreWindow();}
  let changed=0;for(let i=0;i<rows.length;i++){const r=rows[i],g=cutRecordWorld(r,fr,cuts);if(g){changed++;if(g.v.length)old.call(b.e,'f389-n133-retained-'+i,g,M.identity(),r.c,r.p,r.uv);}else old.call(b.e,r.k,r.g,r.m,r.c,r.p,r.uv);}
  entry(b,fr);return{...result,north133:{cutRecords:changed,removedWindowGroups,fit,upperOpenStairBaysImplemented:false,dimensionsMeasured:false,doorHardwareVerified:false}};
 };
 Y.Foreign389North133={frame,fit,cuts};
}

// --- 2. Northeast22 Candidate (ex northeast22-candidate.js) ---
{
 const prior=A.render,ID='relation/14320159';
 const PP=[303.491,-617.396],QQ=[293.345,-675.756],L=Math.hypot(QQ[0]-PP[0],QQ[1]-PP[1]),U=[(QQ[0]-PP[0])/L,(QQ[1]-PP[1])/L],N=[U[1],-U[0]],R=Math.atan2(N[0],N[1]);
 const E={along:10.8,width:4.4,threshold:.72,head:3.12,depth:.42,frame:.62,landing:1.50,steps:6,tread:.30};
 const point=(s,y,d=0)=>[PP[0]+U[0]*s+N[0]*d,y,PP[1]+U[1]*s+N[1]*d];
 const onWest=(x,z)=>F.distSegment([x,z],PP,QQ)<.001;
 function render(b,f,add){
  const lo=E.along-E.width/2,hi=E.along+E.width/2,id=f.properties.pickId;
  const wall=new G.Geometry(),panel=(a,c,y0,y1)=>{if(c>a&&y1>y0)wall.quad(point(c,y0),point(a,y0),point(a,y1),point(c,y1));};
  panel(0,lo,.30,f.properties.height);panel(hi,L,.30,f.properties.height);panel(lo,hi,.30,E.threshold);panel(lo,hi,E.head,f.properties.height);
  const replace=(key,g,color,mat,pick)=>{
   if(key.startsWith('v30-walls-22-')){const kept=new G.Geometry();for(let i=0;i<g.v.length;i+=24)if(![0,8,16].every(j=>onWest(g.v[i+j],g.v[i+j+2])))kept.v.push(...g.v.slice(i,i+24));add(key,kept,color,mat,pick);add('22-west-wall-aperture',wall,'#656967',18,id);}
   else add(key,g,color,mat,pick);
  };
  A.footprint(b,f,replace,{key:'west-entry-candidate',renderFacade(builder,e,s){
   if(!onWest(e.a[0],e.a[1])||!onWest(e.c[0],e.c[1]))return false;
   for(let floor=0;floor<s.floors;floor++)for(let k=0;k<s.count;k++){
    const t=(k+.5)*s.stride,x=e.a[0]+e.ux*t,z=e.a[1]+e.uz*t,along=(x-PP[0])*U[0]+(z-PP[1])*U[1];
    if(floor===0&&along+s.ww/2>lo-E.frame&&along-s.ww/2<hi+E.frame)continue;
    builder.window(x+e.nx*.045,.55+s.fh*(floor+.52),z+e.nz*.045,s.ww,Math.min(2.65,s.fh*.63),s.r,'#b8bcb8');
   }return true;
  }});
  const old=b.e.add;b.e.add=function(k,...args){return old.call(this,'22-west-entry-'+k,...args);};b.id=id;
  try{const c=point(E.along,0);b.local(c[0],0,c[2],R,()=>{
   const w=E.width,h=E.head-E.threshold,y=(E.head+E.threshold)/2;
   for(const x of[-w/2,w/2])b.box(x,y,-E.depth/2,.10,h,E.depth,'#929691',24);
   b.box(0,E.head,-E.depth/2,w,.10,E.depth,'#929691',24);
   b.box(0,y-.02,-E.depth,w-.14,h-.04,.045,'#3d5255',28);
   for(const x of[-w/2+.08,-w*.25,0,w*.25,w/2-.08])b.box(x,y,-E.depth+.045,.065,h-.10,.07,'#b9c0bd',29);
   for(const yy of[E.threshold+.07,E.head-.07,E.head-.54])b.box(0,yy,-E.depth+.045,w-.16,.065,.07,'#b9c0bd',29);
   for(const x of[-(w+E.frame)/2,(w+E.frame)/2])b.box(x,(E.threshold+E.head+.46)/2,.12,E.frame,E.head+.46-E.threshold,.34,'#92948d',24);
   b.box(0,E.head+.23,.12,w,.46,.34,'#92948d',24);
   b.box(0,E.threshold/2,E.landing/2,w+E.frame*2,E.threshold,E.landing,'#777c79',10);
   const sillDepth=E.depth+.025;
   b.mesh('threshold117',b.geo('box',G.box),0,E.threshold/2,-sillDepth/2,w-.10,E.threshold,sillDepth,'#777c79',10);
   for(let j=0;j<E.steps;j++){const top=E.threshold*(1-(j+1)/E.steps);if(top>0)b.box(0,top/2,E.landing+(j+.5)*E.tread,w+E.frame*2,top,E.tread,'#888c87',10);}
   const rx=w/2+E.frame-.10,rail=.86,front=E.landing+(E.steps-1)*E.tread;
   const railPoints=[[rx,E.threshold+rail,.18],[rx,E.threshold+rail,E.landing],[rx,E.threshold/E.steps+rail,front]];
   for(let j=1;j<railPoints.length;j++)b.beam(railPoints[j-1],railPoints[j],.045,'#aab1b0',29);
   for(const z of[.18,E.landing,front]){const ground=z<=E.landing?E.threshold:E.threshold/E.steps;b.beam([rx,ground,z],[rx,ground+rail,z],.042,'#9ca5a3',29);}
   b.beam([rx,E.threshold+.44,.18],[rx,E.threshold+.44,E.landing],.025,'#aab1b0',29);
   b.beam([rx,E.threshold+.44,E.landing],[rx,E.threshold/E.steps+.44,front],.025,'#aab1b0',29);
  });}finally{b.e.add=old;}
  return{strategy:'northeast22-west-entry-candidate',historicReference:2013,wholeBuildingComplete:false,eastLowWingUnresolved:true,dimensionsMeasured:false};
 }
 A.render=function(b,f,add){return f.properties.id===ID?render(b,f,add):prior(b,f,add);};
 Y.Northeast22={id:ID,render,E,P:PP,Q:QQ,U,N,point};
}

// --- 3. Heritage31 (ex heritage-v31.js) ---
{
 P.singleHuabiao31=function(p){
  const local=this.local,origin=[...this.origin],rotation=this.rotation;let ordinal=0;
  this.local=function(x,y,z,r,fn){if(x===0&&y===0&&Math.abs(z)===18){if(ordinal++===0)return local.call(this,0,0,0,r,fn);return;}return local.call(this,x,y,z,r,fn)};
  try{this.historicHuabiao({...p,detailModel:{...p.detailModel,shaftRadii:p.detailModel?.shaftRadii||[.46,.52]}})}finally{this.local=local;this.origin=origin;this.rotation=rotation}
 };
 P.weimingStone31=function(){
  const profile=[[-.73,0],[-.91,.6],[-.85,1.6],[-.42,2.45],[-.10,2.79],[.32,2.64],[.68,1.85],[.79,.55],[.96,.10]];
  this.local(0,-.04,0,0,()=>sculptBoulder(this,'heritage31-inscription-rock307',profile,1.35,[[.84,.355],[1,.15],[.93,-.31],[.73,-.48]],'#74766b',{subdiv:7,seed:0,footY:-.07,footStart:.12,footSpan:.33,roughScale:[.014,.014],zRough:[.6,.6],freq:[3.7,1.3,1.31,0],zBias:.005,part:.3,useSin2:true}));
  const stones=[
   [[-1.10,-.69],[.96,-.72],[1.12,.57],[.38,.73],[-.62,.67],[-1.10,.20]],[[-1.48,-.70],[-1.12,-.68],[-1.12,.20],[-1.38,.48],[-1.61,.18]],[[-1.38,.51],[-1.09,.24],[-.64,.69],[-.76,1.14],[-1.49,1.04]],
   [[-.61,.70],[.37,.76],[.49,1.21],[-.72,1.13]],[[.40,.76],[1.13,.60],[1.53,.87],[1.34,1.24],[.52,1.21]],[[.99,-.73],[1.40,-.62],[1.59,.25],[1.15,.55]]
  ];
  stones.forEach((ring,i)=>{const key='heritage31-stone-paving307-'+i,slab=this.geo(key,()=>{
   const a=G.polygon(ring,-.045),bottom=-.14;
   for(let j=0;j<ring.length;j++){const q=ring[j],r=ring[(j+1)%ring.length];a.quad([q[0],bottom,q[1]],[r[0],bottom,r[1]],[r[0],-.045,r[1]],[q[0],-.045,q[1]]);}
   const low=G.polygon(ring,bottom);for(let j=0;j<low.v.length;j+=24)a.tri(low.v.slice(j,j+3),low.v.slice(j+16,j+19),low.v.slice(j+8,j+11));return a;
  });this.mesh(key,slab,0,0,0,1,1,1,['#9d9c8c','#9b9a88','#a6a392','#989989','#aaa796','#979889'][i],10);});
  for(const [i,ch]of [...'未名湖'].entries()){
   const key='stone-red-'+ch;let uv=this.signs.get(key);
   if(!uv){const k=this.nSigns++,px=k%8*512,py=Math.floor(k/8)*128;this.ctx.clearRect(px,py,512,128);this.ctx.font='90px "Songti SC",serif';this.ctx.fillStyle='#a92725';this.ctx.textAlign='center';this.ctx.textBaseline='middle';this.ctx.save();this.ctx.translate(px+256,py+64);this.ctx.scale(4,1);this.ctx.fillText(ch,0,0);this.ctx.restore();uv=[px/4096,1-(py+128)/4096,512/4096,128/4096];this.signs.set(key,uv)}
   this.mesh('plane',this.geo('plane',G.plane),.05,1.97-i*.58,.379,.42,.48,1,'#ffffff',8,.4,0,uv);
  }
 };
 P.snow31=function(){this.box(0,.16,0,3.8,.28,3.4,'#b7baae',10);this.box(0,.38,.3,2.5,.22,1.65,'#b8bcb1',10);this.box(0,.8,-.73,2.1,1.0,.24,'#d2d1c4',10);this.sign('埃德加·斯诺之墓',0,.87,-.59,1.86,.40,0,true)};
 P.locationMarker31=function(){this.cyl(0,.10,0,.40,.12,'#ad815c',24,1,10);this.cyl(0,.22,0,.11,.30,'#6d7864',16,1,10)};
 const lakeOpts={subdiv:8,footY:-.24,footStart:.08,footSpan:.36,roughScale:[.006,.018],zRough:[.25,.7],freq:[3.4,1.7,1.9,.7],zBias:.005,part:.3};
 P.yicuiStone31=function(){
  const rot=Math.atan2(1.706,-.942);
  this.local(-.90,0,.50,rot,()=>{
   sculptBoulder(this,'heritage31-yicui-rock1126',[[-.56,.02],[-.64,.42],[-.58,1.02],[-.32,1.42],[-.04,1.56],[.26,1.46],[.54,1.06],[.61,.45],[.58,.02]],.78,[[.78,.28],[1,.10],[.92,-.26],[.68,-.40]],'#858478',{...lakeOpts,seed:11});
   const sub=[[-.36,0],[-.42,.18],[-.22,.34],[.16,.32],[.40,.16],[.36,0]];
   this.local(-.52,0,.18,.4,()=>sculptBoulder(this,'heritage31-yicui-sub-a',sub,.17,[[.72,.20],[1,.05],[.80,-.22]],'#7d7d71',{...lakeOpts,seed:17}));
   this.local(.54,0,-.10,-.35,()=>sculptBoulder(this,'heritage31-yicui-sub-b',sub,.17,[[.68,.18],[.95,.03],[.72,-.20]],'#797a6f',{...lakeOpts,seed:23}));
   for(const[i,ch]of [...'挹翠'].entries())croppedAtlasSign(this,'stone-red-yicui-'+ch,ch,'600 84px "Songti SC","Noto Serif CJK SC",serif','#a43a2e',.30,.33,.02,1.04-i*.39,.296,.65);
  });
 };
 P.yangongStone31=function(){
  const rot=Math.atan2(-2.25,-.15);
  this.local(2.25,0,.15,rot,()=>{
   sculptBoulder(this,'heritage31-yangong-rock1125',[[-.84,.02],[-.92,.36],[-.82,.86],[-.54,1.22],[-.12,1.34],[.34,1.28],[.70,1.02],[.90,.52],[.86,.02]],.66,[[.82,.32],[1,.12],[.93,-.30],[.70,-.45]],'#7c7f76',{...lakeOpts,seed:31});
   const sub=[[-.42,0],[-.48,.20],[-.24,.38],[.20,.35],[.46,.18],[.40,0]];
   this.local(-.76,0,.24,.28,()=>sculptBoulder(this,'heritage31-yangong-sub-a',sub,.18,[[.75,.22],[1,.04],[.78,-.24]],'#73766e',{...lakeOpts,seed:41}));
   this.local(.78,0,.14,-.42,()=>sculptBoulder(this,'heritage31-yangong-sub-b',sub,.18,[[.72,.20],[.92,.02],[.75,-.20]],'#808278',{...lakeOpts,seed:53}));
   for(const[ch,x,y]of [['燕',-.43,.74],['宫',-.14,.75],['太',.15,.74],['液',.44,.73]])croppedAtlasSign(this,'stone-red-yangong-'+ch,ch,'600 84px "Songti SC","Noto Serif CJK SC",serif','#9c352b',.25,.28,x,y,.338,.65);
  });
 };
 const enclosures={1107:{stoneSpan:2.96,guardSpan:4.60,postTop:1.67,guardTop:1.03,datum:-.035},1106:{stoneSpan:2.90,guardSpan:4.72,postTop:1.70,guardTop:1.05,datum:-.016}};
 function enclosureMesh(stone){
  const g=new G.Geometry(),p=1.48,r=2.30,wall=(a,b,c,d)=>g.quad(a,b,c,d);
  const cuboid=(x,y,z,sx,sy,sz)=>{const halfX=sx/2,halfZ=sz/2,base=[[x-halfX,y,z-halfZ],[x-halfX,y,z+halfZ],[x+halfX,y,z+halfZ],[x+halfX,y,z-halfZ]],top=base.map(([u,v,w])=>[u,v+sy,w]);wall(...top);for(let i=0;i<4;i++){const j=(i+1)%4;wall(base[i],base[j],top[j],top[i]);}};
  const turned=(x,z,profile,count)=>{const ring=([y,rx,rz,dx=0])=>Array.from({length:count},(_,i)=>{const a=-i*TAU/count;return[x+dx+rx*Math.cos(a),y,z+rz*Math.sin(a)];}),rings=profile.map(ring);for(let k=1;k<rings.length;k++)for(let i=0;i<count;i++){const j=(i+1)%count;wall(rings[k-1][i],rings[k-1][j],rings[k][j],rings[k][i]);}const cap=rings.at(-1),y=profile.at(-1)[0],dx=profile.at(-1)[3]||0;for(let i=0;i<count;i++)g.tri([x+dx,y,z],cap[i],cap[(i+1)%count]);};
  for(let side=0;side<4;side++){
   const cs=[1,0,-1,0][side],sn=[0,1,0,-1][side],point=(u,y,v)=>[cs*u+sn*v,y,-sn*u+cs*v];
   const band=(profile,half,offset)=>{const a=profile.map(([y,v])=>point(-half,y,offset+v)),b=profile.map(([y,v])=>point(half,y,offset+v));for(let j=0;j<profile.length;j++){const k=(j+1)%profile.length;wall(a[j],b[j],b[k],a[k]);}};
   if(!stone){for(const y of [.60,1.03])band(Array.from({length:10},(_,i)=>[y+.029*Math.sin(i*PI/5),.029*Math.cos(i*PI/5)]),r,r);for(const u of [-r,0]){const [x,,z]=point(u,0,r);turned(x,z,[[-.018,.031,.031],[1.05,.031,.031]],10);}continue;}
   band([[-.018,-.19],[-.018,.19],[.052,.19],[.072,.155],[.15,.158],[.19,.181],[.235,.181],[.254,.145],[.254,-.145]],p+.15,p);
   band([[.22,-.081],[.22,.081],[.255,.105],[.305,.105],[.319,.085],[.602,.085],[.622,.107],[.676,.107],[.70,.078],[.70,-.078]],p-.10,p);
   band([[.92,-.105],[.92,.105],[.944,.122],[.985,.126],[1.025,.104],[1.025,-.104]],p-.10,p);
   for(const u of [-p*.54,0,p*.54]){const [x,,z]=point(u,0,p);turned(x,z,[[.673,.103,.091],[.708,.104,.09],[.744,.069,.065],[.785,.05,.049],[.81,.064,.061],[.879,.091,.078],[.924,.138,.098]],12);}
   const [px,,pz]=point(-p,0,p);cuboid(px,.18,pz,.31,.91,.31);cuboid(px,1.09,pz,.337,.088,.337);
   turned(px,pz,[[1.178,.153,.151],[1.218,.15,.149],[1.258,.122,.122],[1.277,.127,.125],[1.30,.115,.115],[1.328,.13,.127],[1.35,.111,.112],[1.373,.129,.124],[1.398,.105,.106],[1.422,.116,.112],[1.455,.095,.089],[1.496,.08,.074],[1.529,.067,.069],[1.558,.08,.076,.01],[1.592,.081,.073,.016],[1.632,.061,.06,.011],[1.67,.025,.025]],16);
  }return g;
 }
 function westPanel(id){
  const g=new G.Geometry(),p=1.48;
  function raised(samples,y,width){for(let i=1;i<samples.length;i++){const [a,ay]=samples[i-1],[b,by]=samples[i],sec=(u,dy)=>[[-p-.086,y+dy-width,u],[-p-.103,y+dy,u],[-p-.086,y+dy+width,u]],l=sec(a,ay),r=sec(b,by);g.quad(l[0],r[0],r[1],l[1]);g.quad(l[1],r[1],r[2],l[2]);}}
  if(id===1107){
   raised([[-1.27,0],[-1.08,.015],[-.95,.066],[-.81,.023],[-.68,.07],[-.56,.04],[-.38,.065],[-.19,.113],[-.08,.075],[.04,.047],[.24,.063],[.36,.105],[.50,.072],[.61,.031],[.76,.048],[.88,.075],[1.03,.04],[1.22,.06]],.44,.018);
   raised([[-1.05,.035],[-.91,0],[-.80,.032],[-.65,.012],[-.49,.028],[-.28,.056],[-.12,0],[.02,-.014],[.17,.018],[.35,.045],[.49,.01],[.66,-.01],[.81,.015],[1,.005]],.405,.011);
  }else{
   raised([[-1.22,.025],[-1.07,.013],[-.95,.046],[-.81,.033],[-.71,.065],[-.57,.025],[-.45,.048],[-.35,.088],[-.24,.04],[-.12,.021],[.01,.078],[.15,.099],[.26,.056],[.37,.019],[.49,.035],[.61,.077],[.75,.049],[.90,.059],[1.07,.067],[1.21,.041]],.43,.018);
   raised([[-1.14,.019],[-.99,.036],[-.83,.004],[-.71,.021],[-.58,.041],[-.44,.013],[-.32,.033],[-.18,.01],[-.06,.042],[.11,.017],[.22,.044],[.36,.005],[.51,.021],[.67,.049],[.82,.009],[.97,.027],[1.16,.008]],.393,.011);
  }return g;
 }
 Y.HuabiaoEnclosures={footprint:(id,centre)=>{const site=enclosures[id];if(!site)return null;const h=(site.guardSpan/2)*(1+.031/2.30),[x,z]=centre;return{type:'Polygon',coordinates:[[[-h,-h],[-h,h],[h,h],[h,-h],[-h,-h]].map(([u,v])=>[x+u,z+v])]};}};
 function emitEnclosure(b,id){const site=enclosures[id];if(!site)return;const stoneScale=site.stoneSpan/2.96,guardScale=site.guardSpan/4.60,stoneY=site.postTop/1.67,datum=site.datum-b.origin[1];
  b.mesh('huabiao-stone-enclosure',b.geo('huabiao-stone-enclosure',()=>enclosureMesh(true)),0,datum,0,stoneScale,stoneY,stoneScale,'#b9b8ab',10,.2);
  b.mesh('huabiao-twin-guard',b.geo('huabiao-twin-guard',()=>enclosureMesh(false)),0,datum,0,guardScale,site.guardTop/1.03,guardScale,'#484d46',9,.2);
  b.mesh('huabiao-west-panel-'+id,b.geo('huabiao-west-panel-'+id,()=>westPanel(id)),0,datum,0,stoneScale,stoneY,stoneScale,'#b9b8ab',10,.2);
 }
 const rows=new Map(Y.HERITAGE31.map(a=>[a.id,a]));
 Y.Heritage31={render(b,f){const a=rows.get(f.properties.id),old=[b.origin,b.rotation,b.id,b.anim];b.origin=[a.centre[0],(a.method==='lakeStoneFish'?.53:.10)+(a.supportOffset319||0),a.centre[1]];b.rotation=a.rotation;b.id=f.properties.pickId;b.anim=0;
  try{if(a.method==='lakeTempleGate')b[a.method](a.legacyModel,5.8,3.5);else b[a.method](a.legacyModel||{},a.size[0],a.size[1]);if(a.method==='singleHuabiao31')emitEnclosure(b,b.id);}finally{[b.origin,b.rotation,b.id,b.anim]=old;}
 }};
}

// --- 4. Centenary1127 (ex centenary1127-v79.js) ---
{
 function piercedTriangles(outer,inner,side){
  const eq=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1])<1e-9,cross=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
  const oi=outer.map(p=>p.slice()),ii=inner.map(p=>p.slice()),h=ii.reduce((best,p,i)=>p[0]>ii[best][0]?i:best,0),H=ii[h];let best=Infinity,e=-1,hit;
  for(let i=0;i<oi.length;i++){const a=oi[i],b=oi[(i+1)%oi.length];if((a[1]>H[1])===(b[1]>H[1]))continue;const t=(H[1]-a[1])/(b[1]-a[1]),x=a[0]+t*(b[0]-a[0]);if(x>H[0]&&x<best){best=x;e=i;hit=[x,H[1]];}}
  if(e<0)throw Error('centenary hole outside silhouette');
  if(side){const a=outer[e],b=outer[(e+1)%outer.length],t=(hit[1]-a[1])/(b[1]-a[1]),u=side[e],v=side[(e+1)%side.length];side.splice(e+1,0,[u[0]+t*(v[0]-u[0]),u[1]+t*(v[1]-u[1])]);}
  outer.splice(e+1,0,hit);oi.splice(e+1,0,hit);const k=e+1,hole=Array.from({length:ii.length},(_,j)=>ii[(h-j+ii.length)%ii.length]),poly=[...oi.slice(0,k+1),...hole,H,hit,...oi.slice(k+1)],out=[];
  while(poly.length>3){let found=false;for(let i=0;i<poly.length;i++){const a=poly[(i+poly.length-1)%poly.length],b=poly[i],c=poly[(i+1)%poly.length];if(cross(a,b,c)<1e-12)continue;if(poly.some(p=>!eq(p,a)&&!eq(p,b)&&!eq(p,c)&&cross(a,b,p)>=-1e-12&&cross(b,c,p)>=-1e-12&&cross(c,a,p)>=-1e-12))continue;out.push([a,b,c]);poly.splice(i,1);found=true;break;}if(!found)throw Error('centenary triangulation stalled');}
  out.push(poly);return out;
 }
 function bird(cx,cy,rx,ry,phase){
  const g=new G.Geometry(),N=16;
  const outer=[[[-.18,-.75],[.10,-.77],[.40,-.40],[.46,-.12]],[[.46,-.12],[.50,.09],[.49,.27],[.63,.40]],[[.63,.40],[.70,.48],[.74,.46],[.77,.46]],[[.77,.46],[.71,.58],[.58,.58],[.47,.53]],[[.47,.53],[.49,.77],[.20,.86],[.13,1.03]],[[.13,1.03],[.05,1.22],[-.04,1.14],[-.04,.95]],[[-.04,.95],[-.45,.83],[-.52,.28],[-.43,-.12]],[[-.43,-.12],[-.48,-.46],[-.46,-.73],[-.18,-.75]]];
  const inner=[[[-.15,-.57],[.03,-.61],[.23,-.36],[.28,-.14]],[[.28,-.14],[.33,.03],[.35,.19],[.34,.27]],[[.34,.27],[.33,.35],[.32,.39],[.28,.43]],[[.28,.43],[.25,.47],[.20,.49],[.16,.49]],[[.16,.49],[.08,.48],[.01,.43],[-.04,.36]],[[-.04,.36],[-.10,.29],[-.15,.17],[-.18,.06]],[[-.18,.06],[-.24,-.10],[-.28,-.30],[-.29,-.39]],[[-.29,-.39],[-.31,-.51],[-.27,-.58],[-.15,-.57]]];
  if(phase===0){outer[4]=[[.47,.53],[.40,.72],[.04,.90],[.05,1.10]];outer[5]=[[.05,1.10],[.07,1.23],[-.19,1.10],[-.22,.92]];outer[6]=[[-.22,.92],[-.49,.65],[-.52,.28],[-.43,-.12]];}
  else{outer[4]=[[.47,.53],[.45,.68],[.25,.79],[-.10,.79]];outer[5]=[[-.10,.79],[.13,.62],[.01,.54],[-.12,.45]];outer[6]=[[-.12,.45],[-.43,.36],[-.52,.28],[-.43,-.12]];}
  const bez=(ps,t)=>[0,1].map(k=>(1-t)**3*ps[0][k]+3*(1-t)**2*t*ps[1][k]+3*(1-t)*t*t*ps[2][k]+t**3*ps[3][k]);
  const O=outer.flatMap(seg=>Array.from({length:N},(_,j)=>bez(seg,j/N))),I=inner.flatMap(seg=>Array.from({length:N},(_,j)=>bez(seg,j/N)));
  const q=(v,z)=>[cx+v[0],cy+v[1],z+.085*Math.sin(v[1]*1.8+phase)+.11*v[0]*v[1]];
  const inset=(ring,d)=>ring.map((p,i)=>{const prev=ring[(i+ring.length-1)%ring.length],next=ring[(i+1)%ring.length],nrm=(a,b)=>{const dx=b[0]-a[0],dy=b[1]-a[1],l=Math.hypot(dx,dy);return[-dy/l,dx/l]},a=nrm(prev,p),b=nrm(p,next),den=Math.max(.35,1+a[0]*b[0]+a[1]*b[1]);return[p[0]+d*(a[0]+b[0])/den,p[1]+d*(a[1]+b[1])/den]});
  const FF=inset(O,.002),J=inset(I,-.002),normal=(v,sign)=>M.norm([-.11*v[1]*sign,-(.153*Math.cos(v[1]*1.8+phase)+.11*v[0])*sign,sign]),mid=(a,b)=>a.map((v,i)=>(v+b[i])/2);
  const subdiv=t=>{const[a,b,c]=t,ab=mid(a,b),bc=mid(b,c),ca=mid(c,a);return[[a,ab,ca],[ab,b,bc],[ca,bc,c],[ab,bc,ca]]};
  for(const t of piercedTriangles(FF,J,O).flatMap(subdiv)){g.tri(...t.map(v=>q(v,.095)),undefined,t.map(v=>normal(v,1)));const back=t.slice().reverse();g.tri(...back.map(v=>q(v,-.095)),undefined,back.map(v=>normal(v,-1)));}
  for(const [ring,front,flip]of[[O,FF,false],[I,J,true]])for(let j=0;j<ring.length;j++){
   const a=ring[j],b=ring[(j+1)%ring.length],c=front[j],d=front[(j+1)%ring.length];
   for(const ps of[[q(a,-.075),q(b,-.075),q(b,.075),q(a,.075)],[q(a,.075),q(b,.075),q(d,.095),q(c,.095)],[q(c,-.095),q(d,-.095),q(b,-.075),q(a,-.075)]]){if(flip)ps.reverse();
    const midpoint=(a,b)=>{const m=mid(a,b),curve=p=>.085*Math.sin((p[1]-cy)*1.8+phase)+.11*(p[0]-cx)*(p[1]-cy);m[2]=curve(m)+((a[2]-curve(a))+(b[2]-curve(b)))/2;return m};
    const [a,b,c,d]=ps,ab=midpoint(a,b),bc=midpoint(b,c),cd=midpoint(c,d),da=midpoint(d,a),center=midpoint(ab,cd);
    for(const cell of[[a,ab,center,da],[ab,b,bc,center],[center,bc,c,cd],[da,center,cd,d]])g.quad(...cell);}
  }return g;
 }
 function stem(){const ring=[];
  for(let i=0;i<=48;i++){const t=i/48;ring.push([-.61+.29*t+.045*Math.sin(t*PI),1.23+1.80*t]);}
  for(let i=47;i>=0;i--){const t=i/48;ring.push([-.45+.13*t+.025*Math.sin(t*PI),1.22+1.81*t]);}
  ring.reverse();const g=new G.Geometry(),flat=G.polygon(ring,0);
  for(let i=0;i<flat.v.length;i+=24){const ps=[0,8,16].map(k=>[flat.v[i+k],flat.v[i+k+2]]);g.tri(...ps.map(p=>[p[0],p[1],-.03]));g.tri(...ps.reverse().map(p=>[p[0],p[1],.11]));}
  for(let i=0;i<ring.length;i++){const a=ring[i],b=ring[(i+1)%ring.length];if(Math.hypot(a[0]-b[0],a[1]-b[1])<1e-8)continue;g.quad([a[0],a[1],-.03],[b[0],b[1],-.03],[b[0],b[1],.11],[a[0],a[1],.11]);}return g;}
 P.centenary1127=function(){
  this.mesh('centenary1127-base',this.geo('centenary1127-base',G.box),0,.52,0,1.12,1.26,1.06,'#303735',24);
  this.mesh('centenary1127-bearing',this.geo('centenary1127-bearing',()=>G.cylinder(64)),0,1.15,0,.56,.08,.43,'#454c49',29);
  for(const[key,make]of[['left-stroke',stem],['bird-a',()=>bird(-.27,1.98,.43,.75,0)],['bird-b',()=>bird(.42,1.97,.43,.74,.65)]])this.mesh('centenary1127-'+key,this.geo('centenary1127-'+key,make),0,0,0,1,1,1,'#bac0bb',9);
 };
 Y.Centenary1127={holes:[[-.27,1.945],[.42,1.935]],fitted:true,baseHeight:1.15,bearingTop:1.23};
}

// --- 5. Heritage33 Monuments (ex heritage-v33.js) ---
{
 const stone='#b5b4a5',bronze='#68715b';
 function prism(b,key,outline,depth,col){const geo=b.geo(key,()=>{const g=new G.Geometry();let cx=outline.reduce((s,p)=>s+p[0],0)/outline.length,cy=outline.reduce((s,p)=>s+p[1],0)/outline.length;for(let i=0;i<outline.length;i++){const p=outline[i],q=outline[(i+1)%outline.length];g.tri([cx,cy,depth/2],[p[0],p[1],depth/2],[q[0],q[1],depth/2]);g.tri([cx,cy,-depth/2],[q[0],q[1],-depth/2],[p[0],p[1],-depth/2]);g.quad([p[0],p[1],depth/2],[p[0],p[1],-depth/2],[q[0],q[1],-depth/2],[q[0],q[1],depth/2]);}return g});b.mesh(key,geo,0,0,0,1,1,1,col,10);}
 function turned(b,key,profile,col=stone){const geo=b.geo(key,()=>{const g=new G.Geometry(),n=40;for(let j=1;j<profile.length;j++)for(let i=0;i<n;i++){const a=TAU*i/n,c=TAU*(i+1)/n,p=profile[j-1],q=profile[j];g.quad([p[1]*Math.cos(a),p[0],p[1]*Math.sin(a)],[q[1]*Math.cos(a),q[0],q[1]*Math.sin(a)],[q[1]*Math.cos(c),q[0],q[1]*Math.sin(c)],[p[1]*Math.cos(c),p[0],p[1]*Math.sin(c)]);}return g;});b.mesh(key,geo,0,0,0,1,1,1,col,10);}
 function loft(b,key,rows,col=bronze){
  const geo=b.geo(key,()=>{const g=new G.Geometry(),N=40,pt=(r,a)=>[(r[3]||0)+r[1]*Math.cos(a),r[0],(r[4]||0)+r[2]*Math.sin(a)];
   for(let j=1;j<rows.length;j++)for(let k=0;k<N;k++){const a=k*TAU/N,c=(k+1)*TAU/N,p=rows[j-1],q=rows[j];
    const normal=(r,t)=>{const k=rows.indexOf(r),lo=rows[Math.max(0,k-1)],hi=rows[Math.min(rows.length-1,k+1)],span=hi[0]-lo[0],nx=Math.cos(t)/r[1],nz=Math.sin(t)/r[2];return M.norm([nx,-((hi[1]-lo[1])*Math.cos(t)*nx+(hi[2]-lo[2])*Math.sin(t)*nz+((hi[3]||0)-(lo[3]||0))*nx+((hi[4]||0)-(lo[4]||0))*nz)/span,nz]);};
    const A=pt(p,a),B=pt(q,a),C=pt(q,c),D=pt(p,c);g.tri(A,B,C,undefined,[normal(p,a),normal(q,a),normal(q,c)]);g.tri(A,C,D,undefined,[normal(p,a),normal(q,c),normal(p,c)]);
   }return g;});b.mesh(key,geo,0,0,0,1,1,1,col,10);
 }
 function head(b,x,y,z,s,moustache=false){
  b.local(x,y,z,0,()=>{
   loft(b,'portrait34-head-'+s,[[-.25*s,.065*s,.075*s,0,-.012*s],[-.18*s,.125*s,.115*s],[-.07*s,.161*s,.141*s],[.055*s,.173*s,.144*s],[.17*s,.162*s,.132*s],[.235*s,.113*s,.098*s],[.261*s,.015*s,.015*s]]);
   for(const side of[-1,1]){b.sphere(side*.174*s,-.005*s,-.008*s,.029*s,.064*s,.032*s,bronze,10,0,true);b.beam([side*.025*s,.068*s,.137*s],[side*.117*s,.06*s,.116*s],.011*s,bronze,10);b.beam([side*.037*s,.027*s,.143*s],[side*.101*s,.026*s,.13*s],.005*s,'#46503f',10);}
   b.sphere(0,-.010*s,.153*s,.029*s,.065*s,.037*s,bronze,10,0,true);b.beam([-.047*s,-.111*s,.119*s],[.047*s,-.111*s,.119*s],.007*s,'#4d5845',10);
   if(moustache)for(const side of[-1,1])b.beam([side*.012*s,-.075*s,.151*s],[side*.096*s,-.116*s,.119*s],.017*s,'#46523d',10);
  });
 }
 P.liDazhao33=function(){
  this.box(0,.10,0,1.85,.20,1.55,stone,10);this.box(0,.29,0,1.32,.18,1.12,stone,10);this.box(0,1.07,0,1.12,1.40,.96,'#a8ada4',10);this.box(0,1.83,0,1.28,.14,1.08,stone,10);this.lettering('李大钊',0,1.28,.492,.72,.28,0,'#716c59');
  this.local(0,1.9,0,0,()=>{loft(this,'li34-bust',[[0,.60,.20],[.09,.59,.22],[.20,.54,.235],[.30,.44,.23],[.39,.31,.20],[.47,.185,.16],[.54,.16,.14]]);this.cyl(0,.45,0,.14,.18,bronze,20,1,10);head(this,0,.86,0,1.28,true);this.sphere(0,1.062,-.027,.212,.073,.176,'#45533e',10,0,true);for(const side of[-1,1])this.sphere(side*.209,.969,-.015,.035,.116,.135,'#45533e',10,0,true);this.local(0,0,.176,0,()=>prism(this,'li33-goatee',[[-.075,.735],[.078,.735],[.064,.638],[0,.599],[-.05,.643]],.045,'#46523b'));for(const s of[-1,1])this.beam([s*.17,.60,.13],[s*.12,.48,.17],.027,bronze,10);this.beam([0,.41,.20],[0,.02,.20],.012,'#3b4937',10);});
 };
 P.cervantes33=function(){
  this.box(0,.09,0,1.55,.18,1.30,stone,10);this.box(0,.23,0,1.23,.13,1.04,stone,10);this.box(0,.68,0,1.04,.80,.88,'#aaa99e',10);this.box(0,1.13,0,1.16,.13,1.0,stone,10);this.lettering('塞万提斯',0,.76,.45,.84,.20,0,'#716c59');
  this.local(0,1.20,0,0,()=>{
   for(const s of[-1,1]){loft(this,'cerv34-leg-'+s,[[.09,.087,.09,s*.17,.05],[.35,.095,.095,s*.15,.01],[.61,.115,.12,s*.14,0],[.86,.12,.13,s*.13,0]]);this.sphere(s*.17,.08,.12,.11,.07,.21,bronze,10,0,true);}
   loft(this,'cerv33-doublet-rounded',[[.81,.27,.18],[.96,.25,.19],[1.13,.235,.20],[1.40,.28,.21],[1.63,.31,.19],[1.73,.23,.16],[1.78,.17,.13]]);
   this.local(.19,0,-.13,0,()=>{const key='cerv33-draped-cloak',g=this.geo(key,()=>{const g=new G.Geometry();for(let j=0;j<26;j++)for(let k=0;k<32;k++){const point=(u,v)=>{const a=.10+v*PI*1.12,y=.43+u*1.29,r=.47-.16*u;return[Math.cos(a)*r,y,-Math.sin(a)*(.24+.06*(1-u))+.033*Math.sin(v*40)*(1-u)];};const a=point(j/26,k/32),b=point((j+1)/26,k/32),c=point((j+1)/26,(k+1)/32),d=point(j/26,(k+1)/32);g.quad(a,b,c,d);g.quad(d,c,b,a);}return g;});this.mesh(key,g,0,0,0,1,1,1,'#5b6850',10);});
   head(this,0,2.02,0,.98,true);this.sphere(0,2.18,-.01,.19,.11,.17,'#526348',10,0,true);for(let k=0;k<13;k++){const a=k/13*TAU;this.sphere(Math.cos(a)*.17,2.18+Math.sin(a)*.022,Math.sin(a)*.135-.015,.040,.055,.035,'#56664a',10,0,true);}this.local(0,0,.14,0,()=>prism(this,'cerv33-pointed-beard',[[-.07,1.95],[.07,1.95],[.056,1.85],[0,1.80],[-.05,1.85]],.038,'#526247'));
   for(let j=0;j<11;j++){const a=j*TAU/11;this.sphere(Math.cos(a)*.16,1.80,Math.sin(a)*.14,.04,.026,.043,bronze,10,0,true);}
   for(const side of[-1,1])loft(this,'cerv34-sleeve-'+side,[[1.12,.125,.125,side*.43,.055],[1.22,.14,.15,side*.42,.035],[1.40,.15,.16,side*.35,.01],[1.58,.16,.17,side*.28,0],[1.69,.115,.13,side*.24,-.01]]);
   loft(this,'cerv34-left-forearm',[[.995,.11,.095,-.65,.18],[1.08,.14,.11,-.58,.12],[1.18,.125,.12,-.44,.06]]);
   this.sphere(-.68,1.01,.18,.075,.06,.07,bronze,10,0,true);this.box(-.72,.94,.24,.35,.055,.22,'#74816a',10,0,-.14);for(const x of[-.87,-.57])this.sphere(x,.968,.25,.07,.035,.12,bronze,10,0,true);
   loft(this,'cerv34-right-forearm',[[1.01,.09,.085,.27,.17],[1.11,.11,.10,.35,.12],[1.22,.12,.13,.43,.04]]);this.sphere(.27,1.03,.17,.07,.08,.065,bronze,10,0,true);
   this.beam([.34,1.06,.03],[.54,.18,-.04],.027,'#394b38',10);this.beam([.24,1.06,.06],[.47,1.10,.06],.022,bronze,10);
   for(let j=0;j<7;j++)this.sphere(0,1.11+j*.07,.18,.015,.017,.015,'#66715b',10,0,true);
  });
 };
 P.fiveOfferings33=function(){
  this.box(0,.08,0,5.6,.16,3.1,'#b7b6aa',10);
  this.local(0,0,-.68,0,()=>{this.box(0,.24,0,4.75,.22,.98,stone,10);this.box(0,.77,0,4.32,.86,.73,stone,10);this.box(0,1.26,0,4.8,.20,1.05,stone,10);for(let x=-2.2;x<=2.2;x+=.20){this.sphere(x,1.10,.41,.075,.10,.065,'#a5a99b',10,0,true);this.sphere(x,.45,.41,.075,.09,.065,'#a5a99b',10,0,true);}});
  const vase=[[0,.32],[.10,.35],[.17,.24],[.25,.20],[.34,.24],[.48,.30],[.66,.35],[.88,.28],[1.00,.17],[1.10,.17],[1.13,.27],[1.21,.29],[1.23,0]];
  const candle=[[0,.33],[.10,.36],[.17,.31],[.24,.24],[.65,.19],[.71,.28],[.80,.31],[.86,.30],[.88,.09],[1.01,.09],[1.04,0]];
  for(const s of[-1,1]){this.local(s*2.05,.16,.61,0,()=>turned(this,'offering33-vase',vase));this.local(s*1.02,.16,.61,0,()=>turned(this,'offering33-candle',candle));}
  this.local(0,.16,.61,0,()=>{turned(this,'offering33-censer',[[0,.45],[.10,.49],[.18,.44],[.29,.33],[.40,.38],[.50,.43],[.78,.47],[.96,.39],[1.02,.30],[1.08,.33],[1.13,.26],[1.36,.21],[1.41,0]]);for(const s of[-1,1])this.beam([s*.38,.63,0],[s*.47,.29,0],.095,stone,10);});
 };
 P.stoneScreen33=function(){
  this.box(0,.08,0,4.4,.16,.92,stone,10);
  for(let i=0;i<4;i++){const x=(i-1.5)*1.01;this.box(x,1.55,0,.97,2.94,.32,'#bfc0af',10);for(const s of[-1,1])this.box(x+s*.40,1.51,.19,.065,2.72,.065,'#aeb29f',10);this.box(x,.25,.19,.83,.14,.09,stone,10);this.box(x,2.90,.19,.83,.13,.09,stone,10);for(const s of[-1,1]){this.sphere(x+s*.27,2.83,.22,.16,.08,.035,stone,10,0,true);this.sphere(x+s*.28,.29,.22,.14,.06,.035,stone,10,0,true);}}
  for(let x=-2.3;x<=2.3;x+=.575)this.box(x,.61,.78,.04,1.12,.04,'#596457',29);
  this.box(0,1.15,.78,4.65,.045,.045,'#596457',29);this.box(0,.18,.78,4.65,.045,.045,'#596457',29);
 };
 P.martyrs33=function(){
  this.box(0,.07,0,9.1,.14,3.3,'#aeb19f',10);
  this.local(-1.8,0,.52,0,()=>prism(this,'martyrs33-front',[[-2.55,.16],[3.0,.16],[-1.95,3.15],[-2.70,2.45]],.53,'#baae8a'));
  this.local(2.15,0,-.45,0,()=>prism(this,'martyrs33-rear',[[-2.10,.16],[2.35,.16],[-.30,2.13],[-1.25,1.65]],.48,'#aea084'));
  this.lettering('北京大学',-3.05,2.06,.795,1.42,.29,0,'#716c59');this.lettering('革命烈士纪念碑',-2.78,1.54,.795,2.68,.28,0,'#716c59');
 };
 P.southwestStele33=function(){
  this.box(0,.08,0,1.92,.16,1.44,stone,10);this.box(0,.30,0,1.43,.28,1.12,stone,10);this.box(0,.48,0,1.65,.15,1.26,stone,10);
  const pts=[[-.54,.56],[.54,.56],[.54,2.84],[.70,2.84]];for(let i=0;i<=18;i++){const a=i*PI/18;pts.push([.70*Math.cos(a),2.84+.67*Math.sin(a)]);}pts.push([-.54,2.84]);prism(this,'southwest33-stele',pts,.38,'#b5bdb7');
  for(let j=0;j<22;j++)this.box(0,.84+j*.053,.196,.69,.012,.004,'#7f8982',10);
 };
 P.grabau33=function(){
  this.box(0,-.075,1.44,3.20,.17,1.32,'#9c9f96',10);
  for(let i=0;i<3;i++)this.box(0,.08+i*.16,0,2.85-i*.25,.16,1.65-i*.18,'#424d4d',10);
  this.local(0,.48,-.10,0,()=>prism(this,'grabau33-stone',[[-1.08,0],[1.08,0],[.94,1.32],[0,1.52],[-.94,1.32]],.26,'#c7c9bd'));
  this.sphere(0,1.57,.031,.175,.175,.014,'#7a6c48',29,0,true);this.sphere(0,1.57,.035,.150,.150,.013,'#98885e',29,0,true);
  this.sphere(0,1.605,.042,.052,.062,.012,'#877851',29,0,true);this.sphere(0,1.505,.041,.092,.046,.011,'#877851',29,0,true);
  this.lettering('葛利普教授之墓',0,1.12,.042,1.64,.23,0,'#a59050');this.lettering('1870 — 1946',0,1.52,.042,1.24,.17,0,'#a59050');
 };
 P.meiStele33=function(){
  this.box(0,.08,0,2.1,.16,1.28,stone,10);this.box(0,.31,0,1.58,.30,.94,stone,10);this.box(0,.51,0,1.89,.17,1.11,stone,10);
  this.box(0,1.55,0,1.43,1.96,.36,'#bfc1b1',10);this.mesh('mei33-stone-cap',this.geo('mei33-stone-cap',()=>G.roof(.62)),0,2.57,0,1.99,.39,.99,'#bdc1b1',10);this.box(0,2.56,0,1.99,.13,.99,'#b9bfae',10);
  for(const side of[-1,1])for(let j=0;j<=10;j++)this.box(-1.22+j*.244,.63,side*.85,.033,1.06,.033,'#3e5a4c',29);
  for(const side of[-1,1])this.box(0,1.13,side*.85,2.5,.04,.04,'#3e5a4c',29);
 };
 P.halfmoonStele33=function(){
  this.box(0,.11,0,1.65,.22,.85,'#a7aa98',10);this.box(0,1.22,0,1.02,1.98,.26,'#bbbca9',10);
  const cap=[[-.72,2.18],[.72,2.18],[.77,2.37],[.71,2.48],[.48,2.52],[.36,2.68],[.17,2.70],[0,2.79],[-.17,2.70],[-.36,2.68],[-.48,2.52],[-.71,2.48],[-.77,2.37]];
  prism(this,'halfmoon33-cap',cap,.33,'#b2b5a1');
  for(const side of[-1,1]){this.box(side*.45,1.24,.15,.035,1.84,.027,'#a0a78f',10);for(let j=0;j<3;j++)this.sphere(side*(.18+j*.19),2.57-j*.067,.174,.11,.07,.025,'#a1aa90',10,0,true);}
  this.beam([-.48,1.03,.146],[.47,1.15,.146],.012,'#939d85',10);
 };
 P.plantingStele33=function(){
  this.box(0,.05,0,1.48,.30,.38,'#868b82',22);
  const pts=[[-.60,0],[.59,0],[.62,1.61]];for(let i=0;i<=9;i++){const a=i*PI/18;pts.push([.42+.20*Math.cos(a),1.62+.20*Math.sin(a)]);}pts.push([-.42,1.82]);for(let i=0;i<=9;i++){const a=PI/2+i*PI/18;pts.push([-.42+.20*Math.cos(a),1.62+.20*Math.sin(a)]);}prism(this,'planting33-stone',pts,.23,'#999f96');
  for(const side of[-1,1]){this.box(side*.48,.88,.121,.018,1.43,.005,'#868e82',10);this.box(side*.42,.88,.120,.014,1.30,.004,'#8d958a',10);}
  this.box(0,1.62,.121,.95,.018,.005,'#868e82',10);this.box(0,1.54,.120,.84,.014,.004,'#8d958a',10);this.box(0,.21,.120,.84,.014,.004,'#8d958a',10);
  for(let c=0;c<4;c++)this.box(-.22+c*.145,.78,.119,.016,.84,.003,'#899187',10);
  let info=this.planting33Crop;
  if(!info){
   const k=this.nSigns++,px=k%8*512,py=Math.floor(k/8)*128,ctx=this.ctx;
   ctx.save();ctx.clearRect(px,py,512,128);ctx.beginPath();ctx.rect(px+8,py+8,496,112);ctx.clip();
   ctx.textAlign='left';ctx.textBaseline='alphabetic';ctx.font='600 72px "Songti SC","Noto Serif CJK SC",serif';
   const txt='植树碑',m=ctx.measureText(txt),left=m.actualBoundingBoxLeft??0,right=m.actualBoundingBoxRight??m.width;
   const asc=m.actualBoundingBoxAscent??58,desc=m.actualBoundingBoxDescent??14,iw=Math.max(right+left,1),ih=Math.max(asc+desc,1);
   ctx.fillStyle='#5c645a';ctx.fillText(txt,px+(512-iw)/2+left,py+(128-ih)/2+asc);ctx.restore();
   const pad=8,l=(512-iw)/2-pad,t=(128-ih)/2-pad,cw=iw+2*pad,ch=ih+2*pad;
   info=this.planting33Crop={uv:[(px+l)/4096,1-(py+t+ch)/4096,cw/4096,ch/4096],w:.50*cw/iw,h:.16*ch/ih};
  }
  this.mesh('plane',this.geo('plane',G.plane),0,1.40,.123,info.w,info.h,1,'#ffffff',8,.8,0,info.uv);
 };
 P.snowArch33=function(){
  for(const side of[-1,1]){this.box(side*1.32,1.75,0,.40,3.5,.43,'#bbb9aa',10);this.box(side*1.32,.12,0,.55,.24,.65,stone,10);this.box(side*1.32,1.9,.23,.26,2.5,.05,'#c7c2b1',10);}
  this.box(0,3.13,0,2.3,.35,.34,'#b9b6a7',10);this.box(0,3.52,0,3.25,.30,.54,'#c3c0b1',10);this.box(0,3.70,0,3.4,.15,.64,stone,10);
  this.lettering('断桥残雪',0,3.16,.186,1.7,.21,0,'#716c59');
 };
 P.willowArch33=function(){
  for(const side of[-1,1]){this.box(side*1.22,1.65,0,.39,3.3,.42,'#aaa997',10);for(const z of[-1,1])this.beam([side*1.22,2.97,z*.10],[side*1.76,.06,z*1.0],.065,'#858f85',29);}
  this.box(0,3.30,0,3.15,.28,.50,'#b6b29c',10);this.box(0,3.49,0,3.23,.13,.54,stone,10);
 };
 P.democracyScience33=function(){
  this.cyl(0,0,0,1.18,.26,'#bcb9aa',8,1,10);
  const ribbon=(key,curve,width)=>{const geo=this.geo(key,()=>{const g=new G.Geometry(),n=100,edges=[];for(let i=0;i<=n;i++){const t=i/n,a=curve(t),prev=curve(Math.max(0,t-.0001)),next=curve(Math.min(1,t+.0001)),dx=next[0]-prev[0],dy=next[1]-prev[1],l=Math.hypot(dx,dy)||1,nx=-dy/l*width/2,ny=dx/l*width/2;edges.push([[a[0]-nx,a[1]-ny,a[2]],[a[0]+nx,a[1]+ny,a[2]]]);}for(let i=0;i<n;i++){const [p,q]=edges[i],[v,r]=edges[i+1];g.quad(p,v,r,q);g.quad(q,r,v,p);}return g;});this.mesh(key,geo,0,.27,0,1,1,1,'#a5aea9',29);};
  ribbon('ds33-d',t=>{const a=t*TAU;return[-.37+.56*Math.sin(a),.87+.80*Math.cos(a),-.12+.10*Math.sin(a)];},.27);
  ribbon('ds33-s',t=>[.66*Math.sin(t*PI*1.63+.7),.05+t*2.06,.32*Math.sin(t*TAU)],.40);
  this.sphere(-.291,2.57,.0,.29,.29,.29,'#8c8e79',29,0,true);
 };
 P.laozi33=function(){
  const white='#d1d3c7';this.box(0,.08,0,1.62,.16,1.35,'#aeb4a8',10);this.cyl(0,.16,0,.66,.23,white,32,1,10);this.lettering('老子',0,.29,.66,.65,.19,0,'#716c59');
  this.local(0,.39,0,0,()=>{
   loft(this,'lao34-robe',[[0,.57,.45],[.12,.59,.45],[.30,.49,.37],[.62,.43,.31],[1.10,.40,.28],[1.43,.40,.28],[1.72,.30,.23],[1.81,.17,.15],[1.86,.05,.05]],white);
   this.sphere(0,1.95,0,.20,.26,.18,white,10,0,true);this.sphere(0,1.91,.165,.038,.077,.040,white,10,0,true);this.sphere(0,2.07,-.085,.205,.19,.15,white,10,0,true);
   loft(this,'lao34-beard',[[1.25,.018,.02,0,.34],[1.39,.065,.046,-.015,.36],[1.58,.14,.055,0,.34],[1.72,.15,.061,0,.30],[1.83,.10,.052,0,.25]],white);
   for(const side of[-1,1]){this.beam([side*.035,2.015,.15],[side*.118,2.01,.13],.012,white,10);this.beam([side*.046,1.985,.163],[side*.105,1.981,.145],.005,'#a6aea0',10);}
   for(let j=-2;j<=2;j++){const pts=[[j*.032,1.76,.357],[j*.040,1.62,.395],[j*.028+.018,1.46,.413],[j*.009,1.31,.372]];for(let k=1;k<pts.length;k++)this.beam(pts[k-1],pts[k],.008,'#bdc4b7',10);}
   for(const side of[-1,1])this.local(side*.32,0,.07,0,()=>loft(this,'lao34-sleeve-'+side,[[.66,.09,.12,side*.10,.06],[.81,.13,.16,side*.09,.08],[1.02,.16,.18,side*.06,.10],[1.25,.175,.19,side*.015,.06],[1.48,.16,.18,-side*.04,0],[1.66,.07,.09,-side*.12,-.025]],white));
   this.sphere(-.37,1.20,.31,.08,.10,.10,white,10,0,true);this.sphere(.34,1.39,.29,.075,.12,.09,white,10,0,true);
   for(const side of[-1,1])this.beam([side*.37,1.15,.32],[side*.42,.79,.23],.043,white,10);
   const robeRows=[[0,.57,.45],[.12,.59,.45],[.30,.49,.37],[.62,.43,.31],[1.10,.40,.28],[1.43,.40,.28]];
   for(let j=0;j<9;j++){const a=.17+j*TAU/9,pts=[];for(let k=0;k<=14;k++){const y=.08+k*.078;let n=1;while(n<robeRows.length-1&&robeRows[n][0]<y)n++;const p=robeRows[n-1],q=robeRows[n],t=(y-p[0])/(q[0]-p[0]),rx=p[1]+t*(q[1]-p[1]),rz=p[2]+t*(q[2]-p[2]),angle=a+.022*Math.sin(k*.4);pts.push([Math.cos(angle)*(rx+.008),y,Math.sin(angle)*(rz+.008)]);}for(let k=1;k<pts.length;k++)this.beam(pts[k-1],pts[k],.012,white,10);}
   this.box(0,1.17,.40,.62,.055,.025,white,10);
   for(const side of[-1,1])for(let j=0;j<3;j++)this.beam([side*(.14+j*.025),2.02,-.02],[side*(.23+j*.015),1.62,.05],.022,'#b6beaf',10);
  });
 };
 P.revitalization33=function(){
  const revOpts={subdiv:7,footY:-.18,footStart:.04,footSpan:.34,roughScale:[.004,.022],zRough:[.2,.75],freq:[3.1,1.7,1.73,.9],zBias:.002};
  this.local(0,0,0,0,()=>sculptBoulder(this,'revitalization33-rock',[[-.88,-.02],[-.96,.42],[-.76,1.08],[-.50,1.68],[-.16,2.56],[.18,2.78],[.40,2.56],[.54,1.25],[.88,.44],[.88,-.02]],1.35,[[.74,.234],[.98,.05],[.94,-.22],[.68,-.36]],'#ab9e80',{...revOpts,seed:7}));
  const sub=[[-.42,0],[-.48,.20],[-.22,.39],[.22,.37],[.46,.18],[.40,0]];
  for(const[idx,x,z,sx,sy,r,c]of [[0,-.84,.28,1.15,1.05,.35,'#9b9178'],[1,.86,.24,1.10,.95,-.40,'#928971'],[2,-.38,.36,.85,.82,.15,'#a3977c'],[3,.42,.35,.88,.85,-.22,'#968d76'],[4,-.74,-.26,1.20,1.15,-.50,'#8d856f'],[5,.70,-.28,1.08,1.00,.45,'#978e77']])
   this.local(x,0,z,r,()=>sculptBoulder(this,'revitalization33-base-'+idx,sub,.18,[[.76,.22*sx],[1,.04*sx],[.78,-.20*sx]],c,{...revOpts,seed:19+idx*5}));
  for(const [i,ch]of [...'振興中華'].entries()){
   const key='revival-turquoise-'+ch;let uv=this.signs.get(key);if(!uv){const n=this.nSigns++,px=n%8*512,py=Math.floor(n/8)*128;this.ctx.clearRect(px,py,512,128);this.ctx.font='90px "Songti SC",serif';this.ctx.fillStyle='#60b4a2';this.ctx.textAlign='center';this.ctx.textBaseline='middle';this.ctx.save();this.ctx.translate(px+256,py+64);this.ctx.scale(4,1);this.ctx.fillText(ch,0,0);this.ctx.restore();uv=[px/4096,1-(py+128)/4096,512/4096,128/4096];this.signs.set(key,uv);}
   this.mesh('plane',this.geo('plane',G.plane),.035,2.16-i*.42,.249,.35,.39,1,'#ffffff',8,0,0,uv);
  }
 };
 P.pkuStar33=function(){
  this.box(0,.12,0,2.4,.24,1.72,'#aeb5ac',10);this.box(0,.58,0,1.93,.70,1.35,'#929d94',10);
  for(let k=0;k<4;k++){
   const radius=1.17+k*.255,width=.18,key='pku-star33-band-'+k;
   const geo=this.geo(key,()=>{const g=new G.Geometry();for(let j=0;j<64;j++){
    const a=-.12+j*(PI+.24)/64,c=-.12+(j+1)*(PI+.24)/64,q=(t,r,z)=>[-Math.cos(t)*r,2.85-Math.sin(t)*r,z],i=radius-width/2,o=radius+width/2;
    g.quad(q(a,i,.20),q(a,o,.20),q(c,o,.20),q(c,i,.20));g.quad(q(c,i,-.20),q(c,o,-.20),q(a,o,-.20),q(a,i,-.20));
    g.quad(q(a,o,-.20),q(c,o,-.20),q(c,o,.20),q(a,o,.20));g.quad(q(c,i,-.20),q(a,i,-.20),q(a,i,.20),q(c,i,.20));
   }for(const t of[-.12,PI+.12]){const q=(r,z)=>[-Math.cos(t)*r,2.85-Math.sin(t)*r,z],i=radius-width/2,o=radius+width/2;g.quad(q(i,-.20),q(o,-.20),q(o,.20),q(i,.20));}return g;});this.mesh(key,geo,0,0,-k*.055,1,1,1,'#adb5ad',29);
  }
  this.beam([-.10,.92,0],[-.25,1.22,0],.13,'#909f94',29);this.sphere(-1.0,2.77,.19,.32,.32,.32,'#b4a16b',29,0,true);
 };
}

// --- 6. Fences35 (ex fences-v35.js) ---
{
 const paths=new WeakMap(),track=(run,path)=>(paths.set(run,path),run);
 const excluded=new Set(['way/783033430','way/1101754966','way/1498960703','way/320679832','manual/outdoor-zone']);
 function withoutAnimalAInterior(runs,D){
  const f=D.features.find(f=>f.properties.id==='way/1063568534');if(!f)return runs;
  const g=f.geometry,bb=f.properties.bounds,edges=F.polygons(g).flatMap(pg=>pg.flatMap(r=>r.slice(1).map((q,i)=>[r[i],q])));
  return runs.flatMap(run=>{
   if(!run.campus)return[run];const a=run.a,c=run.c;
   if(Math.max(a[0],c[0])<bb[0]||Math.min(a[0],c[0])>bb[2]||Math.max(a[1],c[1])<bb[1]||Math.min(a[1],c[1])>bb[3])return[run];
   const dx=c[0]-a[0],dz=c[1]-a[1],cuts=[0,1],cross=(x,z,u,v)=>x*v-z*u;
   for(const[p,q]of edges){const ex=q[0]-p[0],ez=q[1]-p[1],den=cross(dx,dz,ex,ez);if(Math.abs(den)<1e-10)continue;
    const px=p[0]-a[0],pz=p[1]-a[1],t=cross(px,pz,ex,ez)/den,u=cross(px,pz,dx,dz)/den;
    if(t>1e-9&&t<1-1e-9&&u>=-1e-9&&u<=1+1e-9)cuts.push(t);
   }
   cuts.sort((x,y)=>x-y);const at=t=>[a[0]+dx*t,a[1]+dz*t],out=[];
   for(let k=1;k<cuts.length;k++){const lo=cuts[k-1],hi=cuts[k];if(hi-lo<1e-9)continue;if(!F.inside(at((lo+hi)/2),g))out.push(lo===0&&hi===1?run:track({...run,a:at(lo),c:at(hi)},paths.get(run)));}
   return out;
  });
 }
 function plan(D){const roads=D.features.filter(f=>f.properties.kind==='road'&&f.geometry.type==='LineString'),gates=D.features.filter(f=>f.properties.kind==='gate'),runs=[];
  for(const f of D.features){const p=f.properties,campus=p.kind==='boundary';if(!campus&&(p.kind!=='sport'||excluded.has(p.id)))continue;
   const mesh=!campus&&!/体育场/.test(p.label),h=campus?2.1:mesh?3.8:2.5;
   for(const pg of F.polygons(f.geometry)){let ring=pg[0];
    if(p.id==='way/880624094')ring=[[226.679,503.519],[228.848,543.627],[363.795,535.375],[360.951,497.346],[226.679,503.519]];
    let entrance=null;
    if(!campus){let best=Infinity;for(let i=1;i<ring.length;i++){const a=ring[i-1],c=ring[i],n=Math.ceil(Math.hypot(c[0]-a[0],c[1]-a[1])/2);for(let j=0;j<n;j++){const q=[a[0]+(c[0]-a[0])*(j+.5)/n,a[1]+(c[1]-a[1])*(j+.5)/n];for(const road of roads)for(let k=1;k<road.geometry.coordinates.length;k++){const d=F.distSegment(q,road.geometry.coordinates[k-1],road.geometry.coordinates[k]);if(d<best){best=d;entrance=q;}}}}}
    for(let i=1;i<ring.length;i++){const a=ring[i-1],c=ring[i];if((p.id==='way/880624094'&&i===2)||(p.id==='way/880624093'&&i===4))continue;const path={},len=Math.hypot(c[0]-a[0],c[1]-a[1]),n=Math.max(1,Math.ceil(len/2.4));
     for(let j=0;j<n;j++){const at=t=>[a[0]+(c[0]-a[0])*t,a[1]+(c[1]-a[1])*t],aa=at(j/n),cc=at((j+1)/n),q=at((j+.5)/n),half=len/n/2,style=campus?(Y.Perimeter336East?.style(q)??Y.Perimeter335?.style(q)):null;
      if(style==='building-frontage')continue;
      if(campus&&gates.some(g=>Math.hypot(q[0]-g.geometry.coordinates[0],q[1]-g.geometry.coordinates[1])<(Y.Perimeter335?.clearance(g)??(g.properties.id==='node/2748949454'?20:g.properties.id==='node/380722026'?16:g.properties.id==='node/6018578781'?13:g.properties.id==='node/3087450720'?11:7))+half))continue;
      if(entrance&&Math.hypot(q[0]-entrance[0],q[1]-entrance[1])<2+half)continue;
      if(style!=='masonry'&&style!=='rubble'&&style!=='tiled-wall'&&roads.some(r=>r.geometry.coordinates.slice(1).some((v,k)=>F.distSegment(q,r.geometry.coordinates[k],v)<Math.max(1.4,(r.properties.width||3)/2)+half)))continue;
      runs.push(track({a:aa,c:cc,height:h,mesh,source:p.id,pickId:campus?0:p.pickId,campus,...(style?{style}:{})},path));
     }
    }
   }
  }
  const football=D.features.find(f=>f.properties.id==='way/880624093');
  const z=x=>538.018+(x-321.93)*(535.375-538.018)/(363.795-321.93);
  for(const [left,right]of [[230.3,360.2],[363.2,363.795]]){
   const path={},n=Math.ceil((right-left)/2.4);for(let j=0;j<n;j++){const a=left+(right-left)*j/n,c=left+(right-left)*(j+1)/n;runs.push(track({a:[a,z(a)],c:[c,z(c)],height:3.8,mesh:true,source:'shared-basketball-football-v36',pickId:football.properties.pickId,campus:false},path));}
  }
  return withoutAnimalAInterior(Y.Perimeter336North?Y.Perimeter336North.replaceRuns(runs,D):runs,D);
 }
 function post(b,x,height,col,previous){
  const emit=b.e.add,own=Object.prototype.hasOwnProperty.call(b.e,'add');let current;
  b.e.add=function(key,geometry,matrix,color,meta=[0,0,0,0],uv=[0,0,1,1]){
   const rgb=typeof color==='string'?M.color(color):color;
   const values=new Uint32Array(new Float32Array([...matrix,...rgb.slice(0,3),1,...meta,...uv]).buffer);
   current={key,geometry,values};
   if(previous&&previous.key===key&&previous.geometry===geometry&&previous.values.length===values.length&&values.every((v,i)=>v===previous.values[i]))return;
   return emit.call(this,key,geometry,matrix,color,meta,uv);
  };
  try{b.box(x,height/2,0,.09,height,.09,col,29);}finally{if(own)b.e.add=emit;else delete b.e.add;}
  return current;
 }
 function render(b,D){const runs=plan(D),old=[b.origin,b.rotation,b.id,b.anim];b.origin=[0,0,0];b.rotation=0;b.id=0;b.anim=0;
  try{
   const apron=[[228.848,537.807],[363.795,530.29],[363.795,535.375],[228.848,543.627],[228.848,537.807]];
   const gg=b.geo('sports36-apron',()=>{const g=new Y.Geo.Geometry();for(const t of F.capTriangles([apron]))g.tri([t[0][0],.19,t[0][1]],[t[2][0],.19,t[2][1]],[t[1][0],.19,t[1][1]]);return g;});
   b.mesh('sports36-apron',gg,0,0,0,1,1,1,'#7c9d8b',11);
   let previousRun=null,previousPost=null;
   for(const s of runs){b.id=s.pickId;const len=Math.hypot(s.c[0]-s.a[0],s.c[1]-s.a[1]),r=Math.atan2(-(s.c[1]-s.a[1]),s.c[0]-s.a[0]);b.local((s.a[0]+s.c[0])/2,.16,(s.a[1]+s.c[1])/2,r,()=>{
    if(s.style==='tiled-wall'){Y.Perimeter336East.tiledWall(b,len,s);previousPost=null;return;}
    if(s.style==='north-rail'){Y.Perimeter336North.renderRail(b,len,s);previousPost=null;return;}
    if(s.style==='rubble'){Y.Perimeter335.rubble(b,len,s);previousPost=null;return;}
    if(s.style==='masonry'){Y.Perimeter335.masonry(b,len);previousPost=null;return;}
    const col=s.mesh?'#49675c':'#4b5b51';
    const adjacent=previousRun&&paths.get(s)===paths.get(previousRun)&&s.source===previousRun.source&&s.a[0]===previousRun.c[0]&&s.a[1]===previousRun.c[1];
    post(b,-len/2,s.height,col,adjacent?previousPost:null);previousPost=post(b,len/2,s.height,col,null);
    for(const y of[.22,s.height-.08])b.box(0,y,0,len,.065,.065,col,29);
    if(s.campus)b.box(0,.13,0,len,.26,.34,'#a8aca0',10);
    else if(s.mesh&&s.pickId===51)b.box(0,.10,0,len,.22,.24,'#b4b4aa',21);
    const spacing=s.mesh?.22:.18,n=Math.ceil(len/spacing);for(let j=1;j<n;j++)b.box(-len/2+len*j/n,s.height/2,0,s.mesh?.018:.035,s.height-.16,s.mesh?.018:.035,col,29);
    if(s.mesh)for(let y=.44;y<s.height-.13;y+=.25)b.box(0,y,0,len,.015,.015,col,29);
   });previousRun=s;}Y.Perimeter335?.renderConnections(b,D,runs);
  }finally{[b.origin,b.rotation,b.id,b.anim]=old;}return runs;
 }
 Y.Fences35={plan,render};
}
})(YY);
