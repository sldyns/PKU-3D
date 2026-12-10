/* Consolidated M2c1 Stage-1 Adapters: FirstGym161, Jingyuan165-170, Jianzhai200-details,
   Gates763/765/766/767, Bridge1110, Outdoor768, and shared Changchun853/868/871/872 installers. */
(function(Y){'use strict';
const A=Y.Architecture30,M=Y.M,G=Y.Geo,P=Y.Builder.prototype,PI=Math.PI;
const {cutRecordWorld,recordBounds}=Y.M2c1BakeCore;

// --- Shared Jingyuan after-render helper ---
function wrapArchAfter(id,pickId,fn){
 const prior=A.render;
 A.render=function(b,f,add){
  const result=prior.call(this,b,f,add);
  if(f.properties.id===id&&(pickId==null||f.properties.pickId===pickId)){
   const old=b.id;b.id=f.properties.pickId;
   try{fn(b,f);}finally{b.id=old;}
  }
  return result;
 };
}

// --- 1. FirstGym161 (ex firstgym-entry161.js) ---
{
 const previous=A.render,S={width:2.25,height:2.65,base:2.25,back:-1.2,steps:10};
 function split(poly,n,c){const yes=[],no=[];for(let i=0;i<poly.length;i++){const a=poly[i],b=poly[(i+1)%poly.length],da=M.dot(a.q,n)-c,db=M.dot(b.q,n)-c;(da>=0?yes:no).push(a);if(da*db<0){const t=da/(da-db),v={q:a.q.map((v,k)=>v+(b.q[k]-v)*t),v:a.v.map((v,k)=>v+(b.v[k]-v)*t)};yes.push(v);no.push(v);}}return{yes,no};}
 function face(g,ps,n){if(M.dot(M.cross(M.sub(ps[1],ps[0]),M.sub(ps[2],ps[0])),n)<0)ps.reverse();g.quad(...ps);}
 A.render=function(b,f,add){if(f.properties.pickId!==115||f.properties.id!=='way/240832226')return previous.call(this,b,f,add);
  const emit=b.e.add,rows=[],gym=b.firstGymHistoric,ownGym=Object.prototype.hasOwnProperty.call(b,'firstGymHistoric'),ownAdd=Object.prototype.hasOwnProperty.call(b.e,'add');let depth;
  b.firstGymHistoric=function(p,w,d){depth=d;return gym.call(this,p,w,d);};
  b.e.add=function(k,g,m,c,p,uv){rows.push({k,g,m:new Float32Array(m),c,p,uv});};let result;
  try{result=previous.call(this,b,f,add);}finally{if(ownAdd)b.e.add=emit;else delete b.e.add;if(ownGym)b.firstGymHistoric=gym;else delete b.firstGymHistoric;}
  const arch=rows.filter(r=>r.k==='v30-v18-arch-reveal');if(arch.length!==1||!depth)throw Error('firstgym161 registration changed');
  const frame=new Float32Array(arch[0].m);for(let j=0;j<3;j++){frame[j]/=S.width;frame[4+j]/=S.height;}const inv=M.inverse(frame);
  const ring=[[-S.width/2,0],[S.width/2,0]];for(let i=0;i<=24;i++){const a=i*PI/24;ring.push([S.width/2*Math.cos(a),S.height*(.56+.44*Math.sin(a))]);}
  const planes=ring.map((p,i)=>{const q=ring[(i+1)%ring.length],n=[-(q[1]-p[1]),q[0]-p[0],0];return[n,n[0]*p[0]+n[1]*p[1]];});planes.push([[0,0,1],S.back],[[0,0,-1],-.26]);
  let changed=0,removedSteps=0,removedArchStones=0,jambs=0;
  for(const r of rows){if(r.k==='v30-v18-arch-stone'){removedArchStones++;continue;}if(['v30-v18-arch-reveal','v30-v18-arch-door','v30-v18-arch-door-bar'].includes(r.k))continue;
   if(r.p[3]===.04&&r.c==='#b8bcaf'){removedSteps++;continue;}
   const tr=M.multiply(inv,r.m),out=new G.Geometry();let touched=false;
   if(r.k==='v30-v18-arch-jamb'){
    const g=new G.Geometry(),back=M.inverse(tr);g.v=Array.from(r.g.v);
    for(let i=0;i<g.v.length;i+=8){const q=M.apply(tr,[...g.v.slice(i,i+3),1]);q[2]=-.07+(q[2]+.05)/.30*.10;const p=M.apply(back,q);for(let j=0;j<3;j++)g.v[i+j]=p[j];}
    emit.call(b.e,'firstgym-entry161-jamb-'+jambs++,g,r.m,r.c,r.p,r.uv);continue;
   }
   for(let i=0;i<r.g.v.length;i+=24){let rest=[0,8,16].map(j=>({v:Array.from(r.g.v.slice(i+j,i+j+8)),q:M.apply(tr,[...r.g.v.slice(i+j,i+j+3),1]).slice(0,3)})),parts=[];
    for(const[n,c]of planes){if(rest.length<3)break;const s=split(rest,n,c);if(s.no.length>=3)parts.push(s.no);rest=s.yes;}
    const intersects=rest.length>=3&&Math.hypot(...M.cross(M.sub(rest[1].q,rest[0].q),M.sub(rest[2].q,rest[0].q)))>1e-9;
    if(!intersects){out.v.push(...r.g.v.slice(i,i+24));continue;}touched=true;
    for(const p of parts)for(let j=1;j+1<p.length;j++){const vs=[p[0],p[j],p[j+1]];if(Math.hypot(...M.cross(M.sub(vs[1].v.slice(0,3),vs[0].v.slice(0,3)),M.sub(vs[2].v.slice(0,3),vs[0].v.slice(0,3))))>1e-10)out.v.push(...vs[0].v,...vs[1].v,...vs[2].v);}
   }
   if(touched){if(r.g.detailWidth!==undefined)out.detailWidth=r.g.detailWidth;emit.call(b.e,'firstgym-entry161-cut-'+changed++,out,r.m,r.c,r.p,r.uv);}else emit.call(b.e,r.k,r.g,r.m,r.c,r.p,r.uv);
  }
  if(changed<1||removedSteps<1||removedArchStones!==19||jambs!==2)throw Error('firstgym161 wall/stair source changed');
  const cavity=new G.Geometry();for(let i=0;i<ring.length;i++){const p=ring[i],q=ring[(i+1)%ring.length];if(i===0)continue;face(cavity,[[...p,S.back],[...q,S.back],[...q,0],[...p,0]],[-(q[1]-p[1]),q[0]-p[0],0]);}
  for(let i=1;i+1<ring.length;i++)cavity.tri([...ring[0],S.back],[...ring[i],S.back],[...ring[i+1],S.back]);
  emit.call(b.e,'firstgym-entry161-recess',cavity,frame,'#70766e',[10,115,0,.51]);
  const stone=new G.Geometry(),angles=[0,PI],jointHalf=.006;
  for(let i=1;i<76;i++)angles.push(i*PI/76);for(let i=1;i<24;i++)angles.push(i*PI/24);for(let i=1;i<19;i++){const a=i*PI/19;angles.push(a-jointHalf,a,a+jointHalf);}
  const knots=angles.sort((a,b)=>a-b).filter((a,i,all)=>!i||a-all[i-1]>1e-10);
  function section(a){const t=a/PI*24,j=Math.min(23,Math.floor(t)),f=t-j,p=ring[j+2],q=ring[j+3],inner=[p[0]+(q[0]-p[0])*f,p[1]+(q[1]-p[1])*f];
   const outer=[(S.width/2+.28)*Math.cos(a),S.height*.56+(S.height*.44+.28)*Math.sin(a)];let z=.03;
   for(let k=1;k<19;k++)z=Math.min(z,.03-.012*Math.max(0,1-Math.abs(a-k*PI/19)/jointHalf));
   return{inner,outer,z};
  }
  for(let i=0;i+1<knots.length;i++){const p=section(knots[i]),q=section(knots[i+1]),a=(knots[i]+knots[i+1])/2;
   face(stone,[[...p.inner,p.z],[...p.outer,p.z],[...q.outer,q.z],[...q.inner,q.z]],[0,0,1]);
   face(stone,[[...p.inner,0],[...p.inner,p.z],[...q.inner,q.z],[...q.inner,0]],[-Math.cos(a),-Math.sin(a),0]);
   face(stone,[[...p.outer,-.07],[...q.outer,-.07],[...q.outer,q.z],[...p.outer,p.z]],[Math.cos(a),Math.sin(a),0]);
  }
  emit.call(b.e,'firstgym-entry161-arch-ring',stone,frame,'#bcbcaf',[10,115,0,.53]);
  const stair=new G.Geometry(),width=3.25,front=.03*depth+3.87,run=.33,landingFront=front-9*run,ground=-S.base;
  const profile=[[S.back,ground],[front,ground]];for(let i=0;i<10;i++){const z=front-i*run,y=ground+(i+1)*S.base/10;profile.push([z,y],[i===9?S.back:z-run,y]);}
  for(let i=0;i<profile.length;i++){const p=profile[i],q=profile[(i+1)%profile.length];face(stair,[[-width/2,p[1],p[0]],[width/2,p[1],p[0]],[width/2,q[1],q[0]],[-width/2,q[1],q[0]]],[0,p[0]-q[0],q[1]-p[1]]);}
  for(const s of[-1,1])for(let i=1;i+1<profile.length;i++){const pts=[profile[0],profile[i],profile[i+1]].map(p=>[s*width/2,p[1],p[0]]);if(s>0)pts.reverse();if(Math.hypot(...M.cross(M.sub(pts[1],pts[0]),M.sub(pts[2],pts[0])))>1e-10)stair.tri(...pts);}
  emit.call(b.e,'firstgym-entry161-stair',stair,frame,'#b8bcaf',[10,115,0,.04]);
  const wall=new G.Geometry(),x=-width/2-.16,thick=.32,topFront=ground+.65,topRear=.78,zRear=-.07;
  const cross=[[front,ground],[front,topFront],[landingFront,topRear],[zRear,topRear],[zRear,ground]];
  for(let i=0;i<cross.length;i++){const p=cross[i],q=cross[(i+1)%cross.length];face(wall,[[x-thick/2,p[1],p[0]],[x+thick/2,p[1],p[0]],[x+thick/2,q[1],q[0]],[x-thick/2,q[1],q[0]]],[0,p[0]-q[0],q[1]-p[1]]);}
  for(const s of[-1,1])for(let i=1;i+1<cross.length;i++){const pts=[cross[0],cross[i],cross[i+1]].map(p=>[x+s*thick/2,p[1],p[0]]);if(s>0)pts.reverse();wall.tri(...pts);}
  emit.call(b.e,'firstgym-entry161-stone-side',wall,frame,'#b6b9ac',[10,115,0,.53]);
  return result;
 };
 Y.FirstGymEntry161=S;
}

// --- 2. Jingyuan 165, 170, 166-facade, 166-gate159, 169 ---
{
 const ID='way/272364819',prefix='jingyuan165-gate-',frame=()=>({centre:[(-202.065-201.664)/2,(119.073+137.905)/2],r:1.5836520673048133});
 wrapArchAfter(ID,null,b=>{const f=frame(),add=b.e.add;b.e.add=function(k,g,m,c,p,uv){return add.call(this,prefix+k,g,m,c,p,uv);};
  try{b.local(f.centre[0],0,f.centre[1],f.r,()=>{
   const stone='#aaa89b',brick='#9e9e91',red='#7e3329';
   for(const s of[-1,1]){b.box(s*1.51,2.04,0,.72,4.08,1.00,brick,18,.7);b.box(s*1.51,.16,0,.83,.32,1.10,stone,10,.72);b.box(s*1.19,1.63,.18,.18,3.26,.25,red,20,.86);b.box(s*1.19,.36,.21,.29,.72,.38,stone,10,.88);b.beam([s*1.10,3.10,.18],[s*.90,3.32,.18],.09,red,20,.9);}
   b.box(0,3.52,.18,2.56,.52,.28,red,20,.9);b.box(0,3.91,0,3.75,.30,1.06,brick,18,.72);b.v9PaintedBeam(0,4.02,.55,2.43,.36);b.v9Roof(0,4.28,0,4.62,2.28,.90,'gable',1.8);
  });}finally{b.e.add=add;}
 });
 Y.Jingyuan165Details={id:ID,prefix,frame};
}
{
 const ID='way/272364824',prefix='jingyuan170-gate-',frame=()=>({centre:[(-126.91-126.551)/2,(117.241+135.562)/2],r:4.730007344283843});
 wrapArchAfter(ID,null,b=>{const f=frame(),add=b.e.add;b.e.add=function(k,g,m,c,p,uv){return add.call(this,prefix+k,g,m,c,p,uv);};
  try{b.local(f.centre[0],0,f.centre[1],f.r,()=>{
   const stone='#aaa89e',red='#914c45',brick='#93958b';
   for(const s of[-1,1]){
    b.box(s*1.39,1.75,0,.68,3.50,.91,brick,18,.7);
    const shoulder=new G.Geometry(),raw=G.box().v;
    for(let i=0;i<raw.length;i+=24){const pts=[0,8,16].map(j=>{const x=raw[i+j],y=raw[i+j+1],z=raw[i+j+2],t=y+.5;return[x*(.68+.10*t),3.50+.22*t,-.455+(z+.5)*(.91+.05*t)];});shoulder.tri(...pts);}
    b.mesh('brick-shoulder174',b.geo('brick-shoulder174',()=>shoulder),s*1.39,0,0,1,1,1,brick,18,.7);
    for(const [lo,hi,w,front]of[[3.72,3.84,.78,.505],[3.84,3.96,.85,.535],[3.96,4.12,.81,.515]])b.box(s*1.39,(lo+hi)/2,(front-.455)/2,w,hi-lo,front+.455,brick,18,.7);
    b.box(s*1.39,.13,0,.78,.26,1.03,stone,10,.72);b.box(s*1.055,1.86,.13,.15,3.08,.23,red,20,.85);b.box(s*1.055,.68,.28,.29,.72,.40,stone,10,.87);
    b.mesh('plain-door',b.geo('plain-door',G.box),s*.489,1.82,.13,.969,3.0,.12,red,20,.88);
    b.box(s*.70,3.50,.17,.16,.15,.27,'#7e423b',20,.91);b.sphere(s*.70,3.50,.32,.11,.11,.035,'#76504b',20,.92,true);
   }
   b.box(0,3.42,.13,2.26,.22,.25,red,20,.89);b.box(0,3.78,.02,2.50,.52,.30,red,20,.89);
   b.box(0,.08,.73,1.42,.16,.92,stone,10,.2);b.box(0,.16,.38,2.08,.32,.68,'#b1afa3',10,.22);
   b.v9Roof(0,4.19,0,4.26,2.22,.90,'gable',1.8);
  });}finally{b.e.add=add;}
 });
 Y.Jingyuan170Details={id:ID,prefix,frame};
}
{
 const prior=A.render,ID='way/272364820',prefix='jingyuan166-facade-';
 function face(b,z){
  const red='#82382e',wood='#8c4435',tile='#737975';
  for(let j=-2;j<=2;j++){
   const x=j*3.12,door=j===0||j===-2,bottom=door?.82:1.55,top=4.35;
   b.box(x,(bottom+top)/2,z+.08,2.88,top-bottom,.12,'#475451',5,.85);
   if(!door)b.box(x,1.175,z+.14,2.88,.71,.15,red,20,.85);
   for(const s of[-1,1])b.box(x+s*1.49,2.58,z+.19,.20,3.52,.25,red,20,.90);
   b.box(x,.90,z+.19,2.98,.16,.23,red,20,.91);b.box(x,4.28,z+.19,2.98,.18,.23,red,20,.91);b.box(x,2.58,z+.22,.10,3.35,.14,wood,20,.94);
   const low=door?1.05:1.70;for(let y=low+.45;y<4.15;y+=.56)b.box(x,y,z+.24,2.82,.055,.09,wood,20,.95);
   for(const dx of[-1.02,-.52,.52,1.02])b.box(x+dx,(low+4.18)/2,z+.24,.055,4.18-low,.09,wood,20,.95);
  }
  b.box(0,4.43,z+.30,15.88,.24,.47,red,20,1.01);b.box(0,5.15,z-.18,16.04,1.30,.28,red,20,1.02);
  const width=18.45,depth=2.0,high=5.78,low=4.63,N=22,U=46,height=t=>low+(high-low)*Math.pow(t,1.6),point=(x,t,dy=0)=>[x,height(t)+dy,z+depth*(1-t)-.12],roof=new G.Geometry();
  for(let j=0;j<N;j++)for(let i=0;i<U;i++){const a=-width/2+width*i/U,c=-width/2+width*(i+1)/U,t=j/N,v=(j+1)/N;roof.quad(point(a,t),point(c,t),point(c,v),point(a,v));roof.quad(point(a,v,-.13),point(c,v,-.13),point(c,t,-.13),point(a,t,-.13));}
  for(const x of[-width/2,width/2])for(let j=0;j<N;j++)roof.quad(point(x,j/N),point(x,(j+1)/N),point(x,(j+1)/N,-.13),point(x,j/N,-.13));
  for(const t of[0,1])roof.quad(point(-width/2,t),point(width/2,t),point(width/2,t,-.13),point(-width/2,t,-.13));
  b.mesh('lean-roof',roof,0,0,0,1,1,1,'#697070',25,1.5);
  const tiles=new G.Geometry();for(let x=-width/2+.2;x<width/2-.1;x+=.41){let last;for(let j=0;j<=22;j++){const t=j/22,ring=Array.from({length:7},(_,k)=>{const a=k/6*PI,p=point(x,t,.026);return[p[0]+.058*Math.cos(a),p[1]+.058*Math.sin(a),p[2]];});if(last)for(let k=0;k<6;k++)tiles.quad(last[k],last[k+1],ring[k+1],ring[k]);last=ring;}}
  b.mesh('lean-cover-tiles',tiles,0,0,0,1,1,1,tile,25,1.535);b.box(0,4.50,z+1.76,width,.20,.27,'#645b4c',20,1.45);
  for(let x=-7.8;x<=7.8;x+=.78)b.box(x,4.49,z+.93,.085,.14,2.05,'#866e50',20,1.44);
 }
 A.render=function(b,f,add){if(f.properties.id!==ID)return prior.call(this,b,f,add);
  const original=b.historicJingyuan,own=Object.hasOwn(b,'historicJingyuan');let held=[],bb;
  b.historicJingyuan=function(p,w,d){const emit=this.e.add,back=-d/2+5.2,bw=w-1.8,front=back+4.8,box=this.box,lattice=this.v9Lattice,door=this.heritageDoor;bb=[Infinity,Infinity,Infinity,-Infinity,-Infinity,-Infinity];
   this.e.add=(k,g,m,c,par,uv)=>{if(![0,3,16].includes(par[0]))for(let i=0;i<g.v.length;i+=8){const q=M.apply(m,[g.v[i],g.v[i+1],g.v[i+2],1]);if(q[1]>=1.3)for(let j=0;j<3;j++){bb[j]=Math.min(bb[j],q[j]);bb[j+3]=Math.max(bb[j+3],q[j]);}}};
   const solids=this.solidAreas.length,buildings=this.mapBuildings.length;
   try{original.call(this,p,w,d);}finally{this.e.add=emit;this.solidAreas.length=solids;this.mapBuildings.length=buildings;}
   const atBack=()=>Math.abs(this.origin[2]-back)<1e-5&&Math.abs(this.rotation)<1e-5;
   this.box=function(x,y,z,ww,h,dd,c,mat,part,r){
    if(atBack()&&Math.abs(y-4.75)<1e-6&&Math.abs(h-8.3)<1e-6&&ww===bw){box.call(this,0,y,-.25,ww,h,9.1,c,mat,part,r);for(const s of[-1,1])box.call(this,s*(8.02+(bw/2-8.02)/2),y,4.55,bw/2-8.02,h,.50,c,mat,part,r);box.call(this,0,7.35,4.55,16.04,3.1,.50,c,mat,part,r);return;}
    if(atBack()&&Math.abs(y-4.79)<1e-5&&Math.abs(z-5.04)<1e-5&&Math.abs(x)<8.02){return box.call(this,x,7.295,z,ww,2.99,dd,c,mat,part,r);}
    if(atBack()&&Math.abs(y-4.56)<1e-5&&z>0){for(const s of[-1,1])box.call(this,s*(8.02+(ww/2-8.02)/2),y,z,ww/2-8.02,h,dd,c,mat,part,r);return;}
    return box.call(this,x,y,z,ww,h,dd,c,mat,part,r);
   };
   this.v9Lattice=function(...a){if(Math.abs(this.origin[2]-(back+4.85))>1e-5||Math.abs(this.rotation)>1e-5||a[1]>=4)return lattice.apply(this,a);const output=this.e.add,window=[];let lo=Infinity,hi=-Infinity;this.e.add=(k,g,m,c,p,uv)=>{window.push({k,g,m:new Float32Array(m),c,p:[...p],uv});for(let i=0;i<g.v.length;i+=8){const x=M.apply(m,[g.v[i],g.v[i+1],g.v[i+2],1])[0];lo=Math.min(lo,x);hi=Math.max(hi,x);}};try{lattice.apply(this,a);}finally{this.e.add=output;}if(hi<=-8.02||lo>=8.02)for(const q of window)output.call(this.e,q.k,q.g,q.m,q.c,q.p,q.uv);};
   this.heritageDoor=function(...a){if(atBack()&&Math.abs(a[2]-5.09)<1e-5)return;return door.apply(this,a);};
   try{original.call(this,p,w,d);}finally{this.box=box;this.v9Lattice=lattice;this.heritageDoor=door;}
   this.e.add=(k,g,m,c,par,uv)=>held.push({k,g,m:new Float32Array(m),c,par:[...par],uv});
   try{face(this,front);}finally{this.e.add=emit;}
  };
  let result;try{result=prior.call(this,b,f,add);}finally{if(own)b.historicJingyuan=original;else delete b.historicJingyuan;}
  if(result?.frame&&bb){const fr=result.frame,root=M.multiply(M.transform([fr.centre[0],0,fr.centre[1]],result.scale,fr.r),M.transform([-(bb[0]+bb[3])/2,0,-(bb[2]+bb[5])/2],[1,1,1],0));for(const q of held)b.e.add(prefix+q.k,q.g,M.multiply(root,q.m),q.c,[q.par[0],f.properties.pickId,0,q.par[3]],q.uv);}
  return result;
 };
 Y.Jingyuan166Facade={id:ID,prefix};
}
{
 const ID='way/272364820',prefix='jingyuan166-gate159-',L={centre:[-202.9625,180.7607],r:Math.atan2(18.932,-.402),width:1.80,doorBottom:.48,doorTop:3.10,step:.16,pathEnd:[-205.15,179.8866],pathTop:.12,ground:.12};
 wrapArchAfter(ID,null,b=>{const old=b.e.add;b.e.add=function(k,...args){return old.call(this,prefix+k,...args);};
  const box=(name,x,y,z,w,h,d,c,mat=10)=>b.mesh(name,b.geo(name,G.box),x,y,z,w,h,d,c,mat,.88);
  try{
   b.local(L.centre[0],L.ground,L.centre[1],L.r,()=>{
    const stone='#aca99f',brick='#94968e',red='#a02f2b';
    for(const s of[-1,1]){box('pier',s*1.26,1.77,0,.68,3.54,.74,brick,18);box('pier-foot',s*1.26,.14,0,.76,.28,.84,stone);box('jamb',s*.92,1.80,.16,.10,2.64,.15,'#752d28',20);box('collar',s*.955,.83,.23,.20,.70,.28,'#c1c0b4');box('leaf',s*.4525,1.79,.17,.895,2.62,.12,red,20);box('lower-rail',s*.4525,.66,.239,.895,.10,.024,'#862723',20);}
    box('head',0,3.14,.10,2.06,.14,.34,'#793d30',20);for(const s of[-1,1])box('pier-cap',s*1.26,3.57,0,.76,.10,.82,brick,18);
    box('north-plaque',1.26,2.65,.388,.27,.67,.045,'#795535',20);if(b.lettering)for(const [i,ch]of[...'二院'].entries())b.lettering(ch,1.26,2.80-i*.27,.418,.18,.23,0,'#d6b675');
    box('south-metal-plaque',-1.26,2.53,.388,.40,.34,.043,'#b4a877',29);
    for(let i=0;i<3;i++)box('step-'+i,0,(i+1)*L.step/2,1.35-i*.34,2.54-i*.18,(i+1)*L.step,.36,stone);
    box('landing',0,.24,-.12,2.20,.48,1.26,'#b7b3a7');
    for(const s of[-1,1]){
     box('wall',s*2.35,.74,0,1.5,1.48,.48,'#a6a18b',11);box('wall-cap',s*2.35,1.50,0,1.58,.10,.55,stone);
     const colors=['#a49b85','#929385','#b0a38d','#888d84','#b1aa96'];let base=.025;
     for(let row=0;row<4;row++){const h=[.35,.30,.39,.35][row],weights=[[1,.8,1.2,.9],[.65,1.1,.8,1.15,.7],[1.2,.75,1,.85],[.8,1.15,.85,1.1]][row],total=weights.reduce((a,c)=>a+c,0);let x=1.62;
      for(let col=0;col<weights.length;col++){const w=weights[col]/total*1.46,k=(row*3+col+(s>0?0:2))%5,key='stone-chip-'+k;
       const geom=b.geo(key,()=>{const shapes=[[[0,.15],[.12,0],[.81,0],[1,.21],[.93,.86],[.69,1],[.09,.92]],[[0,.25],[.2,0],[.86,.07],[1,.42],[.84,1],[.13,.91]],[[0,.08],[.68,0],[1,.19],[.9,.77],[.66,1],[.07,.86]],[[0,.19],[.16,0],[.91,.11],[1,.77],[.76,1],[.08,.91]],[[0,.31],[.28,0],[.88,.05],[1,.35],[.88,.93],[.31,1],[.03,.79]]],ring=shapes[k].map(p=>[p[0]-.5,p[1]-.5]),g=new G.Geometry(),p=(i,z,scale=1)=>[ring[i][0]*scale,ring[i][1]*scale,z];for(let i=0;i<ring.length;i++){const j=(i+1)%ring.length;g.tri([0,0,.5],p(i,.5,.91),p(j,.5,.91));g.tri([0,0,-.5],p(j,-.5),p(i,-.5));g.quad(p(i,-.5),p(j,-.5),p(j,.20),p(i,.20));g.quad(p(i,.20),p(j,.20),p(j,.5,.91),p(i,.5,.91));}return g;});
       b.mesh(key,geom,s*(x+w/2),base+h/2,.251,w-.019,h-.02,.038,colors[(row+col*2+(s>0?0:1))%5],10,.89);x+=w;
      }base+=h+.016;
     }
     for(let i=0;i<8;i++)box('fence',s*(1.68+i*.19),1.94,0,.028,.80,.035,'#514e43',20);box('fence-head',s*2.35,2.34,0,1.5,.036,.045,'#514e43',20);
    }
   });
   const n=[Math.sin(L.r),Math.cos(L.r)],end=L.centre.map((v,i)=>v-.73*n[i]),a=L.pathEnd,dx=end[0]-a[0],dz=end[1]-a[1],len=Math.hypot(dx,dz),side=[-dz/len*.79,dx/len*.79],g=new G.Geometry();
   const p=(q,y,s)=>[q[0]+side[0]*s,y,q[1]+side[1]*s],al=p(a,L.pathTop,-1),ar=p(a,L.pathTop,1),high=u=>[L.centre[0]+Math.cos(L.r)*u-n[0]*.75,.60,L.centre[1]-Math.sin(L.r)*u-n[1]*.75],el=high(.79),er=high(-.79),bottom=q=>[q[0],.02,q[2]];
   g.quad(al,ar,er,el);g.quad(el,er,bottom(er),bottom(el));g.quad(ar,bottom(ar),bottom(er),er);g.quad(el,bottom(el),bottom(al),al);g.quad(ar,al,bottom(al),bottom(ar));
   b.mesh('court-walk',g,0,0,0,1,1,1,'#bcb9a5',21,.10);
  }finally{b.e.add=old;}
 });
 Y.Jingyuan166Gate159={id:ID,prefix,layout:L};
}
{
 const ID='way/272364823',prefix='jingyuan169-gate-',frame=()=>({centre:[-125.996+(178.899-170.394)/(188.192-170.394)*.333,178.899],r:4.725890360807});
 const profile=points=>{const g=new G.Geometry();for(let i=0;i<points.length;i++){const a=points[i],c=points[(i+1)%points.length];g.tri([0,0,.5],[...a,.5],[...c,.5]);g.tri([0,0,-.5],[...c,-.5],[...a,-.5]);g.quad([...a,-.5],[...c,-.5],[...c,.5],[...a,.5]);}return g;};
 function adorn(b){
  const red='#81382f',gold='#c0a469',blue='#315e79',green='#447b75',ink='#334847';
  const flower=profile(Array.from({length:96},(_,i)=>{const a=i/96*PI*2,r=.5*(1+.105*Math.cos(6*a));return[r*Math.cos(a),r*Math.sin(a)];}));
  for(const s of[-1,1]){b.mesh('flower',flower,s*.64,3.48,.312,.30,.34,.028,gold,20,.96);b.mesh('flower',flower,s*.64,3.48,.330,.261,.301,.018,blue,20,.97);b.box(s*1.38,4.035,.508,.24,.60,.048,ink,20,.96);b.box(s*1.425,4.035,.536,.10,.57,.012,blue,20,.98);b.box(s*1.35,4.035,.537,.044,.57,.014,green,20,.98);}
  const pp=[[-.5,.16],[.5,.16]];for(let i=0;i<=48;i++){const a=i/48*PI,r=.5*(1+.026*Math.cos(a*12));pp.push([r*Math.cos(a),-.58*Math.sin(a)]);}pp.reverse();
  const pendant=profile(pp);for(const [scale,z,c]of[[1,.5155,red],[.92,.555,gold],[.84,.572,'#babbaa'],[.76,.589,green],[.67,.606,'#7f8a83']])b.mesh('pendant',pendant,0,4.175,z,scale,scale*.75,scale===1?.065:.022,c,20,.99);
  const g=new G.Geometry(),unit=G.box(),rect=(x,y,w,h,z=.323)=>{for(let i=0;i<unit.v.length;i+=8)g.v.push(unit.v[i]*w+x,unit.v[i+1]*h+y,unit.v[i+2]*.014+z,...unit.v.slice(i+3,i+8));};
  for(const side of[-1,1])for(let i=0;i<6;i++){const x=side*1.285,y=3.79+i*.096,n=16,r=.023;for(let j=0;j<n;j++){const a=j/n*PI*2,d=(j+1)/n*PI*2;g.tri([x,y,.534],[x+r*Math.cos(a),y+r*Math.sin(a),.534],[x+r*Math.cos(d),y+r*Math.sin(d),.534]);}}
  for(let i=0;i<15;i++){const x=-1.54+i*.22,y=4.40,w=.15,h=.13,t=.013;rect(x-w/2,y,t,h,.534);rect(x+w/2,y,t,h,.534);rect(x,y+h/2,w,t,.534);rect(x,y-h/2,w,t,.534);rect(x+.019,y,.067,t,.534);rect(x-.012,y+.018,t,.057,.534);b.box(x+.035,4.30,.515,.08,.075,.018,blue,20,.95);}
  b.mesh('gold-pattern',g,0,0,0,1,1,1,gold,20,.99);b.box(0,4.485,.555,4.32,.09,.055,red,20,.93);
 }
 function hedge(b){
  const key='jingyuan169-hedge',bundle=b.cache[key]||(b.cache[key]=(()=>{
   const Geo=G.Geometry,R=M.rng(1694903),wood=new Geo(),light=new Geo(),shade=new Geo(),axis=x=>-1.135*(1-(x+8.45)/6.30)+.48;
   function stem(a,c,r){const d=M.norm(M.sub(c,a)),u=M.norm(M.cross(d,[1,0,0])),v=M.cross(d,u),n=7;for(let i=0;i<n;i++){const point=(p,j,k)=>M.add(p,M.add(M.mul(u,Math.cos(j/n*2*PI)*r*k),M.mul(v,Math.sin(j/n*2*PI)*r*k)));wood.quad(point(a,i,1),point(a,i+1,1),point(c,i+1,.38),point(c,i,.38));}}
   for(let i=0;i<21;i++){const x=-8.45+i*.315,z=axis(x);stem([x,.015,z],[x+.035*Math.sin(i),.82+.10*R(),z],.014);for(const side of[-1,1])stem([x,.43,z],[x+side*.11,.90+.08*R(),z+side*.18],.007);}
   for(let col=0;col<96;col++)for(let j=0;j<40;j++){const x=-8.56+(col+R())/96*6.54,a=R()*PI*2,r=j%4===0?.35+R()*.35:.78+R()*.22,center=[x,.69+Math.sin(a)*.52*r+.035*Math.sin(x*2.7),axis(x)+Math.cos(a)*.30*r],n=M.norm([R()-.5,R()-.32,R()-.5]),side=M.norm(M.cross(n,Math.abs(n[1])>.95?[1,0,0]:[0,1,0])),up=M.cross(n,side),size=.045+R()*.026,point=(u,v)=>M.add(center,M.add(M.mul(side,u*size),M.mul(up,v*size))),g=(col+j)%3===0?shade:light;g.quad(point(-1,-1),point(1,-1),point(1,1),point(-1,1),n);}
   return{wood,light,shade};
  })());
  b.mesh('hedge-stems',bundle.wood,0,0,0,1,1,1,'#655e47',6,.84);b.mesh('hedge-shade',bundle.shade,0,0,0,1,1,1,'#435f3e',46,.84);b.mesh('hedge-light',bundle.light,0,0,0,1,1,1,'#60794b',46,.84);
 }
 wrapArchAfter(ID,169,b=>{const f=frame(),add=b.e.add;b.e.add=function(k,g,m,c,p,uv){return add.call(this,prefix+k,g,m,c,p,uv);};
  try{b.local(f.centre[0],0,f.centre[1],f.r,()=>{
   const brick='#898d88',stone='#a2a39b',red='#81382f';
   for(const s of[-1,1]){b.box(s*1.63,2.05,0,.80,4.10,.92,brick,18,.7);b.box(s*1.63,.13,.01,.85,.26,1.00,stone,10,.7);b.box(s*1.21,1.64,.10,.20,3.28,.30,red,20,.9);b.box(s*1.63,3.66,.04,.94,.18,1.06,stone,10,.85);b.box(s*1.63,3.81,.00,1.00,.12,1.10,brick,18,.85);}
   b.box(0,3.48,.08,2.60,.44,.42,red,20,.9);b.box(0,4.03,.03,3.23,.66,.92,red,20,.9);b.box(0,4.28,0,4.14,.40,.44,brick,18,.72);b.box(0,4.40,.19,3.50,.16,.65,red,20,.94);
   const box=b.box,own=Object.hasOwn(b,'box');b.box=function(x,y,z,w,h,d,c,mat,part,...rest){if(c==='#464b46'&&y===-.15&&h===.22)d=.44;if(c==='#866e50'&&h===.1&&d===.74){y+=.27;z=Math.sign(z)*.43;d=.55;}return box.call(this,x,y,z,w,h,d,c,mat,part,...rest);};
   try{b.v9Roof(0,4.48,0,4.90,2.26,1.00,'gable',1.8);}finally{if(own)b.box=box;else delete b.box;}
   adorn(b);b.box(0,.065,.08,2.22,.13,1.00,stone,10,.91);
   for(const [a,c]of[[[-8.60,-1.161],[-2.0,0]],[[2.0,0],[9.40,-1.161]]]){const dx=c[0]-a[0],dz=c[1]-a[1],length=Math.hypot(dx,dz);b.local((a[0]+c[0])/2,0,(a[1]+c[1])/2,-Math.atan2(dz,dx),()=>{b.box(0,.105,0,length,.21,.53,'#92998c',18,.44);b.v9TigerWall(0,0,length,1.46);});}
   hedge(b);
  });}finally{b.e.add=add;}
 });
 Y.Jingyuan169Details={id:ID,prefix,frame};
}

// --- 3. Jianzhai200 Details (ex jianzhai200-details.js) ---
{
 const original=P.northJian;
 P.northJian=function(p,...args){
  if(this.id!==200||p.id!==60)return original.call(this,p,...args);
  const box=this.n17Box,sign=this.sign;
  this.n17Box=function(key,x,y,z,w,h,d,...rest){if(key==='v17-plaster-wall'&&Math.abs(y-5.45)<1e-9&&Math.abs(h-9.3)<1e-9){y-=.035;h+=.07;}return box.call(this,key,x,y,z,w,h,d,...rest);};
  this.sign=function(text,x,y,z,...rest){return sign.call(this,text,x,y,z+(text==='健斋'?.08:0),...rest);};
  try{return original.call(this,p,...args);}finally{this.n17Box=box;this.sign=sign;}
 };
}

// --- 4. Gates 763 / 766 / 767 / 765 (exact hook chain order preserved!) ---
{
 const previous=Y.Gates33.render;
 function frame(f){const road=Y.CAMPUS.features.find(q=>q.properties.id==='way/628032111'),p=f.geometry.coordinates,points=road?.geometry.coordinates,i=points?.findIndex(q=>Math.hypot(q[0]-p[0],q[1]-p[1])<.01);if(i>0&&i<points.length-1){const a=points[i-1],b=points[i+1];return Math.atan2(b[0]-a[0],b[1]-a[1]);}return 0;}
 function canopy(){const g=new G.Geometry(),w=3.1,d=4.4,N=124,H=(x,z)=>3.13+.025*z+.017*Math.cos(2*PI*x/.155),P=(x,z,lower)=>[x,H(x,z)-(lower?.045:0),z];
  for(let i=0;i<N;i++){const a=-w/2+w*i/N,b=-w/2+w*(i+1)/N;g.quad(P(a,-d/2,false),P(a,d/2,false),P(b,d/2,false),P(b,-d/2,false));g.quad(P(b,-d/2,true),P(b,d/2,true),P(a,d/2,true),P(a,-d/2,true));for(const z of[-d/2,d/2]){const ps=[P(a,z,true),P(b,z,true),P(b,z,false),P(a,z,false)];if(z<0)ps.reverse();g.quad(...ps);}}
  for(const x of[-w/2,w/2]){const ps=[P(x,-d/2,true),P(x,d/2,true),P(x,d/2,false),P(x,-d/2,false)];if(x>0)ps.reverse();g.quad(...ps);}return g;
 }
 function model(b){const wall='#dadbd0',metal='#9ca8a4',fr='#b9c5bd',glass='#506a68';
  b.box(-2.70,.13,0,2.30,.26,4.0,'#91958d',10);b.box(-2.70,1.48,-1.92,2.30,2.70,.16,wall,24);b.box(-2.70,1.48,1.92,2.30,2.70,.16,wall,24);b.box(-3.77,1.48,0,.16,2.70,4,wall,24);b.box(-1.63,.73,0,.16,1.2,4,wall,24);b.box(-1.63,2.66,0,.16,.34,4,wall,24);
  for(const z of[-1.88,-.62,.62,1.88])b.box(-1.63,1.91,z,.16,1.16,.10,fr,29);for(const y of[1.33,2.49])b.box(-1.59,y,0,.18,.07,3.88,fr,29);for(const z of[-1.25,0,1.25])b.box(-1.605,1.91,z,.035,1.09,1.16,glass,5);
  b.box(-2.7,2.88,0,2.44,.14,4.12,'#c3c9bf',24);b.box(1.64,1.58,0,.18,3.16,4.65,'#ced1c8',24);for(let y=.42;y<3.0;y+=.42)b.box(1.542,y,0,.012,.012,4.65,'#a4aca3',24);
  b.mesh('gate763-corrugated-canopy',b.geo('gate763-corrugated-canopy',canopy),0,0,0,1,1,1,'#7f8982',29);
  for(const x of[-1.54,1.54])b.box(x,3.00,0,.085,.26,4.4,metal,29);for(const z of[-2.12,0,2.12])b.box(0,3.02+.025*z,z,3.10,.065,.07,metal,29);
  for(const x of[-.65,.65]){b.box(x,.50,0,.25,1.0,.74,metal,29);for(const z of[-.37,.37])b.cyl(x,0,z,.125,1.0,metal,20,1,29);b.box(x,1.025,0,.28,.05,.78,'#bec8c1',29);b.box(x,1.15,-.23,.16,.21,.08,'#273d38',29);b.box(x,1.15,-.276,.105,.13,.009,'#60867c',5);b.box(x,.025,0,.34,.05,.86,'#858f87',29);}
 }
 Y.Gates33.render=function(b,f){if(f.properties.pickId!==763||f.properties.id!=='node/2485149510')return previous.call(this,b,f);
  const p=f.geometry.coordinates,old=[b.origin,b.rotation,b.id,b.anim],r=frame(f);b.origin=[p[0],.12,p[1]];b.rotation=r;b.id=763;b.anim=0;
  try{model(b);}finally{[b.origin,b.rotation,b.id,b.anim]=old;}
  return{profile:'southwest-canopy-photo2018',rotation:r,evidenceEpoch:2018,entranceState:'open display, not current access status',limits:'footway-aligned map anchor; size, booth side and hidden elevations fitted'};
 };
 const target=Y.CAMPUS.features.find(f=>f.properties.pickId===763&&f.properties.id==='node/2485149510');
 if(target){const p=target.properties;p.rotation=frame(target);p.height=3.35;p.architecture={summary:'依据2018年西南门照片表达窄通道、门岗与灰色雨棚；非现状通行认证。'};p.scopeNote='地图点位与步道不变；尺度、门岗侧别及背面为历史照片拟合，未实测。';}
 Y.Gate763Details={frame,canopy};
}
{
 const previous=Y.Gates33.render;
 function panel(roof){const out=new G.Geometry(),v=roof.v,base=Math.min(...v.filter((_,i)=>i%8===1)),front=Math.max(...v.filter((_,i)=>i%8===2)),seen=new Set();
  for(let i=0;i<v.length;i+=24)for(let j=0;j<3;j++){
   let a=v.slice(i+j*8,i+j*8+3),b=v.slice(i+(j+1)%3*8,i+(j+1)%3*8+3);
   if(Math.abs(a[2]-front)>1e-7||Math.abs(b[2]-front)>1e-7||Math.abs(a[0]-b[0])<1e-8)continue;
   const key=[a,b].map(p=>p.map(x=>x.toFixed(7)).join(',')).sort().join('|');if(seen.has(key))continue;seen.add(key);if(a[0]>b[0])[a,b]=[b,a];
   const pts=[[a[0],base,front],[b[0],base,front],b,a];
   for(const ids of[[0,1,2],[0,2,3]]){const ps=ids.map(k=>pts[k]);if(Math.hypot(...M.cross(M.sub(ps[1],ps[0]),M.sub(ps[2],ps[0])))<1e-9)continue;const uv=ps.map(p=>[p[0],p[1]-base]);out.tri(...ps,uv);out.tri(...ps.slice().reverse(),uv.slice().reverse());}
  }return out;
 }
 Y.Gates33.render=function(b,f){if(f.properties.pickId!==766||f.properties.id!=='node/6018578781')return previous.call(this,b,f);
  const original=b.e.add,roofs=[];b.e.add=function(k,g,m,c,p,uv){if(k==='southeast33-blue-canopy')roofs.push({g,m:Array.from(m),c,p:Array.from(p),uv});return original.call(this,k,g,m,c,p,uv);};let result;
  try{result=previous.call(this,b,f);}finally{b.e.add=original;}
  for(const r of roofs)original.call(b.e,'gate766-east-arched-end',panel(r.g),r.m,r.c,r.p,r.uv);
  return result;
 };Y.Gate766={panel};
}
{
 const previous=Y.Gates33.render,iron='#36433d',trim='#65776a';
 function merged(draw){const g=new G.Geometry();draw(new Y.Builder({add(k,a,m){const scale=[0,4,8].map(k=>m[k]**2+m[k+1]**2+m[k+2]**2);for(let i=0;i<a.v.length;i+=8){const n=a.v.slice(i+3,i+6),normal=[0,1,2].map(j=>m[j]*n[0]/scale[0]+m[j+4]*n[1]/scale[1]+m[j+8]*n[2]/scale[2]);g.vertex(M.apply(m,[...a.v.slice(i,i+3),1]).slice(0,3),M.norm(normal),a.v.slice(i+6,i+8));}}}));return g;}
 function spike(){const g=new G.Geometry(),p=[[-1,0,0],[0,0,1],[1,0,0],[0,0,-1]];for(let i=0;i<4;i++)g.tri(p[i],p[(i+1)%4],[0,1,0]);g.quad(...p.slice().reverse());return g;}
 function leaf(){return merged(q=>{const w=3.4,top=x=>2.78+.38*Math.cos(x/w*PI/2);for(const x of[0,w])q.box(x,(top(x)+.12)/2,0,.075,top(x)-.12,.085,iron,29);for(const y of[.16,.41,.67,1.19])q.box(w/2,y,0,w,.045,.07,iron,29);for(let i=1;i<18;i++){const x=i*w/18,h=top(x);q.box(x,(h+.18)/2,0,.028,h-.18,.035,iron,29);q.mesh('gate767-pointed-finial',q.geo('gate767-pointed-finial',spike),x,h,0,.047,.13,.047,iron,29);q.box(x-w/36,.63,0,.021,.92,.03,iron,29);}for(let i=0;i<32;i++){const a=i*w/32,b=(i+1)*w/32;q.beam([a,top(a),0],[b,top(b),0],.026,iron,29);}});}
 function hipRoof(){const g=new G.Geometry(),a=[-1.35,0,-1.22],b=[1.35,0,-1.22],c=[1.35,0,1.22],d=[-1.35,0,1.22],u=[-.4,.38,0],v=[.4,.38,0];g.quad(a,u,v,b);g.tri(b,v,c);g.quad(c,v,u,d);g.tri(d,u,a);g.quad(d,a,b,c);return g;}
 function southBooth(b){const x=-4.68,z=-.15,w=2.28,d=2.12,h=2.76;b.box(x,.10,z,w+.14,.20,d+.14,'#69756c',10);b.box(x,.44,z,w,.68,d,'#45554c',29);for(const dx of[-w/2,w/2])for(const dz of[-d/2,d/2])b.box(x+dx,h/2,z+dz,.105,h,.105,trim,29);for(const dz of[-d/2,d/2]){b.box(x,1.67,z+dz,w-.13,1.65,.026,'#35494b',28);for(const dx of[-.42,.42])b.box(x+dx,1.7,z+dz+.018,.045,1.94,.045,trim,29);for(const y of[.79,2.56,2.75])b.box(x,y,z+dz,w,.065,.09,trim,29);}for(const dx of[-w/2,w/2])b.box(x+dx,1.67,z,.026,1.65,d-.13,'#35494b',28);b.mesh('gate767-south-hip-roof',b.geo('gate767-south-hip-roof',hipRoof),x,h,z,1,1,1,'#267586',29);}
 function rearShelter(b){const x=1.85,z=-3.05,w=2.8,d=2.65,h=2.85;for(const dx of[-w/2,w/2])for(const dz of[-d/2,d/2])b.box(x+dx,h/2,z+dz,.10,h,.10,trim,29);b.box(x,h,z,w+.3,.12,d+.3,'#315f80',29);for(const dz of[-d/2,d/2])b.box(x,h-.13,z+dz,w+.3,.22,.09,'#244967',29);}
 function gate(b){const g=b.geo('gate767-arched-iron-leaf',leaf);for(const r of[0,PI])b.mesh('gate767-arched-iron-leaf',g,r===0?.045:-.045,0,0,1,1,1,iron,29,0,r);for(const x of[-3.58,3.58]){b.box(x,.12,0,.50,.24,.58,'#7e8172',10);b.box(x,1.70,0,.30,3.16,.36,'#536052',29);b.box(x,3.29,0,.40,.10,.46,'#7e8776',29);for(const y of[.42,1.55,2.65])b.cyl(x+(x<0?.16:-.16),y,0,.042,.14,iron,12,1,29);}southBooth(b);rearShelter(b);for(const x of[-5.8,-4.2,-3.55,-.6,.1,1.9,3.8,5.5]){b.box(x,.035,2.25,.34,.07,.34,'#3a3c37',29);b.cyl(x,.07,2.25,.14,.49,'#a84c39',12,.19,29);b.cyl(x,.25,2.25,.0983,.095,'#d7d5c2',12,.776,29);}}
 Y.Gates33.render=function(b,f){if(f.properties.pickId!==767||f.properties.id!=='node/10729924621')return previous.call(this,b,f);const saved=[b.origin,b.rotation,b.id,b.anim],q=f.geometry.coordinates;b.origin=[q[0],.12,q[1]];b.rotation=PI/2;b.id=767;b.anim=0;try{gate(b);}finally{[b.origin,b.rotation,b.id,b.anim]=saved;}return{profile:'qiu-south-arched-iron-photo2023',evidenceEpoch:2023,rotation:PI/2};};
 Y.Gate767Details={leaf,hipRoof};
 const f=Y.CAMPUS.features.find(f=>f.properties.pickId===767&&f.properties.id==='node/10729924621');
 if(f){const p=f.properties;p.height=3.47;p.heightSource='2023 年定向街景照片拟合，非实测';p.displayRadius=12;p.architecture={...p.architecture,summary:'深色浅弧顶竖杆双门，南侧蓝绿四坡顶值守亭与北侧后置蓝棚。'};p.scopeNote='按 2023 年向西定向历史街景拟合；保留公开地图点位，跨度、高度、进深及遮挡面未测绘，锥桶和闭门为参考图状态，最新通行状态未核。';const [x,z]=f.geometry.coordinates;p.frontObservation46={target:[x-.7,1.73,z+.1],bounds:[x-4.53,.12,z-5.8,x+2.43,3.47,z+6.03],yaw:PI/2,elevation:.16};}
}
{
 const previous=Y.Gates33.render,silver='#aab9b8',blue='#43869d';
 function canopy(){const g=new G.Geometry(),N=32,h=x=>Math.sqrt(Math.max(0,1-4*x*x));for(let i=0;i<N;i++){const a=-.5+i/N,b=a+1/N,ya=h(a),yb=h(b);g.quad([a,ya,-.5],[a,ya,.5],[b,yb,.5],[b,yb,-.5]);g.quad([b,yb-.045,-.5],[b,yb-.045,.5],[a,ya-.045,.5],[a,ya-.045,-.5]);for(const z of[-.5,.5]){const p=[[a,0,z],[b,0,z],[b,yb,z],[a,ya,z]];if(z<0)p.reverse();g.quad(...p);}}return g;}
 function post(b,x,z,h,w,drop){b.box(x,(h-drop)/2,z,w,h+drop,w,silver,29);}
 function shelter(b,x,z,w,d,h,rise){b.mesh('gate765-blue-barrel-shell',b.geo('gate765-blue-barrel-shell',canopy),x,h,z,w,rise,d,blue,29);for(const dz of[-d/2,d/2]){for(const dx of[-w/2,0,w/2])post(b,x+dx,z+dz,h,.075,dz<0?.10:.11);b.box(x,h,z+dz,w,.075,.075,silver,29);for(let i=0;i<24;i++){const a=-w/2+i*w/24,c=a+w/24,top=q=>h+rise*Math.sqrt(Math.max(0,1-(2*q/w)**2));b.beam([x+a,top(a),z+dz],[x+c,top(c),z+dz],.025,silver,29);}for(const dx of[-w/3,-w/6,w/6,w/3]){const a=rise*Math.sqrt(1-(2*dx/w)**2);b.box(x+dx,h+a/2,z+dz,.028,a,.035,silver,29);}}for(const dx of[-w/2,w/2])b.box(x+dx,h,z,.07,.075,d,silver,29);}
 function booth(b,x,z,w,d,h,color){const north=x>5,drop=north?.11:.10;b.box(x,(.86-drop)/2,z,w,.86+drop,d,color,29);for(const dx of[-w/2,w/2])for(const dz of[-d/2,d/2])post(b,x+dx,z+dz,h,.065,north?(dz<0?.10:.11):(dx<0?0:.10));for(const dz of[-d/2,d/2]){b.box(x,1.59,z+dz,w-.08,1.42,.026,'#536e70',28);b.box(x,1.59,z+dz,.045,1.42,.045,silver,29);}for(const dx of[-w/2,w/2])b.box(x+dx,1.59,z,.026,1.42,d-.08,'#536e70',28);for(const y of[.9,2.32])b.box(x,y,z,w+.09,.065,d+.09,silver,29);b.box(x,h,z,w+.22,.10,d+.22,'#b0b8ad',29);}
 function securityHall(b){const cx=13.4,cz=-.64,w=5.0,d=12.0;b.box(cx,-.01,cz,w+.32,.34,d+.32,'#b0afa3',24);b.box(cx,.56,cz,w,.80,d,'#6d7b80',24);b.box(cx,2.14,cz,w,2.36,d,'#9aa6ab',24);for(const sx of[-1,1]){b.box(cx+sx*(w/2+.015),1.78,cz,.04,2.10,d-1.8,'#526c73',28);for(const dz of[-4.2,-2.1,0,2.1,4.2])b.box(cx+sx*(w/2+.028),1.78,cz+dz,.045,2.14,.055,silver,29);b.box(cx+sx*(w/2+.028),2.84,cz,.045,.065,d-1.7,silver,29);b.box(cx+sx*(w/2+.028),.74,cz,.045,.065,d-1.7,silver,29);}for(const sz of[-1,1]){b.box(cx,1.78,cz+sz*(d/2+.015),w-1.4,2.10,.04,'#526c73',28);for(const dx of[-1.2,0,1.2])b.box(cx+dx,1.78,cz+sz*(d/2+.028),.055,2.14,.045,silver,29);b.box(cx,2.84,cz+sz*(d/2+.028),w-1.3,.065,.045,silver,29);}b.box(cx,3.44,cz,w+.72,.26,d+.72,'#8d9ca4',29);b.box(cx,3.62,cz,w+.54,.12,d+.54,'#7b8b94',24);}
 function eastParkingApron(e){const g=new G.Geometry(),fenceX=z=>439.65+(z+90)*(445.95-439.65)/103.84-.35,roadEast=z=>423.4+(z+95)*(428.8-423.4)/122.25,roadWest=z=>419.3+(z+95)*(424.7-419.3)/122.25;
  function strip(z0,z1,x0Fn,x1Fn){const nz=Math.max(1,Math.ceil((z1-z0)/5));for(let j=0;j<nz;j++){const za=z0+(z1-z0)*j/nz,zb=z0+(z1-z0)*(j+1)/nz,la=x0Fn(za),ra=x1Fn(za),lb=x0Fn(zb),rb=x1Fn(zb),nx=Math.max(1,Math.ceil(Math.max(ra-la,rb-lb)/5));for(let i=0;i<nx;i++){const u0=i/nx,u1=(i+1)/nx,a=[la+(ra-la)*u0,.055,za],b=[la+(ra-la)*u1,.055,za],c=[lb+(rb-lb)*u1,.055,zb],d=[lb+(rb-lb)*u0,.055,zb];g.tri(a,d,c,[[a[0],a[2]],[d[0],d[2]],[c[0],c[2]]]);g.tri(a,c,b,[[a[0],a[2]],[c[0],c[2]],[b[0],b[2]]]);}}}
  strip(-90,13.5,roadEast,fenceX);strip(13.5,24.5,roadEast,z=>Math.min(442.4,445.6-(z-13.5)*.28));strip(-90,-76.5,()=>415.0,roadWest);strip(-3.2,17.2,()=>415.0,roadWest);e.add('site-walk-gate765-east-parking',g,M.identity(),'#7b7f78',[15,0,0,0]);
 }
 function gate(b){shelter(b,-6.15,-.4,6.0,4.3,3.0,.64);shelter(b,6.15,-.3,4.65,4.1,2.78,.64);booth(b,9.35,-1.15,1.75,2.45,2.49,'#557e86');shelter(b,9.35,-1.15,2.02,2.7,2.54,.42);booth(b,2.58,-1.2,1.38,1.48,2.50,'#b0ada0');securityHall(b);eastParkingApron(b.e);b.box(1.55,.47,.1,.28,1.14,.32,'#b2b5a9',29);b.beam([1.55,.94,.1],[1.43,3.52,.1],.04,'#d6d5bf',29);}
 Y.Gates33.render=function(b,f){if(f.properties.pickId!==765||f.properties.id!=='node/3087450720')return previous.call(this,b,f);const old=[b.origin,b.rotation,b.id,b.anim],q=f.geometry.coordinates;b.origin=[q[0],.12,q[1]];b.rotation=PI/2;b.id=765;b.anim=0;try{gate(b);}finally{[b.origin,b.rotation,b.id,b.anim]=old;}return{profile:'east-side-unequal-blue-canopies-photo2023',evidenceEpoch:2023,rotation:PI/2};};
 Y.Gate765Details={canopy};
 const f=Y.CAMPUS.features.find(f=>f.properties.pickId===765&&f.properties.id==='node/3087450720');
 if(f){const p=f.properties;p.height=3.76;p.heightSource='2023 年向西定向历史街景拟合，非实测';p.displayRadius=15;p.architecture={...p.architecture,summary:'车行口两侧不等宽蓝色浅弧棚、银色细框及北侧蓝灰岗亭。'};p.scopeNote='公开地图点位保留；按 2023 年历史街景拟合外侧可辨轮廓，宽高进深和遮挡面未测绘，棚下隐藏闸机与二道伸缩门未复原，最新通行状态未核。';const [x,z]=f.geometry.coordinates;p.frontObservation46={target:[x-.4,1.8,z-.8],bounds:[x-3.7,.12,z-10.5,x+1.9,3.76,z+9.3],yaw:PI/2,elevation:.16};}
}

// --- 5. Bridge1110 & Outdoor768 ---
if(Y.Landscape42){
 const L=Y.Landscape42,base=L.bridge;
 L.bridge=function(b,f){
  if(f.properties.pickId!==1110||f.properties.id!=='heritage/lake-flat-bridge')return base.call(this,b,f);
  const emit=b.e.add,steps=[];b.e.add=function(key,geo,m,color,p,uv){if(key.startsWith('landscape42-stone-slab-')&&color==='#b5bcb0'&&p[0]===10)steps.push(new Float32Array(m));return emit.call(this,key,geo,m,color,p,uv);};
  let result;try{result=base.call(this,b,f);}finally{b.e.add=emit;}
  if(!result)return result;
  for(const step of steps){const bottom=step[13]-Math.abs(step[5])*.5,ground=L.elevation(step[12],step[14]);if(bottom<=ground+.04)continue;const m=new Float32Array(step);m[5]=bottom-ground;m[13]=(bottom+ground)*.5;b.e.add('bridge1110-bank-step-support',G.box(),m,'#b5bcb0',[10,1110,0,0]);}
  return result;
 };
}
if(Y.Refinements41){
 const previous=Y.Refinements41.sport;
 Y.Refinements41.sport=function(b,f){if(f.properties.pickId!==768||f.properties.id!=='manual/outdoor-zone')return previous.call(this,b,f);const beam=b.beam;
  b.beam=function(a,c,r,color,mat,part){if(color==='#9d8b6c'&&r===.14&&a[0]===-4&&c[0]===4&&a[1]===c[1]&&a[2]===0&&c[2]===0){const d=M.mul(M.norm(M.sub(c,a)),.35);return beam.call(this,M.sub(a,d),M.add(c,d),r,color,mat,part);}return beam.call(this,a,c,r,color,mat,part);};
  try{return previous.call(this,b,f);}finally{b.beam=beam;}
 };
}

// --- 6. Shared Changchun Entrance / Corridor / Room Helpers + Registry Installer ---
const ccLocal=(p,e)=>[(p[0]-e.center[0])*e.u[0]+(p[2]-e.center[1])*e.u[1],p[1],(p[0]-e.center[0])*e.n[0]+(p[2]-e.center[1])*e.n[1]];
function ccClip(poly,fn){const out=[];for(let i=0;i<poly.length;i++){const p=poly[i],q=poly[(i+1)%poly.length],s=fn(p),t=fn(q);if(s>=0)out.push(p);if((s>=0)!==(t>=0)){const k=s/(s-t);out.push(p.map((v,j)=>v+(q[j]-v)*k));}}return out;}
function ccHull(ps){const u=[...new Map(ps.map(p=>[p.join(','),p])).values()].sort((a,b)=>a[0]-b[0]||a[1]-b[1]),cross=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]),half=xs=>{const h=[];for(const p of xs){while(h.length>1&&cross(h.at(-2),h.at(-1),p)<=0)h.pop();h.push(p);}return h;};return half(u).slice(0,-1).concat(half([...u].reverse()).slice(0,-1));}

