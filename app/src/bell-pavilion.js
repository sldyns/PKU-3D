/* The 2023 south-facing-bay photograph resolves a single stone platform,
 * pebble facing, seated rail bays and a metal guard around the suspended bell. */
(function(Y){'use strict';
const M=Y.M,G=Y.Geo,id=1109,top=.83,radius=4.37,columnRadius=3.39;
const canopy='v10-bell-hex-roof',ribKey=canopy+'-tile-ribs',tileCount=72;
const profile=[[5.10,.025],[4.72,.075],[4.14,.225],[3.48,.465],[2.75,.795],[2.05,1.19],[1.41,1.62],[.93,2.01],[.48,2.42]];
function lathe(g,rings,n,lift=0){
 const at=(i,[r,y])=>[r*Math.cos(i*2*Math.PI/n),y+lift,r*Math.sin(i*2*Math.PI/n)];
 for(let k=1;k<rings.length;k++)for(let i=0;i<n;i++)g.quad(at(i,rings[k-1]),at(i,rings[k]),at(i+1,rings[k]),at(i+1,rings[k-1]));
}
function canopyMesh(key){
 const g=new G.Geometry();
 if(key===canopy){
  lathe(g,profile,2*tileCount);
 }else for(let i=0;i<tileCount;i++){
  const angle=2*Math.PI*i/tileCount;
  const at=(profileIndex,j)=>{
   const [r,y]=profile[profileIndex],t=j/8,a=angle+(t-.5)*.78*2*Math.PI/tileCount;
   return [r*Math.cos(a),y+.012+Math.sin(Math.PI*t)*(.025+.092*r/profile[0][0]),r*Math.sin(a)];
  };
  for(let k=1;k<profile.length;k++)for(let j=0;j<8;j++)g.quad(at(k-1,j),at(k,j),at(k,j+1),at(k-1,j+1));
  // Round terracotta ends project past the continuous red timber fascia.
  const r=5.125,side=[-Math.sin(angle),0,Math.cos(angle)],centre=[r*Math.cos(angle),.027,r*Math.sin(angle)];
  const rim=j=>M.add(centre,M.add(M.mul(side,.137*Math.cos(j*Math.PI/8)),[0,.117*Math.sin(j*Math.PI/8),0]));
  for(let j=0;j<16;j++)g.tri(centre,rim(j+1),rim(j));
 }
 return {v:new Float32Array(g.v)};
}
function roofTrim(engine,base){
 const eave=5.92,fascia=new G.Geometry(),rafters=new G.Geometry(),wood=new G.Geometry(),soffit=new G.Geometry();
 lathe(fascia,[[5.07,-.19],[5.10,-.06],[5.11,.021]],2*tileCount,eave);
 // The rafter tails alternate with the tile ends. Their dark undersides and
 // coloured caps are visible between the circular eaves and the six bay heads.
 const cube=G.box().v;
 for(let i=0;i<tileCount;i++){
  const a=2*Math.PI*(i+.5)/tileCount,c=Math.cos(a),s=Math.sin(a);
  const at=(u,y,r)=>[u*(-s)+r*c,eave+y,u*c+r*s];
  for(let j=0;j<cube.length;j+=8){
   const p=at(cube[j]*.095,-.19+cube[j+1]*.095,4.57+cube[j+2]*.76);
   const n=[-s*cube[j+3]+c*cube[j+5],cube[j+4],c*cube[j+3]+s*cube[j+5]];
   wood.v.push(...p,...n,cube[j+6],cube[j+7]);
  }
  rafters.quad(at(-.046,-.235,4.956),at(-.046,-.144,4.956),at(.046,-.144,4.956),at(.046,-.235,4.956));
 }
 // The circular boarded soffit meets the fascia above the exposed rafter ends.
 lathe(soffit,[[3.05,.50],[3.83,.22],[4.58,-.025],[5.085,-.136]],2*tileCount,eave);
 for(const [name,g,col,mat] of [['fascia',fascia,'#764437',20],['rafters',wood,'#476252',20],['ends',rafters,'#a37752',20],['soffit',soffit,'#605747',20]])
  engine.add('bell-crown-'+name,g,base,col,[mat,id,0,0]);
}
function crown(){
 const finial=new G.Geometry();
 // A turned collar, broad shoulder and rounded stone crown follow the visible
 // silhouette. The weathered relief on the crown is unresolved in the photos.
 lathe(finial,[[0,-.015],[.49,-.015],[.49,.095],[.38,.14],[.33,.24],[.31,.38],[.38,.52],[.445,.55],[.45,.63],[.38,.69],[.32,.71],[.36,.78],[.37,1.12],[.39,1.20],[.365,1.31],[.28,1.41],[.14,1.48],[0,1.51]],48);
 return {v:new Float32Array(finial.v)};
}
const sourceKeys=new Set(['cyl6_1','cyl16_1','cyl18_0.94','cyl12_0.75','sphereSmooth',canopy,ribKey]);
function fit(key,source,geometry){
 if(!sourceKeys.has(key))return null;
 if(key==='cyl12_0.75'){
  // This cylinder was the exposed stem of the old low roof. Reuse its
  // original owner for the full crown, including the foot and top closures.
  if(source.length!==28||source[21]!==id)throw Error('Review the bell crown support');
  const data=new Float32Array(source),mesh=crown();
  data.set(M.transform([source[12],5.92+2.407,source[14]]));
  data.set(M.color('#858276'),16);data[20]=21;
  return {geometry:mesh,data,count:1,spatial:Y.Visibility.prepare(data,mesh)};
 }
 if(key===canopy||key===ribKey){
  if(source.length!==28||source[21]!==id)throw Error('Review the bell pavilion roof registration');
  const mesh=canopyMesh(key);return {geometry:mesh,data:source,count:1,spatial:Y.Visibility.prepare(source,mesh)};
 }
 const rows=[];
 for(let i=0;i<source.length;i+=28){
  const row=source.subarray(i,i+28);
  if(row[21]!==id){rows.push(...row);continue;}
  // The previous six-sided cylinders formed three concentric steps and a cap.
  if(key==='cyl6_1')continue;
  if(key==='sphereSmooth'){
   if(row[20]===10&&Math.abs(row[23]-2.14)<.001&&Math.abs(row[0]-.22)<.001)continue;
   rows.push(...row);continue;
  }
  const copy=new Float32Array(row);
  if(key==='cyl16_1'){
   for(const j of [0,2,8,10])copy[j]*=.255/.37;
   copy[13]=top;copy[5]=.17;
   copy.set(M.color('#75675b'),16);
  }else copy.set(M.color('#743c34'),16);
  rows.push(...copy);
 }
 const data=new Float32Array(rows);
 return {geometry,data,count:data.length/28,spatial:Y.Visibility.prepare(data,geometry)};
}
function emit(engine,centre){
 const [cx,cz]=centre,base=M.transform([cx,0,cz]),origin=M.identity(),rng=M.rng(1109);
 roofTrim(engine,base);
 const core=new G.Geometry(),coping=new G.Geometry(),deck=new G.Geometry(),apron=new G.Geometry();
 const pebbles=[new G.Geometry(),new G.Geometry(),new G.Geometry()];
 const h=Math.sqrt(3)/2,directions=[[1,0],[.5,h],[-.5,h],[-1,0],[-.5,-h],[.5,-h]];
 const hex=(i,r)=>directions[i%6].map(v=>r*v);
 const add=(key,g,m,colour,mat)=>engine.add(key,g,m,colour,[mat,id,0,0]);
 const wood=G.box(),metal=G.cylinder(10),cap=G.sphere(8,5);
 for(let i=0;i<6;i++){
  const a=hex(i,radius),b=hex(i+1,radius),length=radius;
  const dx=(b[0]-a[0])/length,dz=(b[1]-a[1])/length,nx=dz,nz=-dx;
  const local=(u,y,out=0)=>[a[0]+u*dx+out*nx,y,a[1]+u*dz+out*nz];
  const side=(g,lo,hi,lip)=>g.quad(local(0,lo,lip),local(0,hi,lip),local(length,hi,lip),local(length,lo,lip));
  side(core,-.85,top-.17,0);
  const capR=radius+.033,c=hex(i,capR),d=hex(i+1,capR);
  const edge=(t,y)=>[c[0]+(d[0]-c[0])*t,y,c[1]+(d[1]-c[1])*t];
  for(let j=0;j<4;j++){
   const f=j/4+.0007,h=(j+1)/4-.0007;
   coping.quad(edge(f,top-.17),edge(f,top),edge(h,top),edge(h,top-.17));
  }
  deck.tri([0,top,0],edge(1,top),edge(0,top),[[0,0],[d[0],d[1]],[c[0],c[1]]]);
  // Flush mortar remains visible around individual irregular, convex fieldstones.
  for(let row=0;row<4;row++){
   let u=0;
   while(u<length-.05){
    const next=Math.min(length,u+.30+rng()*.31),w=next-u;
    if(w>.08){
     const mid=(u+next)/2,y=top-.305-row*.24+(rng()-.5)*.046;
     const ry=.103+rng()*.024,lift=.018+rng()*.012,points=[];
     for(let j=0;j<9;j++){const ang=2*Math.PI*j/9,r=.86+rng()*.14;
      points.push(local(mid+Math.cos(ang)*(w-.020)*.5*r,y+Math.sin(ang)*ry*r,.002));
     }
     const g=pebbles[Math.floor(rng()*3)],peak=local(mid+(rng()-.5)*w*.14,y,lift);
     for(let j=0;j<points.length;j++)g.tri(peak,points[(j+1)%9],points[j]);
    }
    u=next;
   }
  }
  // Pavers outside the coping follow the ground triangulation, including
  // the north side where the hill falls away toward the mapped shore walk.
  const outside0=hex(i,5.68),outside1=hex(i+1,5.68);
  const paved=p=>[cx+p[0],.075+(Y.Landscape42?.elevation(cx+p[0],cz+p[1])||0),cz+p[1]];
  const strip=[a,b,outside1,outside0].map(paved);
  apron.quad(...strip,[0,1,0]);
  // Three near bays and the bench at the back are visible in the south view.
  // Keep the two unobserved lateral openings clear.
  if(![0,1,2,4].includes(i))continue;
  const ca=hex(i,columnRadius),cb=hex(i+1,columnRadius);
  const beam=(u,y,w,h,dep,shift,colour)=>add('bell-seat-rails',wood,
   new Float32Array([dx*w,0,dz*w,0,0,h,0,0,-dz*dep,0,dx*dep,0,
    cx+(ca[0]+cb[0])/2+dx*u+nx*shift,top+y,cz+(ca[1]+cb[1])/2+dz*u+nz*shift,1]),colour,20);
  const span=columnRadius-.28;
  beam(0,.70,span,.12,.29,-.07,'#733c32');
  beam(0,.13,span,.075,.087,0,'#864c3d');
  for(const sign of [-1,1]){
   beam(sign*.76,.44,1.36,.043,.065,0,'#48675a');
   beam(sign*1.12,.337,.66,.044,.065,0,'#557367');
   beam(sign*.76,.332,.05,.235,.070,0,'#506e61');
   beam(sign*.11,.38,.05,.49,.070,0,'#81473b');
  }
 }
 add('bell-plinth-wall',core,base,'#726b5e',21);
 add('bell-plinth-coping',coping,base,'#b9b0a0',24);
 add('bell-plinth-deck',deck,base,'#bcb4a5',24);
 ['#8b8170','#9a8a74','#757c70'].forEach((c,i)=>add('bell-set-stone-'+i,pebbles[i],base,c,21));
 add('site-walk-bell-apron',apron,origin,'#ada69b',55);
 // A round metal guard surrounds the bell inside the larger timber enclosure.
 const ring=new G.Geometry(),segments=48;
 for(const h of [.12,1.36])for(let k=0;k<segments;k++){
  const point=(i,y,r)=>[Math.cos(i*2*Math.PI/segments)*r,top+h+y,Math.sin(i*2*Math.PI/segments)*r];
  for(let j=0;j<6;j++){
   const at=(i,n)=>point(i,.033*Math.sin(n*Math.PI/3),1.39+.033*Math.cos(n*Math.PI/3));
   ring.quad(at(k,j),at(k,j+1),at(k+1,j+1),at(k+1,j));
  }
 }
 add('bell-guard-rings',ring,base,'#90784e',9);
 for(let i=0;i<32;i++){
  const a=2*Math.PI*i/32,x=cx+1.39*Math.cos(a),z=cz+1.39*Math.sin(a),post=i%4===0;
  const r=post?.039:.019,h=post?1.49:1.24;
  add('bell-guard-bars',metal,M.transform([x,top+(post?0:.12),z],[r,h,r]),'#947d55',9);
  if(post)add('bell-guard-caps',cap,M.transform([x,top+h+.015,z],[.064,.064,.064]),'#9e875b',9);
 }
}
Y.BellPavilion={sourceKeys,fit,emit};
})(YY);