function installCorridorExit(spec){
 const previous=A.render,ID=spec.id;
 function frame(f){
  const ring=f.geometry.coordinates[0],edges=ring.slice(1).map((b,i)=>{const a=ring[i],len=Math.hypot(b[0]-a[0],b[1]-a[1]);return{a,b,len,cx:(a[0]+b[0])/2};});
  const e=edges.sort((a,b)=>spec.east?(b.cx-a.cx):(a.cx-b.cx))[0],ux=(e.b[0]-e.a[0])/e.len,uz=(e.b[1]-e.a[1])/e.len,centre=[(e.a[0]+e.b[0])/2,(e.a[1]+e.b[1])/2],nx=-uz,nz=ux,r=Math.atan2(nx,nz);
  return{centre,r,len:e.len,local:p=>[(p[0]-centre[0])*ux+(p[2]-centre[1])*uz,p[1],(p[0]-centre[0])*nx+(p[2]-centre[1])*nz]};
 }
 function layout(fr){const[rw,rp,rr,rf]=spec.ratios,w=fr.len*rw,platformWidth=fr.len*rp,reach=fr.len*rr,flight=fr.len*rf;return{w,platformWidth,reach,flight,deck:.24,head:2.50,depth:.36,cuts:[{min:[-w/2,.24,-.40],max:[w/2,2.50,.75]}]};}
 function displacedWindow(r,fr,q){const b=recordBounds(r,fr);return(spec.east?(b[0][0]<q.w/2&&b[0][1]>-q.w/2):(b[0][0]>-q.w/2-.5&&b[0][1]<q.w/2+.5))&&b[1][0]>.7&&b[1][1]<2.70&&b[2][0]>-.6&&b[2][1]<.75;}
 function corridor(f,fr,q){const local={type:'Polygon',coordinates:f.geometry.coordinates.map(r=>r.map(p=>{const v=fr.local([p[0],0,p[1]]);return[v[0],v[2]];}))};return A.clipGeometry(local,[-q.w/2,-1000,q.w/2,-q.depth]);}
 function reverse(g){const out=new G.Geometry();for(let i=0;i<g.v.length;i+=24)for(const j of[0,16,8]){const k=i+j;out.vertex(g.v.slice(k,k+3),g.v.slice(k+3,k+6).map(v=>-v),g.v.slice(k+6,k+8));}return out;}
 function corridorShell(b,g,q){const F=Y.Footprints,slab=F.surface(g,q.deck),edge=F.walls(g,0,q.deck);slab.v.push(...edge.v);b.mesh('corridor-floor',slab,0,0,0,1,1,1,'#c3c1b5',10);b.mesh('corridor-ceiling',reverse(F.surface(g,q.head)),0,0,0,1,1,1,'#d9d8d0',24);const walls=new G.Geometry();for(const pg of F.polygons(g))for(const ring of pg){const sign=F.area(ring)>0?1:-1;for(let i=1;i<ring.length;i++){const a=ring[i-1],c=ring[i];if(Math.abs(a[1]+q.depth)<1e-5&&Math.abs(c[1]+q.depth)<1e-5)continue;const ps=[[a[0],q.deck,a[1]],[c[0],q.deck,c[1]],[c[0],q.head,c[1]],[a[0],q.head,a[1]]];if(sign<0)ps.reverse();walls.quad(...ps);}}b.mesh('corridor-walls',walls,0,0,0,1,1,1,'#d9d8d0',24);}
 function entry(b,fr,q,cg){const old=b.e.add,id=b.id;b.id=spec.pickId;b.e.add=function(k,...args){return old.call(this,spec.prefix+k,...args);};
  try{b.local(fr.centre[0],0,fr.centre[1],fr.r,()=>{const wall='#dad9ca',stone='#afb5a9',landing=q.reach-q.flight;for(const side of[-1,1])b.box(side*(q.w/2+.06),(q.deck+q.head)/2,-q.depth/2,.12,q.head-q.deck,q.depth,wall,24);b.box(0,q.head+.055,-q.depth/2,q.w+.24,.11,q.depth,wall,24);b.box(0,q.deck/2,(landing-q.depth)/2,q.platformWidth,q.deck,landing+q.depth,stone,10);b.box(0,q.deck/4,landing+q.flight/2,q.platformWidth,q.deck/2,q.flight+.002,stone,10);corridorShell(b,cg,q);});}finally{b.e.add=old;b.id=id;}
 }
 A.render=function(b,f,add){if(f.properties.pickId!==spec.pickId||f.properties.id!==ID)return previous.call(this,b,f,add);
  const old=b.e.add,rows=[];b.e.add=function(k,g,m,c,p,uv){rows.push({k,g,m,c,p,uv});};let result;
  try{result=previous.call(this,b,f,add);}finally{b.e.add=old;}
  const fr=frame(f),q=layout(fr);let changed=0,removedWindows=0;
  for(let i=0;i<rows.length;i++){const r=rows[i];if(displacedWindow(r,fr,q)){removedWindows++;continue;}const g=cutRecordWorld(r,fr,q.cuts);if(g){changed++;if(g.v.length)old.call(b.e,spec.prefix+'cut-'+i,g,M.identity(),r.c,r.p,r.uv);}else old.call(b.e,r.k,r.g,r.m,r.c,r.p,r.uv);}
  entry(b,fr,q,corridor(f,fr,q));return{...result,...spec.meta(changed,removedWindows)};
 };
 Y[spec.exportName]={frame,layout,displacedWindow,corridor};
}

function cutBuilding872Openings(b,f,add,entries,portals,tagPrefix,zTol,onCapture){
 const previous=A.render,emit=b.e.add,window=b.window;let serial=0,cutRecords=0,removedWindows=0;
 b.window=function(x,y,z,w,h,r,...args){if(entries.some(e=>{const p=ccLocal([x,y,z],e);return Math.abs(p[2])<zTol&&Math.abs(p[0])<e.width/2+w/2&&y-h/2<e.top&&y+h/2>e.bottom;})){removedWindows++;return;}return window.call(this,x,y,z,w,h,r,...args);};
 b.e.add=function(key,g,m,c,p,uv){if(p[1]!==872)return emit.call(this,key,g,m,c,p,uv);onCapture?.(key,g,m);let current=g,changedAny=false;
  for(const e of portals? [...entries,...portals]:entries){if(e.interior&&!key.startsWith('entry83-872-60jia-interior-'))continue;const world=v=>ccLocal(M.apply(m,[...v.slice(0,3),1]),e),out=new G.Geometry();let changed=false;
   for(let i=0;i<current.v.length;i+=24){const tri=[0,8,16].map(k=>current.v.slice(i+k,i+k+8)),ps=tri.map(world),bounds=[[-e.width/2,e.width/2],[e.bottom,e.top],[e.interior?-.15:-.65,e.interior?.15:.65]];
    if(bounds.some(([lo,hi],axis)=>Math.min(...ps.map(p=>p[axis]))>=hi||Math.max(...ps.map(p=>p[axis]))<=lo)){out.v.push(...tri.flat());continue;}
    let remain=tri;const parts=[];for(let axis=0;axis<3;axis++)for(const side of[0,1]){const fn=v=>side?world(v)[axis]-bounds[axis][1]:bounds[axis][0]-world(v)[axis];parts.push(ccClip(remain,fn));remain=ccClip(remain,v=>-fn(v));}
    if(remain.length>=3)changed=true;
    for(const poly of parts)for(let j=1;j<poly.length-1;j++){const vs=[poly[0],poly[j],poly[j+1]],pa=vs.map(v=>v.slice(0,3));if(Math.hypot(...M.cross(M.sub(pa[1],pa[0]),M.sub(pa[2],pa[0])))>1e-9)out.v.push(...vs.flat());}
   }if(changed){current=out;changedAny=true;}
  }
  if(!changedAny)return emit.call(this,key,g,m,c,p,uv);cutRecords++;if(current.v.length)return emit.call(this,tagPrefix+serial+++'-'+key,current,m,c,p,uv);
 };
 let result;try{result=previous.call(A,b,f,add);}finally{b.e.add=emit;b.window=window;}
 return{result,cutRecords,removedWindows};
}

function installChangchun(name){
 if(name==='changchun853-west128')return installCorridorExit({id:'way/849765886',pickId:853,prefix:'changchun853-west128-',east:false,ratios:[.132,.22,.185,.085],exportName:'Changchun853West128',meta:(c,r)=>({westExitCorridorShellFitted:true,westExitStructureFitted:true,westExitDoorStyleUnverified:true,westExitCutRecords:c,westExitDisplacedWindowRecords:r})});
 if(name==='changchun868-east129')return installCorridorExit({id:'way/849765885',pickId:868,prefix:'changchun868-east129-',east:true,ratios:[72/630,136/630,118/630,60/630],exportName:'Changchun868East129',meta:(c,r)=>({eastExitCorridorShellFitted:true,eastTerminalSetbackUnverified:true,eastExitStructureFitted:true,eastExitDoorStyleUnverified:true,eastExitCutRecords:c,eastExitDisplacedWindowRecords:r})});
 if(name==='changchun871-details'){
  const previous=A.render,ID='way/849765893',LO=.60,HI=3.10;
  const mk=(key,a,z,fraction,width,platformWidth,platformOffset=0)=>{const length=Math.hypot(z[0]-a[0],z[1]-a[1]),u=[(z[0]-a[0])/length,(z[1]-a[1])/length],n=[u[1],-u[0]],center=[a[0]+(z[0]-a[0])*fraction,a[1]+(z[1]-a[1])*fraction];return{key,a,z,u,n,center,fraction,width,platformWidth,platformOffset,bottom:LO,top:HI};};
  const corridorFraction=(743-602)/(881-602),entries=[mk('north',[-672.726,47.811],[-611.141,41.072],(816-173)/(1584-173),3.45,5.30),mk('west',[-670.95,63.923],[-672.726,47.811],1-corridorFraction,2.60,6.30,1.16),mk('east',[-611.141,41.072],[-609.365,57.194],corridorFraction,2.60,6.30,-1.16)];
  A.render=function(b,f,add){if(f.properties.id!==ID)return previous.call(this,b,f,add);const emit=b.e.add,window=b.window;let serial=0,cutRecords=0,removedWindows=0;
   b.window=function(x,y,z,w,h,r,...args){if(entries.some(e=>{const p=ccLocal([x,y,z],e);return Math.abs(p[2])<.3&&Math.abs(p[0])<e.width/2+w/2&&y-h/2<HI&&y+h/2>LO;})){removedWindows++;return;}return window.call(this,x,y,z,w,h,r,...args);};
   b.e.add=function(key,g,m,c,p,uv){if(p[1]!==871)return emit.call(this,key,g,m,c,p,uv);let current=g,changedAny=false;for(const e of entries){const W=e.width,world=v=>ccLocal(M.apply(m,[v[0],v[1],v[2],1]),e),out=new G.Geometry();let changed=false;
    for(let i=0;i<current.v.length;i+=24){const tri=[0,8,16].map(k=>current.v.slice(i+k,i+k+8)),ps=tri.map(world);if(ps.some(v=>Math.abs(v[2])>.55)||Math.min(...ps.map(v=>v[0]))>=W/2||Math.max(...ps.map(v=>v[0]))<=-W/2||Math.min(...ps.map(v=>v[1]))>=HI||Math.max(...ps.map(v=>v[1]))<=LO){out.v.push(...tri.flat());continue;}
     const x=v=>world(v)[0],y=v=>world(v)[1];let remain=tri,parts=[];for(const fn of[v=>-W/2-x(v),v=>x(v)-W/2,v=>LO-y(v),v=>y(v)-HI]){parts.push(ccClip(remain,fn));remain=ccClip(remain,v=>-fn(v));if(!remain.length)break;}if(remain.length>=3)changed=true;
     for(const poly of parts)for(let j=1;j<poly.length-1;j++){const vs=[poly[0],poly[j],poly[j+1]],pa=vs.map(v=>v.slice(0,3));if(Math.hypot(...M.cross(M.sub(pa[1],pa[0]),M.sub(pa[2],pa[0])))>1e-10)out.v.push(...vs.flat());}
    }if(changed){current=out;changedAny=true;}}
    if(!changedAny)return emit.call(this,key,g,m,c,p,uv);cutRecords++;if(current.v.length)return emit.call(this,'changchun871-cut-'+serial+++'-'+key,current,m,c,p,uv);
   };
   let result;try{result=previous.call(this,b,f,add);}finally{b.e.add=emit;b.window=window;}
   const old=b.id;b.id=871;try{for(const e of entries){const {center,n,width:W,platformWidth:PW,platformOffset:PX}=e;b.local(center[0],0,center[1],Math.atan2(n[0],n[1]),()=>{
    const box=(k,x,y,z,w,h,d)=>b.mesh('changchun871-'+e.key+'-'+k,b.geo('changchun871-unit-box',G.box),x,y,z,w,h,d,'#b8b9af',10);
    box('landing',-PX,.30,.40,PW,.60,.80);for(let j=0;j<5;j++){const h=(5-j)*.12;box('step-'+j,-PX,h/2,.80+(j+.5)*.35,PW,h,.35);}box('threshold',0,.30,-.10,W,.60,.20);
    if(e.key==='north')box('vestibule-floor',0,.30,-4.10,5.30,.60,8.20);
    box('reveal-left',-W/2-.06,(LO+HI)/2,-.10,.12,HI-LO,.20);box('reveal-right',W/2+.06,(LO+HI)/2,-.10,.12,HI-LO,.20);box('reveal-head',0,HI+.06,-.10,W+.24,.12,.20);
   });}
   const west=entries[1].center,east=entries[2].center,dx=east[0]-west[0],dz=east[1]-west[1],len=Math.hypot(dx,dz);b.local((west[0]+east[0])/2,0,(west[1]+east[1])/2,Math.atan2(dz,-dx),()=>b.mesh('changchun871-corridor-floor',b.geo('changchun871-unit-box',G.box),0,.30,0,len,.60,2.60,'#b8b9af',10));
   const north=entries[0],origin=north.a,northLen=Math.hypot(north.z[0]-origin[0],north.z[1]-origin[1]),hx=northLen*north.fraction,cv=entries.slice(1).reduce((sum,e)=>sum-((e.center[0]-origin[0])*north.n[0]+(e.center[1]-origin[1])*north.n[1]),0)/2;
   b.local(origin[0],0,origin[1],Math.atan2(north.n[0],north.n[1]),()=>{
    const box=(k,x,y,v,w,h,d)=>b.mesh('changchun871-interior-'+k,b.geo('changchun871-unit-box',G.box),-x,y,-v,w,h,d,'#d4d2c8',24),wall=(k,x,v,w,d)=>box(k,x,(LO+HI)/2,v,w,HI-LO,d),ceil=(k,x,v,w,d)=>box(k,x,HI+.07,v,w,.14,d);
    const hn=cv-1.30,hs=cv+1.30,left=hx-2.65,right=hx+2.65;
    wall('hall-west',left-.10,hn/2,.20,hn+.20);wall('hall-east',right+.10,hn/2,.20,hn+.20);wall('corridor-north-west',left/2,hn-.10,left,.20);wall('corridor-north-east',(right+northLen)/2,hn-.10,northLen-right,.20);
    const sx=hx+1.30,sw=2.60,sl=sx-sw/2,sr=sx+sw/2,back=15.95;
    wall('corridor-south-west',sl/2,hs+.10,sl,.20);wall('corridor-south-east',(sr+northLen)/2,hs+.10,northLen-sr,.20);wall('stair-west',sl-.10,(hs+back)/2,.20,back-hs);wall('stair-east',sr+.10,(hs+back)/2,.20,back-hs);wall('stair-back',sx,back,sw+.40,.20);
    ceil('hall-ceiling',hx,hn/2,5.70,hn+.40);ceil('corridor-ceiling',northLen/2,cv,northLen+.40,3.00);ceil('stair-ceiling',sx,(hs+back)/2,sw+.40,back-hs+.40);box('stair-floor',sx,LO/2,(hs+back)/2,sw+.40,LO,back-hs+.40);
   });}finally{b.id=old;}
   return{...result,detail:'changchun871-plan-three-entrances',entrancePlanVerified:true,entranceElevationMeasured:false,doorLeafStyleVerified:false,roofVerified:false,interiorBoundariesPlanVerified:true,removedWindows,cutRecords};
  };Y.Changchun871={...entries[0],entries,corridorFraction};return;
 }
 if(name==='changchun853-west128'||name==='changchun868-east129'||name==='changchun871-details')return installChangchun(name);
 // All 872 waves handled in register872Waves below.
}
// Clean, exact 872 wave dispatcher (split out cleanly outside installChangchun block):
function register872Waves(){
 const ID='way/849765894';
 const map=(part,x,z)=>Y.Changchun872Entry83.mapped(part,x,z);
 function entryFrom(source,ends,nSign=1,interior=false){const a=ends[0],z=ends[1],width=ends===source.worldEndsXZ?source.fittedOpeningWidthMetres||Math.hypot(z[0]-a[0],z[1]-a[1]):Math.hypot(z[0]-a[0],z[1]-a[1]),u=[(z[0]-a[0])/width,(z[1]-a[1])/width];return{...source,key:source.name,center:ends===source.worldEndsXZ&&source.worldCentreXZ?source.worldCentreXZ:[(a[0]+z[0])/2,(a[1]+z[1])/2],width,u,n:[nSign*u[1],-nSign*u[0]],bottom:.55,top:interior?2.72:2.8,leaves:interior?0:1,interior};}
 function emitLeafEntries(box,entries,prefixKey){for(const e of entries)box.b.local(e.center[0],0,e.center[1],Math.atan2(e.n[0],e.n[1]),()=>{const W=e.width,H=e.top-e.bottom,cy=(e.top+e.bottom)/2;box.emit(prefixKey(e,'jamb-left'),-W/2-.045,cy,-.16,.09,H,.32);box.emit(prefixKey(e,'jamb-right'),W/2+.045,cy,-.16,.09,H,.32);box.emit(prefixKey(e,'lintel'),0,e.top+.045,-.16,W+.18,.09,.32);box.emit(prefixKey(e,'single-leaf'),0,cy,-.18,W-.07,H-.07,.035,'#a4aaa7',24);for(const sign of[-1,1])box.emit(prefixKey(e,'frame-'+sign),sign*(W/2-.025),cy,-.15,.045,H,.07,'#929993',9);for(const y of[e.bottom+.035,e.top-.035])box.emit(prefixKey(e,'rail-'+y),0,y,-.15,W,.07,.07,'#929993',9);});}
 function mkSlab(b,boxPrefix,unitKey,rect,y,h){const[x0,z0,x1,z1]=rect,xc=(x0+x1)/2,zc=(z0+z1)/2,a=map('60jia',x0,zc),q=map('60jia',x1,zc),v=map('60jia',xc,z0),w=map('60jia',xc,z1);return[a,q,v,w];}
 return{
  entry83(){
   const previous=A.render;
   const registration={"parts":{"60":{"quadNW_NE_SE_SW":[[-680.762,-62.124],[-639.9163780387355,-66.84565468930494],[-637.847,-49.344],[-678.721,-44.625]],"imageBox":[254,414,1632,1002],"imageBasis":[1888,1334]},"60jia":{"quadNW_NE_SE_SW":[[-639.9163780387355,-66.84565468930494],[-609.783,-70.329],[-608.203,-56.805],[-638.317,-53.319]],"imageBox":[213,412,1664,1135],"imageBasis":[1880,1312]}},"openings":[{"part":"60","name":"south-central","classification":"labelled safety exit","pixelEnds":[[889,1002],[1000,1002]],"worldEndsXZ":[[-659.8857387518142,-46.79957547169811],[-656.5932757619738,-47.17969811320755]],"worldCentreXZ":[-658.2395072568941,-46.98963679245283],"fittedOpeningWidthMetres":3.3143333812482902,"note":"Evacuation schematic door symbol; no outdoor stair plan or elevation."},{"part":"60","name":"west-corridor","classification":"labelled emergency exit","pixelEnds":[[254,683],[254,738]],"worldEndsXZ":[[-679.8282772108844,-54.118505102040814],[-679.6373673469387,-52.481693877551024]],"worldCentreXZ":[-679.7328222789115,-53.30009948979592],"fittedOpeningWidthMetres":1.6479070243091727,"note":"Evacuation schematic."},{"part":"60jia","name":"north-lobby","classification":"principal circulation entrance","pixelEnds":[[843,412],[1033,412]],"worldEndsXZ":[[-626.8329678634059,-68.3580651274427],[-622.8871774930683,-68.81418891037313]],"worldCentreXZ":[-624.8600726782371,-68.58612701890792],"fittedOpeningWidthMetres":3.9720662824282815,"note":"Four swing leaves drawn; material and elevations unknown.","stepPlanPixelBounds":[[793,412],[1093,412],[1093,232],[793,232]],"stepPlanWorldPolygonXZ":[[-627.8713337503367,-68.23803255298732],[-621.6411384287512,-68.95822799971958],[-622.0363979338774,-72.32545903985384],[-628.2675907209316,-71.60540024064035]]},{"part":"60jia","name":"east-corridor","classification":"circulation exterior door","pixelEnds":[[1664,727],[1664,814]],"worldEndsXZ":[[-609.0946182572615,-64.43680082987551],[-608.9044937759336,-62.80943153526971]],"worldCentreXZ":[-608.9995560165976,-63.62311618257261],"fittedOpeningWidthMetres":1.6384377130138237,"note":"","stepPlanPixelBounds":[[1664,692],[1762,692],[1762,857],[1664,857]],"stepPlanWorldPolygonXZ":[[-609.1711051175657,-65.09148962655601],[-607.1364148394118,-65.32682290967217],[-606.7761326120419,-62.24047378651874],[-608.8105242047026,-62.00509958506224]]},{"part":"60jia","name":"east-stair","classification":"stairwell exterior door","pixelEnds":[[1664,610],[1664,690]],"worldEndsXZ":[[-609.3503029045643,-66.62533195020747],[-609.1754757952974,-65.12890041493776]],"worldCentreXZ":[-609.2628893499309,-65.87711618257262],"fittedOpeningWidthMetres":1.5066093912770684,"note":"No separate exterior steps drawn at this door; do not merge with corridor door below."},{"part":"60jia","name":"north-hotwater-east","classification":"hot-water-room platform door","pixelEnds":[[1400,412],[1482,412]],"worldEndsXZ":[[-615.2655718829953,-69.6952280068756],[-613.5626518284286,-69.89208142898242]],"worldCentreXZ":[-614.414111855712,-69.793654717929],"fittedOpeningWidthMetres":1.7142601850480352,"note":"Double swing symbol; not established as primary building entrance."},{"part":"60jia","name":"north-hotwater-west","classification":"opening to north stair/platform, leaf uncertain","pixelEnds":[[1297,412],[1339,412]],"worldEndsXZ":[[-617.404605610073,-69.44796090349752],[-616.5323782650511,-69.54878826604003]],"worldCentreXZ":[-616.968491937562,-69.49837458476878],"fittedOpeningWidthMetres":0.8780357045366687,"note":"Wall opening without clear swing leaf; preserve ambiguity.","stepPlanPixelBounds":[[1224,412],[1412,412],[1412,262],[1224,262]],"stepPlanWorldPolygonXZ":[[-618.9206198049922,-69.27271334479268],[-615.0163640701319,-69.72403582474489],[-615.3448631258356,-72.52994060663873],[-619.2496397593295,-72.07868948705745]]}]};
   const entries=registration.openings.map((e,i)=>{const a=e.worldEndsXZ[0],z=e.worldEndsXZ[1],width=e.fittedOpeningWidthMetres,u=[(z[0]-a[0])/width,(z[1]-a[1])/width];let n=[u[1],-u[0]];if(i===0||i===1)n=n.map(v=>-v);return{...e,key:e.name,center:e.worldCentreXZ,u,n,width,bottom:e.part==='60'?.03:.55,top:e.part==='60'?2.28:2.80,leaves:[4,2,4,2,2,2,0][i]};});
   const mapped=(part,x,z)=>{const{imageBox:[x0,z0,x1,z1],quadNW_NE_SE_SW:[a,b,c,d]}=registration.parts[part],s=(x-x0)/(x1-x0),t=(z-z0)/(z1-z0);return[a[0]*(1-s)*(1-t)+b[0]*s*(1-t)+c[0]*s*t+d[0]*(1-s)*t,a[1]*(1-s)*(1-t)+b[1]*s*(1-t)+c[1]*s*t+d[1]*(1-s)*t];};
   A.render=function(b,f,add){if(f.properties.id!==ID)return previous.call(this,b,f,add);
    const prevSaved=A.render;A.render=previous;
    let cut;try{cut=cutBuilding872Openings(b,f,add,entries,null,'entry83-872-cut-',.35);}finally{A.render=prevSaved;}
    const{result,cutRecords,removedWindows}=cut,id=b.id;b.id=872;
    try{
     const box=(key,x,y,z,w,h,d,col='#b6b8b1',mat=24)=>b.mesh('entry83-872-'+key,b.geo('entry83-872-unit-box',G.box),x,y,z,w,h,d,col,mat);
     for(const e of entries)b.local(e.center[0],0,e.center[1],Math.atan2(e.n[0],e.n[1]),()=>{
      const W=e.width,H=e.top-e.bottom,cy=(e.bottom+e.top)/2;
      box(e.key+'-reveal-left',-W/2-.045,cy,-.16,.09,H,.32);box(e.key+'-reveal-right',W/2+.045,cy,-.16,.09,H,.32);box(e.key+'-head',0,e.top+.045,-.16,W+.18,.09,.32);
      for(let j=0;j<e.leaves;j++){const w=W/e.leaves,x=-W/2+(j+.5)*w;box(e.key+'-leaf-'+j,x,cy,-.18,w-.045,H-.07,.035,'#77888a',5);for(const sign of[-1,1])box(e.key+'-stile-'+j+'-'+sign,x+sign*(w/2-.025),cy,-.15,.045,H,.07,'#a7aaa6',9);for(const y of[e.bottom+.035,e.top-.035])box(e.key+'-rail-'+j+'-'+y,x,y,-.15,w,.07,.07,'#a7aaa6',9);}
     });
     for(const e of entries.filter(e=>e.stepPlanWorldPolygonXZ)){const raw=e.stepPlanWorldPolygonXZ,projection=p=>Math.abs((p[0]-raw[0][0])*e.n[0]+(p[1]-raw[0][1])*e.n[1]),q=projection(raw[1])<projection(raw[3])?raw:[raw[0],raw[3],raw[2],raw[1]],a=q[0],z=q[1],w=Math.hypot(z[0]-a[0],z[1]-a[1]),depth=Math.hypot(q[3][0]-a[0],q[3][1]-a[1]),nx=(q[3][0]-a[0])/depth,nz=(q[3][1]-a[1])/depth;
      b.local((a[0]+z[0])/2,0,(a[1]+z[1])/2,Math.atan2(nx,nz),()=>{const landing=depth-.90;box(e.key+'-landing',0,.275,landing/2,w,.55,landing,'#adafa8',10);for(let j=0;j<3;j++){const h=.55*(3-j)/3;box(e.key+'-step-'+j,0,h/2,landing+(j+.5)*.30,w,h,.30,'#adafa8',10);}});}
     {const a=mapped('60jia',1412,412),q=mapped('60jia',1517,412),d=mapped('60jia',1464.5,342),c=mapped('60jia',1464.5,412),depth=Math.hypot(d[0]-c[0],d[1]-c[1]);b.local(c[0],0,c[1],Math.atan2(d[0]-c[0],d[1]-c[1]),()=>box('hotwater-east-platform',0,.275,depth/2,Math.hypot(q[0]-a[0],q[1]-a[1]),.55,depth,'#adafa8',10));}
     const regions={'60':[[254,670,1632,744],[879,744,1005,1002],[879,414,1005,670]],'60jia':[[213,716,1664,830],[792,412,1082,716],[1224,412,1517,716],[1517,412,1664,716]]};
     for(const [part,rects]of Object.entries(regions)){const bottom=part==='60'?.03:.55,top=part==='60'?2.28:2.80,xs=[...new Set(rects.flatMap(r=>[r[0],r[2]]))].sort((a,b)=>a-b),zs=[...new Set(rects.flatMap(r=>[r[1],r[3]]))].sort((a,b)=>a-b),inside=(x,z)=>rects.some(r=>x>r[0]&&x<r[2]&&z>r[1]&&z<r[3]),ext=registration.parts[part].imageBox;
      const segment=(key,a,z,y,h,d)=>{const c=mapped(part,...a),q=mapped(part,...z),len=Math.hypot(q[0]-c[0],q[1]-c[1]);b.local((c[0]+q[0])/2,0,(c[1]+q[1])/2,Math.atan2(-(q[1]-c[1]),q[0]-c[0]),()=>box(key,0,y,0,len,h,d));};
      for(let i=0;i<xs.length-1;i++)for(let j=0;j<zs.length-1;j++){const x0=xs[i],x1=xs[i+1],z0=zs[j],z1=zs[j+1],xc=(x0+x1)/2,zc=(z0+z1)/2;if(!inside(xc,zc))continue;
       for(const [tag,y]of[['floor',bottom-.04],['ceiling',top+.05]]){const a=mapped(part,x0,zc),c=mapped(part,x1,zc),d=mapped(part,xc,z0),e=mapped(part,xc,z1);b.local((a[0]+c[0])/2,0,(a[1]+c[1])/2,Math.atan2(-(c[1]-a[1]),c[0]-a[0]),()=>box(part+'-'+tag+'-'+i+'-'+j,0,y,0,Math.hypot(c[0]-a[0],c[1]-a[1]),.08,Math.hypot(e[0]-d[0],e[1]-d[1])));}
       for(const [a,z,tx,tz,external]of[[[x0,z0],[x1,z0],xc,z0-.01,z0===ext[1]],[[x0,z1],[x1,z1],xc,z1+.01,z1===ext[3]],[[x0,z0],[x0,z1],x0-.01,zc,x0===ext[0]],[[x1,z0],[x1,z1],x1+.01,zc,x1===ext[2]]])if(!external&&!inside(tx,tz))segment(part+'-interior-'+i+'-'+j+'-'+tx+'-'+tz,a,z,(bottom+top)/2,top-bottom,.12);
     }}
    }finally{b.id=id;}
    return{...result,detail:'changchun872-entry83-seven-registered-openings',entrancePlanVerified:true,entranceElevationMeasured:false,doorLeafStyleVerified:false,implementedOpeningCount:7,remainingExteriorOpeningCount:13,exteriorOpeningInventoryComplete:false,removedWindows,cutRecords};
   };
   Y.Changchun872Entry83={entries,registration,mapped,local:ccLocal};
  },
  entry90(){
   const previous=A.render,source={"part":"60jia","name":"north-stair-north","classification":"room-to-exterior-platform door","pixelEnds":[[1586,412],[1630,412]],"worldEndsXZ":[[-611.4028507836123,-70.14174918384961],[-610.4890888031131,-70.24737784937034]],"worldCentreXZ":[-610.9459697933627,-70.19456351660997],"fittedOpeningWidthMetres":0.9198469285623098,"note":"Not automatically public entrance."};
   const entries=[entryFrom(source,source.worldEndsXZ,1,false)];
   A.render=function(b,f,add){if(f.properties.id!==ID)return previous.call(this,b,f,add);
    const prevSaved=A.render;A.render=previous;let cut;try{cut=cutBuilding872Openings(b,f,add,entries,null,'entry90-872-cut-',.35);}finally{A.render=prevSaved;}
    const{result,cutRecords,removedWindows}=cut,oldId=b.id;b.id=872;
    try{
     const emit=(k,x,y,z,w,h,d,col='#b8b9b3',mat=24)=>b.mesh('entry90-872-'+k,b.geo('entry90-872-box',G.box),x,y,z,w,h,d,col,mat);
     emitLeafEntries({b,emit},entries,(_,s)=>s==='jamb-left'?'jamb-left':s==='jamb-right'?'jamb-right':s==='lintel'?'lintel':s.replace(/^frame-/,'frame-'));
     const q=[[1517,412],[1664,412],[1664,342],[1517,342]].map(p=>map('60jia',...p)),c=[(q[0][0]+q[1][0])/2,(q[0][1]+q[1][1])/2],d=[q[3][0]-q[0][0],q[3][1]-q[0][1]],depth=Math.hypot(...d),w=Math.hypot(q[1][0]-q[0][0],q[1][1]-q[0][1]);b.local(c[0],0,c[1],Math.atan2(d[0],d[1]),()=>emit('north-platform',0,.275,depth/2,w,.55,depth,'#adafa8',10));
    }finally{b.id=oldId;}
    return{...result,detail:'changchun872-entry90-north-stair-platform-door',previousImplementedOpeningCount:result.implementedOpeningCount,implementedOpeningCount:8,remainingExteriorOpeningCount:12,entry90CutRecords:cutRecords,entry90RemovedWindows:removedWindows,entry90LeafCount:1,entry90PublicEntrance:false,entry90MaterialVerified:false};
   };Y.Changchun872Entry90={entries};
  },
  entry93(){
   const previous=A.render,sources=[{"part":"60jia","name":"north-network","classification":"room-to-exterior-platform door","pixelEnds":[[283,412],[327,412]],"worldEndsXZ":[[-638.4626657970322,-67.01370029354247],[-637.548903816533,-67.1193289590632]],"worldCentreXZ":[-638.0057848067826,-67.06651462630283],"fittedOpeningWidthMetres":0.9198469285623098,"note":"Not automatically public entrance.","room":[213,412,358,716],"interiorPortalPixels":[[258,716],[311,716]],"platform":[213,342,358,412]},{"part":"60jia","name":"north-shower-west","classification":"room-to-exterior-platform door","pixelEnds":[[428,412],[471,412]],"worldEndsXZ":[[-635.4514047249326,-67.36179475946307],[-634.5584100621719,-67.46502277349468]],"worldCentreXZ":[-635.0049073935522,-67.41340876647888],"fittedOpeningWidthMetres":0.8989413165496012,"note":"Not automatically public entrance.","room":[358,412,501,716],"interiorPortalPixels":[[402,716],[459,716]],"platform":[358,342,501,412]},{"part":"60jia","name":"north-shower-east","classification":"room-to-exterior-platform door","pixelEnds":[[572,412],[616,412]],"worldEndsXZ":[[-632.4609109705715,-67.70748857389455],[-631.5471489900723,-67.81311723941528]],"worldCentreXZ":[-632.0040299803219,-67.76030290665491],"fittedOpeningWidthMetres":0.9198469285623098,"note":"Not automatically public entrance.","room":[501,412,648,716],"interiorPortalPixels":[[549,716],[603,716]],"platform":[501,342,648,412]},{"part":"60jia","name":"north-manager","classification":"room-to-exterior-platform door","pixelEnds":[[1152,412],[1194,412]],"worldEndsXZ":[[-620.4158666821727,-69.09986643757692],[-619.5436393371507,-69.20069380011944]],"worldCentreXZ":[-619.9797530096616,-69.15028011884817],"fittedOpeningWidthMetres":0.8780357045367816,"note":"Not automatically public entrance.","room":[1082,412,1224,716],"interiorPortalPixels":[[1082,605],[1082,658]],"platform":[1093,342,1224,412]}];
   const entries=sources.map(s=>entryFrom(s,s.worldEndsXZ,1,false)),portals=sources.map(s=>entryFrom({...s,name:s.name+'-inside'},s.interiorPortalPixels.map(p=>map('60jia',...p)),1,true));
   A.render=function(b,f,add){if(f.properties.id!==ID)return previous.call(this,b,f,add);
    const adjoiningLandings=[];const prevSaved=A.render;A.render=previous;let cut;
    try{cut=cutBuilding872Openings(b,f,add,entries,portals,'entry93-872-cut-',.35,(key,g,m)=>{if(key==='entry83-872-north-lobby-landing'||key==='entry83-872-north-hotwater-west-landing'){const pts=[];for(let i=0;i<g.v.length;i+=8){const v=M.apply(m,[...g.v.slice(i,i+3),1]);pts.push([v[0],v[2]]);}adjoiningLandings.push({boundaryX:key==='entry83-872-north-lobby-landing'?1093:1224,polygon:ccHull(pts)});}});}finally{A.render=prevSaved;}
    const{result,cutRecords,removedWindows}=cut,oldId=b.id;b.id=872;
    try{
     const emit=(k,x,y,z,w,h,d,col='#b8b9b3',mat=24)=>b.mesh('entry93-872-'+k,b.geo('entry93-872-box',G.box),x,y,z,w,h,d,col,mat);
     emitLeafEntries({b,emit},entries,(e,s)=>e.key+'-'+s);
     const slab=(key,rect,y,h)=>{const[x0,z0,x1,z1]=rect,[a,q,v,w]=mkSlab(b,'entry93-872-','entry93-872-box',rect,y,h);b.local((a[0]+q[0])/2,0,(a[1]+q[1])/2,Math.atan2(-(q[1]-a[1]),q[0]-a[0]),()=>emit(key,0,y,0,Math.hypot(q[0]-a[0],q[1]-a[1]),h,Math.hypot(w[0]-v[0],w[1]-v[1]),'#adafa8',10));};
     function platform(s){let[x0,z0,x1,z1]=s.platform;if(s.name==='north-manager')x0=1082;let ps=ccHull([[x0,z0],[x1,z0],[x1,z1],[x0,z1]].map(p=>map('60jia',...p)));
      if(s.name==='north-manager')for(const {boundaryX,polygon:landing} of adjoiningLandings){const target=map('60jia',boundaryX,377);let best,dist=Infinity;for(let i=0;i<landing.length;i++){const a=landing[i],q=landing[(i+1)%landing.length],mid=[(a[0]+q[0])/2,(a[1]+q[1])/2],d=Math.hypot(mid[0]-target[0],mid[1]-target[1]);if(d<dist){best=[a,q];dist=d;}}const[a,q]=best;ps=ccClip(ps,p=>-((q[0]-a[0])*(p[1]-a[1])-(q[1]-a[1])*(p[0]-a[0])));}
      const g=new G.Geometry(),point=(p,y)=>[p[0]+640,y,p[1]+70];for(let i=1;i<ps.length-1;i++){g.tri(point(ps[0],.55),point(ps[i+1],.55),point(ps[i],.55));g.tri(point(ps[0],0),point(ps[i],0),point(ps[i+1],0));}for(let i=0;i<ps.length;i++){const a=ps[i],q=ps[(i+1)%ps.length];g.quad(point(a,0),point(q,0),point(q,.55),point(a,.55));}b.mesh('entry93-872-'+s.name+'-platform',g,-640,0,-70,1,1,1,'#adafa8',10);}
     for(const s of sources){slab(s.name+'-floor',s.room,.51,.08);slab(s.name+'-ceiling',s.room,2.85,.08);platform(s);}
     for(const x of[213,358,501,648]){const a=map('60jia',x,412),q=map('60jia',x,716);b.local((a[0]+q[0])/2,0,(a[1]+q[1])/2,Math.atan2(-(q[1]-a[1]),q[0]-a[0]),()=>emit('room-side-'+x,0,1.675,0,Math.hypot(q[0]-a[0],q[1]-a[1]),2.25,.12));}
     for(const e of portals)b.local(e.center[0],0,e.center[1],Math.atan2(e.n[0],e.n[1]),()=>{for(const sign of[-1,1])emit(e.key+'-reveal-'+sign,sign*(e.width/2+.015),(e.bottom+e.top)/2,0,.03,e.top-e.bottom,.12);emit(e.key+'-head',0,e.top+.015,0,e.width,.03,.12);});
    }finally{b.id=oldId;}
    return{...result,detail:'changchun872-entry93-four-north-room-doors',previousImplementedOpeningCount:result.implementedOpeningCount,implementedOpeningCount:12,remainingExteriorOpeningCount:8,entry93CutRecords:cutRecords,entry93RemovedWindows:removedWindows,entry93LeafCount:4,entry93InteriorPortalCount:portals.length,entry93FiniteRoomCount:sources.length,entry93PublicEntrance:false,entry93MaterialVerified:false};
   };Y.Changchun872Entry93={entries,portals,sources};
  },
  entry97(){
   const previous=A.render,sources=[{"part":"60jia","name":"south-room-120","classification":"room-to-balcony door","pixelEnds":[[245,1135],[289,1135]],"worldEndsXZ":[[-637.6528731909028,-53.39587939352171],[-636.7396988283942,-53.50158855961406]],"worldCentreXZ":[-637.1962860096485,-53.44873397656789],"fittedOpeningWidthMetres":0.9192724537039608,"note":"Private room opening; no public entrance inferred.","room":[213,830,358,1135],"interiorPortalPixels":[[258,830],[311,830]],"platform":[213,1135,358,1204],"internalPortalSource":"manual reading of wall interruption in official plan, not surveyed clear width"},{"part":"60jia","name":"south-room-118","classification":"room-to-balcony door","pixelEnds":[[391,1135],[433,1135]],"worldEndsXZ":[[-634.622794624397,-53.74664162646451],[-633.751128187457,-53.847545830461755]],"worldCentreXZ":[-634.1869614059269,-53.79709372846313],"fittedOpeningWidthMetres":0.8774873421719677,"note":"Private room opening; no public entrance inferred.","room":[358,830,501,1135],"interiorPortalPixels":[[402,830],[459,830]],"platform":[358,1135,501,1204],"internalPortalSource":"manual reading of wall interruption in official plan, not surveyed clear width"},{"part":"60jia","name":"south-room-116","classification":"room-to-balcony door","pixelEnds":[[536,1135],[578,1135]],"worldEndsXZ":[[-631.6134700206754,-54.095001378359754],[-630.7418035837353,-54.195905582357]],"worldCentreXZ":[-631.1776368022054,-54.14545348035838],"fittedOpeningWidthMetres":0.8774873421720806,"note":"Private room opening; no public entrance inferred.","room":[501,830,648,1135],"interiorPortalPixels":[[549,830],[603,830]],"platform":[501,1135,648,1204],"internalPortalSource":"manual reading of wall interruption in official plan, not surveyed clear width"},{"part":"60jia","name":"south-room-110","classification":"room-to-balcony door","pixelEnds":[[970,1135],[1015,1135]],"worldEndsXZ":[[-622.606250172295,-55.137678152997935],[-621.6723218470021,-55.245789800137835]],"worldCentreXZ":[-622.1392860096485,-55.19173397656789],"fittedOpeningWidthMetres":0.9401650094699565,"note":"Private room opening; no public entrance inferred.","room":[938,830,1082,1135],"interiorPortalPixels":[[983,830],[1036,830]],"platform":[938,1135,1082,1204],"internalPortalSource":"manual reading of wall interruption in official plan, not surveyed clear width"},{"part":"60jia","name":"south-room-108","classification":"room-to-balcony door","pixelEnds":[[1114,1135],[1159,1135]],"worldEndsXZ":[[-619.6176795313577,-55.48363542384563],[-618.6837512060648,-55.59174707098553]],"worldCentreXZ":[-619.1507153687112,-55.53769124741558],"fittedOpeningWidthMetres":0.9401650094699565,"note":"Private room opening; no public entrance inferred.","room":[1082,830,1224,1135],"interiorPortalPixels":[[1127,830],[1181,830]],"platform":[1082,1135,1224,1204],"internalPortalSource":"manual reading of wall interruption in official plan, not surveyed clear width"},{"part":"60jia","name":"south-room-106","classification":"room-to-balcony door","pixelEnds":[[1258,1135],[1303,1135]],"worldEndsXZ":[[-616.6291088904204,-55.82959269469332],[-615.6951805651274,-55.93770434183322]],"worldCentreXZ":[-616.1621447277739,-55.88364851826327],"fittedOpeningWidthMetres":0.9401650094700695,"note":"Private room opening; no public entrance inferred.","room":[1224,830,1371,1135],"interiorPortalPixels":[[1273,830],[1327,830]],"platform":[1224,1135,1371,1204],"internalPortalSource":"manual reading of wall interruption in official plan, not surveyed clear width"},{"part":"60jia","name":"south-room-104","classification":"room-to-balcony door","pixelEnds":[[1403,1135],[1448,1135]],"worldEndsXZ":[[-613.6197842866989,-56.17795244658856],[-612.6858559614059,-56.28606409372846]],"worldCentreXZ":[-613.1528201240524,-56.232008270158516],"fittedOpeningWidthMetres":0.9401650094700695,"note":"Private room opening; no public entrance inferred.","room":[1371,830,1517,1135],"interiorPortalPixels":[[1418,830],[1473,830]],"platform":[1371,1135,1517,1204],"internalPortalSource":"manual reading of wall interruption in official plan, not surveyed clear width"},{"part":"60jia","name":"south-room-102","classification":"room-to-balcony door","pixelEnds":[[1548,1135],[1591,1135]],"worldEndsXZ":[[-610.6104596829772,-56.52631219848381],[-609.7180392832529,-56.6296188835286]],"worldCentreXZ":[-610.1642494831151,-56.57796554100621],"fittedOpeningWidthMetres":0.8983798979379634,"note":"Private room opening; no public entrance inferred.","room":[1517,830,1664,1135],"interiorPortalPixels":[[1563,830],[1616,830]],"platform":[1517,1135,1664,1204],"internalPortalSource":"manual reading of wall interruption in official plan, not surveyed clear width"}];
   const entries=sources.map(s=>entryFrom(s,s.worldEndsXZ,-1,false)),portals=sources.map(s=>entryFrom({...s,name:s.name+'-inside'},s.interiorPortalPixels.map(p=>map('60jia',...p)),-1,true));
   A.render=function(b,f,add){if(f.properties.id!==ID)return previous.call(this,b,f,add);
    const prevSaved=A.render;A.render=previous;let cut;
    try{cut=cutBuilding872Openings(b,f,add,entries,portals,'entry97-872-cut-',.35);}finally{A.render=prevSaved;}
    const{result,cutRecords,removedWindows}=cut,oldId=b.id;b.id=872;
    try{
     const emit=(k,x,y,z,w,h,d,col='#b8b9b3',mat=24)=>b.mesh('entry97-872-'+k,b.geo('entry97-872-box',G.box),x,y,z,w,h,d,col,mat);
     emitLeafEntries({b,emit},entries,(e,s)=>e.key+'-'+s);
     const slab=(key,rect,y,h)=>{const[x0,z0,x1,z1]=rect,[a,q,v,w]=mkSlab(b,'entry97-872-','entry97-872-box',rect,y,h);b.local((a[0]+q[0])/2,0,(a[1]+q[1])/2,Math.atan2(-(q[1]-a[1]),q[0]-a[0]),()=>emit(key,0,y,0,Math.hypot(q[0]-a[0],q[1]-a[1]),h,Math.hypot(w[0]-v[0],w[1]-v[1]),'#adafa8',10));};
     const platform=s=>{const[x0,z0,x1,z1]=s.platform,ps=ccHull([[x0,z0],[x1,z0],[x1,z1],[x0,z1]].map(p=>map('60jia',...p))),g=new G.Geometry(),point=(p,y)=>[p[0]+640,y,p[1]+70];for(let i=1;i<ps.length-1;i++){g.tri(point(ps[0],.55),point(ps[i+1],.55),point(ps[i],.55));g.tri(point(ps[0],0),point(ps[i],0),point(ps[i+1],0));}for(let i=0;i<ps.length;i++){const a=ps[i],q=ps[(i+1)%ps.length];g.quad(point(a,0),point(q,0),point(q,.55),point(a,.55));}b.mesh('entry97-872-'+s.name+'-platform',g,-640,0,-70,1,1,1,'#adafa8',10);};
     for(const s of sources){slab(s.name+'-floor',s.room,.51,.08);slab(s.name+'-ceiling',s.room,2.85,.08);platform(s);}
     for(const x of[213,358,501,648,938,1082,1224,1371,1517]){const a=map('60jia',x,830),q=map('60jia',x,1135);b.local((a[0]+q[0])/2,0,(a[1]+q[1])/2,Math.atan2(-(q[1]-a[1]),q[0]-a[0]),()=>emit('room-side-'+x,0,1.675,0,Math.hypot(q[0]-a[0],q[1]-a[1]),2.25,.12));}
     for(const e of portals)b.local(e.center[0],0,e.center[1],Math.atan2(e.n[0],e.n[1]),()=>{for(const sign of[-1,1])emit(e.key+'-reveal-'+sign,sign*(e.width/2+.015),(e.bottom+e.top)/2,0,.03,e.top-e.bottom,.12);emit(e.key+'-head',0,e.top+.015,0,e.width,.03,.12);});
    }finally{b.id=oldId;}
    return{...result,detail:'changchun872-entry97-eight-south-balcony-doors',previousImplementedOpeningCount:result.implementedOpeningCount,implementedOpeningCount:20,remainingExteriorOpeningCount:0,entry97CutRecords:cutRecords,entry97RemovedWindows:removedWindows,entry97LeafCount:8,entry97InteriorPortalCount:portals.length,entry97FiniteRoomCount:sources.length,entry97PublicEntrance:false,entry97MaterialVerified:false};
   };Y.Changchun872Entry97={entries,portals,sources};
  }
 };
}

let waves=null;
Y.M2c1BakeAdapters={
 installChangchun(name){
  if(name==='changchun853-west128'||name==='changchun868-east129'||name==='changchun871-details')return installChangchun(name);
  waves=waves||register872Waves();
  if(name==='changchun872-entry83')return waves.entry83();
  if(name==='changchun872-entry90')return waves.entry90();
  if(name==='changchun872-entry93')return waves.entry93();
  if(name==='changchun872-entry97')return waves.entry97();
  throw Error('Unknown Changchun entrance adapter: '+name);
 }
};
})(YY);
