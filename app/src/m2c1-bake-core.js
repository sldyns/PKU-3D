/* Consolidated M2c1 Stage-1 Core: planar road network, legacy district primitives (v9/v16),
   architecture adapter, v37 photo-led districts (Zhihua/Nongyuan), gates v33, dorm45 region,
   and shared Stage-1 aperture cutting helpers. */
(function(Y){'use strict';
const F=Y.Footprints,M=Y.M,G=Y.Geo,P=Y.Builder.prototype,PI=Math.PI,TAU=2*PI;

// --- 1. Planar road network (ex network.js) ---
{
 const EPS=1e-7,dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]),cross=(a,b)=>a[0]*b[1]-a[1]*b[0],sub=(a,b)=>[a[0]-b[0],a[1]-b[1]];
 function build(roads){
  const raw=[];roads.forEach((r,ri)=>{for(let i=1;i<r.points.length;i++){let a=r.points[i-1],b=r.points[i];if(dist(a,b)>EPS)raw.push({a,b,r,ri,cuts:[0,1]})}});
  function cut(s,p){let d=sub(s.b,s.a),l=d[0]*d[0]+d[1]*d[1],t=((p[0]-s.a[0])*d[0]+(p[1]-s.a[1])*d[1])/l;if(t>-EPS&&t<1+EPS&&Math.abs(cross(sub(p,s.a),d))<EPS*Math.sqrt(l))s.cuts.push(Math.max(0,Math.min(1,t)))}
  for(let i=0;i<raw.length;i++)for(let j=i+1;j<raw.length;j++){let a=raw[i],b=raw[j],u=sub(a.b,a.a),v=sub(b.b,b.a),w=sub(b.a,a.a),den=cross(u,v);
   if(Math.abs(den)>EPS){let t=cross(w,v)/den,s=cross(w,u)/den;if(t>=-EPS&&t<=1+EPS&&s>=-EPS&&s<=1+EPS){a.cuts.push(Math.max(0,Math.min(1,t)));b.cuts.push(Math.max(0,Math.min(1,s)))}}
   else if(Math.abs(cross(w,u))<EPS){cut(a,b.a);cut(a,b.b);cut(b,a.a);cut(b,a.b)}
  }
  const nodes=[],edges=[],keys=new Map(),edgeKeys=new Map();
  function node(p){let key=p.map(x=>Math.round(x*1e6)).join(',');if(keys.has(key))return keys.get(key);let id=nodes.length;nodes.push({id,p:[...p],links:[]});keys.set(key,id);return id}
  for(let s of raw){let cuts=s.cuts.sort((a,b)=>a-b).filter((t,i,a)=>!i||t-a[i-1]>EPS);for(let k=1;k<cuts.length;k++){let pts=[cuts[k-1],cuts[k]].map(t=>[s.a[0]+(s.b[0]-s.a[0])*t,s.a[1]+(s.b[1]-s.a[1])*t]);let a=node(pts[0]),b=node(pts[1]);if(a===b)continue;let key=[Math.min(a,b),Math.max(a,b)].join(':');if(edgeKeys.has(key)){const e=edges[edgeKeys.get(key)];e.w=Math.max(e.w,s.r.w||3);continue}let e={id:edges.length,a,b,points:pts,w:s.r.w||3,kind:s.r.kind||'road',name:s.r.name||'校园道路',length:dist(...pts),source:s.r.source||'mapImage'};edgeKeys.set(key,e.id);edges.push(e);nodes[a].links.push({to:b,edge:e.id,cost:e.length});nodes[b].links.push({to:a,edge:e.id,cost:e.length})}}
  return{nodes,edges,frame:'WGS84-local-metres-v29',georeferenced:true};
 }
 function nearest(g,p){let best=null,d=Infinity;for(let n of g.nodes){let dd=dist(n.p,p);if(dd<d){best=n;d=dd}}return best}
 function components(g){let visited=new Set(),out=[];for(let n of g.nodes)if(!visited.has(n.id)){let q=[n.id],arr=[];visited.add(n.id);while(q.length){let i=q.pop();arr.push(i);for(let l of g.nodes[i].links)if(!visited.has(l.to)){visited.add(l.to);q.push(l.to)}}out.push(arr)}return out}
 function route(g,start,end){let s=nearest(g,start),t=nearest(g,end);if(!s||!t)return null;
  if(dist(s.p,start)>.1||dist(t.p,end)>.1)return null;
  let cost=new Float64Array(g.nodes.length).fill(Infinity),prev=new Int32Array(g.nodes.length).fill(-1),done=new Set();cost[s.id]=0;
  for(let count=0;count<g.nodes.length;count++){let u=-1,best=Infinity;for(let n of g.nodes)if(!done.has(n.id)&&cost[n.id]<best){best=cost[n.id];u=n.id}if(u<0)break;if(u===t.id)break;done.add(u);for(let l of g.nodes[u].links){let d=cost[u]+l.cost;if(d<cost[l.to]){cost[l.to]=d;prev[l.to]=u}}}
  if(!Number.isFinite(cost[t.id]))return null;let ids=[],u=t.id;while(u!==-1){ids.unshift(u);if(u===s.id)break;u=prev[u]}return{points:ids.map(i=>g.nodes[i].p.slice()),nodeIds:ids,length:cost[t.id],distanceNote:'公开路网平面长度，未核验实际通行'};
 }
 function sample(points,d){if(!points.length)return{point:[0,0],direction:[0,1],done:true};let total=0;for(let i=1;i<points.length;i++){let a=points[i-1],b=points[i],len=dist(a,b);if(d<=total+len||i===points.length-1){let t=Math.max(0,Math.min(1,(d-total)/(len||1)));return{point:[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t],direction:[(b[0]-a[0])/(len||1),(b[1]-a[1])/(len||1)],done:d>=total+len&&i===points.length-1}}total+=len}return{point:points[0].slice(),direction:[0,1],done:true}}
 function routeEdges(g,r){if(!r)return[];let out=[];for(let i=1;i<r.nodeIds.length;i++){const link=g.nodes[r.nodeIds[i-1]].links.find(l=>l.to===r.nodeIds[i]);if(!link)throw new Error('Route contains a disconnected pair');out.push(link.edge)}return out}
 Y.Network={build,route,routeEdges,components,nearest,sample};
}

// --- 2. Legacy v9 Builders (ex legacy/districts-v9.js) ---
{
 const C={roof:'#697070',tile:'#747a78',red:'#7e3329',wood:'#894537',ink:'#243e43',green:'#446c60',blue:'#426476',gold:'#c3b183',wall:'#d2d0c3',stone:'#adada2',dark:'#464b46',glass:'#37494b'};
 P.v9box=function(key,x,y,z,w,h,d,c,mat=18,part=.6){this.mesh(key,this.geo(key,G.box),x,y,z,w,h,d,c,mat,part)};
 P.v9Roof=function(x,y,z,w,d,h,kind='hipgable',part=2){this.local(x,y,z,0,()=>{
  const hip=kind==='hip',gable=kind==='gable',half=t=>gable?.5:.5-.16*Math.min(1,t/(hip?1:.52)),height=(t,u)=>Math.pow(t,1.60)+.12*Math.pow(Math.abs(u),10)*Math.pow(1-t,2),key='v9-roof-'+kind;
  const q=this.geo(key,()=>{const a=new G.Geometry(),N=22,U=24;
  for(const s of[-1,1])for(let j=0;j<N;j++)for(let i=0;i<U;i++){const f=(t,u)=>[half(t)*u,height(t,u),s*.5*(1-t)],t=j/N,v=(j+1)/N,u=-1+2*i/U,k=-1+2*(i+1)/U;if(s===1)a.quad(f(t,u),f(t,k),f(v,k),f(v,u));else a.quad(f(t,k),f(t,u),f(v,u),f(v,k));}
  if(!gable)for(const s of[-1,1])for(let j=0;j<N;j++)for(let i=0;i<12;i++){const f=(t,u)=>[s*half(t),height(t,1),.5*(1-t)*u],t=j/N,v=(j+1)/N,u=-1+2*i/12,k=-1+2*(i+1)/12;if(s===1)a.quad(f(t,k),f(t,u),f(v,u),f(v,k));else a.quad(f(t,u),f(t,k),f(v,k),f(v,u));}return a;});
  this.mesh(key,q,0,0,0,w,h,d,C.roof,25,part);
  this.box(0,-.15,0,w-.5,.22,d-.5,C.dark,20,part-.08);
  if(gable)for(const s of[-1,1]){const key='v9-gable-white';this.mesh(key,this.geo(key,()=>new G.Geometry().tri([0,0,-.5],[0,1,0],[0,0,.5])),s*(w/2-.45),-.08,0,1,h*.96,d-.6,C.wall,24,part-.1);}
  const tkey='v9-cover-tiles-'+[w,d,h,kind].join('-'),tiles=this.geo(tkey,()=>{let a=new G.Geometry();const R=.058;
  for(const s of[-1,1])for(let xx=-w/2+.24;xx<w/2-.15;xx+=.41){let last=null;for(let j=0;j<=20;j++){let t=j/20;if(Math.abs(xx)>w*half(t)-.04)break;let yy=h*height(t,xx/(w*half(t)))+.027,zz=s*d*.5*(1-t),ring=[];for(let k=0;k<=6;k++){const theta=k*Math.PI/6;ring.push([xx+R*Math.cos(theta),yy+R*Math.sin(theta),zz]);}if(last)for(let k=0;k<6;k++){if(s===1)a.quad(last[k],last[k+1],ring[k+1],ring[k]);else a.quad(last[k+1],last[k],ring[k],ring[k+1]);}last=ring;}}
  return a;});this.mesh(tkey,tiles,0,0,0,1,1,1,C.tile,25,part+.035);
  const ridge=w*(gable?1:.68);this.beam([-ridge/2,h+.04,0],[ridge/2,h+.04,0],.135,'#68706b',25,part+.06);
  for(const s of[-1,1]){this.beam([s*ridge/2,h+.03,0],[s*(ridge/2+.37),h+.31,0],.12,C.tile,25,part+.06);
  for(let xx=-w/2+.23;xx<w/2-.14;xx+=.82){let up=h*.12*Math.pow(Math.abs(xx/(w/2)),10);this.box(xx,-.20+up,s*(d/2-.24),.07,.1,.74,'#866e50',20,part-.1);this.sphere(xx,up+.01,s*d/2,.076,.076,.056,C.tile,25,part+.035,true);}}
 });};
 P.v9Bracket=function(x,y,z,s=1){this.local(x,y,z,0,()=>{
  this.box(0,0,0,.34*s,.34*s,.44*s,C.red,20,1.4);
  for(let k=0;k<3;k++){let w=(.67+k*.32)*s,yy=(.18+k*.20)*s;this.box(0,yy,k*.10*s,w,.16*s,.33*s,k===1?C.green:C.blue,20,1.5+k*.02);for(let a of[-1,1])this.box(a*w*.43,yy+.12*s,k*.10*s,.15*s,.14*s,.44*s,C.gold,20,1.55);}
  this.box(0,.83*s,.20*s,.46*s,.13*s,1.13*s,C.green,20,1.6);
 });};
 P.v9PaintedBeam=function(x,y,z,w,h=.58){this.local(x,y,z,0,()=>{
  this.box(0,0,0,w,h,.23,C.ink,20,1.45);
  for(let s of[-1,1]){this.box(0,s*(h/2-.04),.135,w,.045,.027,C.gold,20,1.46);this.box(0,s*(h/2-.12),.151,w-.14,.035,.019,C.green,20,1.47);}
  let spacing=Math.min(2.9,w/Math.max(1,Math.floor(w/2.9))),n=Math.round(w/spacing);for(let i=0;i<n;i++){let xx=-w/2+spacing*(i+.5);const dia=this.geo('v9-painted-diamond',()=>new G.Geometry().quad([-.5,0,0],[0,-.5,0],[.5,0,0],[0,.5,0]));this.mesh('v9-painted-diamond',dia,xx,0,.151,spacing*.48,h*.68,1,C.green,20,1.48);this.mesh('v9-painted-diamond',dia,xx,0,.155,spacing*.29,h*.43,1,C.blue,20,1.49);this.box(xx,0,.162,spacing*.10,h*.18,.016,C.gold,20,1.5);}
 });};
 P.v9Lattice=function(x,y,z,w,h,r=0,diagonal=false){this.local(x,y,z,r,()=>{
  this.box(0,0,0,w+.18,h+.18,.16,'#493c32',20,.78);this.box(0,0,.10,w-.11,h-.12,.035,C.glass,5,.80);
  for(const s of[-1,1]){this.box(s*(w/2-.07),0,.18,.14,h,.17,C.red,20,.83);this.box(0,s*(h/2-.065),.18,w,.13,.17,C.red,20,.83);}
  if(diagonal){let W=w-.28,H=h-.28;for(const s of[-1,1])for(let a=-W-H;a<W+H;a+=.43){let pts=[];for(const xx of[-W/2,W/2]){let yy=s*xx+a;if(yy>=-H/2&&yy<=H/2)pts.push([xx,yy,.195]);}for(const yy of[-H/2,H/2]){let xx=(yy-a)/s;if(xx>-W/2&&xx<W/2)pts.push([xx,yy,.195]);}if(pts.length>=2)this.beam(pts[0],pts[1],.022,C.wood,20,.86);}}
  else{for(let i=1;i<4;i++)this.box(-w/2+w*i/4,0,.19,.042,h-.19,.10,C.wood,20,.86);for(let i=1;i<5;i++)this.box(0,-h/2+h*i/5,.19,w-.18,.046,.10,C.wood,20,.86);}
  this.box(0,-h/2-.13,.12,w+.24,.15,.37,C.stone,10,.83);
 });};
 P.v9DoorLeaf=function(x,y,z,w,h,angle=0){this.local(x,y,z,angle,()=>{
  this.v9box('v9-gate-door-leaf',w/2,h/2,0,w,h,.20,C.red,20,.85);
  for(let i=1;i<9;i++)for(let j=1;j<5;j++)this.sphere(j*w/5,i*h/9,.126,.042,.042,.040,'#a99261',9,.88,true);
  this.mesh('torus',this.geo('torus',()=>G.torus(24,8)),w*.70,h*.45,.18,.1,.13,.032,'#9e8b59',9,.91);
  this.box(w*.5,.13,.13,w-.14,.13,.045,'#6c2c25',20,.92);
 });};
 P.v9StoneBeast=function(x,z,scale=1,kind='lion'){this.local(x,0,z,0,()=>{
  const c='#a5a69d';this.box(0,.32*scale,0,1.35*scale,.64*scale,1.65*scale,c,10,.18);this.box(0,.70*scale,0,1.53*scale,.17*scale,1.81*scale,'#b5b6a9',10,.2);
  const qilin=kind==='qilin';this.sphere(0,1.40*scale,-.07*scale,.43*scale,.65*scale,.47*scale,c,10,.6,true);
  for(const s of[-1,1]){this.beam([s*.28*scale,.8*scale,.46*scale],[s*.25*scale,1.55*scale,.18*scale],.12*scale,c,10,.6);this.sphere(s*.28*scale,.89*scale,.53*scale,.17*scale,.09*scale,.25*scale,c,10,.65,true);}
  this.sphere(0,2.02*scale,.19*scale,.38*scale,.37*scale,.37*scale,c,10,.65,true);this.sphere(0,1.92*scale,.50*scale,.24*scale,.16*scale,.19*scale,c,10,.67,true);
  for(const s of[-1,1]){this.sphere(s*.17*scale,2.1*scale,.49*scale,.048*scale,.048*scale,.028*scale,'#6c746d',10,.7,true);this.sphere(s*.35*scale,2.16*scale,.11*scale,.11*scale,.15*scale,.10*scale,c,10,.7,true);}
  if(qilin)this.beam([0,2.24*scale,.15*scale],[.12*scale,2.7*scale,-.05*scale],.055*scale,c,10,.74);
  else for(let i=0;i<17;i++){let a=i/17*Math.PI*2;this.sphere(Math.sin(a)*.37*scale,2.04*scale+Math.cos(a)*.35*scale,-.01*scale,.092*scale,.095*scale,.095*scale,'#959c91',10,.68,true);}
 });};
 P.historicWestGate=function(p,w=25.5,d=7.8){
  this.noPlant(0,2,w+18,d+12);this.box(0,.16,0,w+2,.25,d+2,'#b8b9ac',10,.0);
  const doorCenters=[-5.25,0,5.25],gap=4.2;
  for(const x of[-8.05,-2.62,2.62,8.05]){this.cyl(x,.3,d/2-.08,.22,4.98,C.red,16,1,20,.9);this.v9Bracket(x,5.28,d/2-.18,.85);}
  for(const s of[-1,1]){
   this.box(s*10.4,2.66,0,4.15,4.85,d,C.wall,24,.5);this.solid(s*10.4,0,4.15,d);
   this.v9Lattice(s*10.4,3.05,d/2+.05,3.4,3.38,0,true);
   this.box(s*10.4,.79,d/2+.03,4.1,1.05,.25,C.stone,10,.6);
   this.box(s*12.7,2.7,0,.55,4.95,d+.25,C.wall,24,.5);
   this.box(s*16.5,1.77,-.4,6.5,3.2,.60,C.wall,24,.45);this.solid(s*16.5,-.4,6.5,.60);this.v9Roof(s*16.5,3.45,-.4,6.9,1.7,.65,'gable',1.8);
   this.westGateLion(s*9.6,d/2+2.4,1);
  }
  for(const x of doorCenters){
   this.box(x,4.74,0,gap+.9,.86,d,C.red,20,1.1);
   for(const s of[-1,1]){this.box(x+s*(gap/2+.19),2.44,0,.32,4.25,d-.3,C.red,20,.75);this.solid(x+s*(gap/2+.19),0,.32,d-.3);}
   const angle=x===0?Math.PI*.43:Math.PI*.12,hingeZ=d/2-.48;
   this.westGateDoor(x-gap/2,.31,hingeZ,gap/2-.045,4,1,angle);
   this.westGateDoor(x+gap/2,.31,hingeZ,gap/2-.045,4,-1,-angle);
   for(const side of[-1,1]){this.box(x+side*(gap/2+.11),.45,hingeZ+.16,.43,.43,.67,C.stone,10,.6);this.cyl(x+side*(gap/2+.11),.30,hingeZ-.20,.23,.20,C.stone,20,1,10,.6);}
  }
  this.v9PaintedBeam(0,5.33,d/2+.13,w+.15,.96);this.v9PaintedBeam(0,5.33,-d/2-.13,w+.15,.96);
  this.v9Roof(0,6.13,0,w+2.3,d+3.0,1.72,'hipgable');
  this.box(0,4.82,d/2+.22,4.44,1.16,.21,'#c6c7b4',10,1.35);
  this.sign('北京大学',0,4.82,d/2+.344,4.25,1.00,0,true);
 };
 P.historicOffice=function(p,w=59,d=23){
  this.noPlant(0,2,w+8,d+20);this.solid(0,0,w,d);
  const base=1.75,body=10.8;this.box(0,.65,0,w+2,1.3,d+2,C.stone,10,.15);this.box(0,1.48,0,w+2.3,.32,d+2.3,'#c1c0b2',10,.25);
  this.box(0,base+body/2,0,w,body,d,C.wall,24,.5);
  const facade=d/2+.06,bay=(w-12)/9;
  for(let i=-4;i<=4;i++){let x=i*bay;this.v9box('v9-office-bay-panel',x,base+body/2,facade,bay-.38,body-.55,.16,'#472f29',20,.7);
   this.v9Lattice(x,base+2.65,facade+.16,bay-.65,4.30,0,i%2===0);
   this.v9Lattice(x,base+8.03,facade+.16,bay-.65,3.82,0,false);
   this.box(x,base+5.4,facade+.27,bay-.32,.83,.23,C.wall,24,.82);
   for(let q of[-1,0,1]){this.box(x+q*bay*.24,base+5.41,facade+.415,bay*.19,.50,.03,'#babfb2',10,.84);this.box(x+q*bay*.24,base+5.41,facade+.44,bay*.14,.35,.025,'#d1d1c4',10,.85);}
  }
  for(let i=-5;i<=5;i++){let x=i*bay+bay/2;if(Math.abs(x)>w*.44)continue;this.cyl(x,base,facade+.32,.245,10.3,C.red,20,1,20,1.05);this.v9Bracket(x,12.40,facade+.31,1.17);}
  for(const side of[-1,1])this.local(side*(w/2+.05),0,0,side*Math.PI/2,()=>{for(const zz of[-6,0,6])for(const yy of[4.4,9.8])this.v9Lattice(zz,yy,0,3.8,3.3,0,false);});
  this.heritageDoor(0,base,facade+.41,4.6,4.1,0,C.red);
  this.box(0,6.97,facade+1.13,7.6,.35,3.05,C.stone,10,1.05);
  this.v9PaintedBeam(0,6.75,facade+2.7,7.6,.72);
  for(const xx of[-3.25,-1.65,0,1.65,3.25])this.v9Bracket(xx,6.03,facade+2.20,.7);
  for(const xx of[-3.3,3.3])this.cyl(xx,base,facade+2.1,.18,4.86,C.red,16,1,20,1.05);
  this.v9PaintedBeam(0,12.1,facade+.44,w-9,1.0);
  for(const s of[-1,1])this.v9Roof(s*(w/2-5.6),11.88,0,14.0,d+3.1,3.65,'hip',1.9);
  this.v9Roof(0,13.19,0,w-13,d+5.05,4.78,'hipgable',2.3);
  for(let i=0;i<9;i++){let yy=.12+i*.18,zz=facade+8.1-i*.58;for(const s of[-1,1])this.box(s*3.6,yy,zz,4.4,.24,1.04,C.stone,10,.2);}
  const ramp=this.geo('v9-office-danbi',()=>{let q=new G.Geometry();q.quad([-1.30,.15,0],[1.30,.15,0],[1.30,1.68,-5.7],[-1.30,1.68,-5.7]);return q});this.mesh('v9-office-danbi',ramp,0,0,facade+8.48,1,1,1,'#8f958b',10,.22);
  for(let i=0;i<18;i++){let t=i/17;this.local(0,.20+t*1.50,facade+8.40-t*5.7,0,()=>{this.beam([-.88+Math.sin(t*18)*.10,0,0],[.88-Math.cos(t*16)*.12,0,-.08],.028,'#b1b5a9',10,.23);});}
  for(const s of[-1,1]){this.v9StoneBeast(s*12.2,facade+5.5,1.13,'qilin');this.box(s*12.2,.30,facade+5.5,3.8,.6,3.0,'#b2b5a8',10,.12);}
 };
 P.alumniBridge=function(p,w=27,d=8.2){
  this.noPlant(0,0,w+2,d+4);const spacing=6.7,rad=2.86,spring=.31,rise=1.58,deck=2.22;
  const key='v9-bridge-arch',geo=this.geo(key,()=>{let q=new G.Geometry();for(let i=0;i<32;i++){let a=i*Math.PI/32,b=(i+1)*Math.PI/32,pt=(t,z)=>[-Math.cos(t),Math.sin(t),z];for(let s of[-1,1]){let A=pt(a,s*.5),B=pt(b,s*.5);if(s>0)q.quad(A,B,[B[0],1.26,s*.5],[A[0],1.26,s*.5]);else q.quad(B,A,[A[0],1.26,s*.5],[B[0],1.26,s*.5]);}q.quad(pt(a,-.5),pt(a,.5),pt(b,.5),pt(b,-.5));}return q});
  for(const x of[-spacing,0,spacing]){this.mesh(key,geo,x,spring,0,rad,rise,d,C.stone,10,.5);
   for(const s of[-1,1])for(let k=0;k<17;k++){let a=(k+.05)/17*Math.PI,b=(k+.95)/17*Math.PI;this.beam([x-Math.cos(a)*(rad+.085),spring+Math.sin(a)*(rise+.07),s*(d/2+.015)],[x-Math.cos(b)*(rad+.085),spring+Math.sin(b)*(rise+.07),s*(d/2+.015)],.059,'#b9baaf',10,.54);}}
  for(let x of[-spacing*1.5,-spacing*.5,spacing*.5,spacing*1.5]){this.box(x,1.01,0,.98,2.0,d,C.stone,10,.4);this.solid(x,0,.98,d);}
  this.box(0,deck,0,21.1,.22,d+.35,'#bdc0b2',10,.65);
  for(const s of[-1,1]){const key='v9-bridge-slope-'+s,geom=this.geo(key,()=>{const A=[s*w/2,.24,-(d+.35)/2],B=[s*10.5,2.22,-(d+.35)/2],C=[s*10.5,2.22,(d+.35)/2],E=[s*w/2,.24,(d+.35)/2];return s>0?new G.Geometry().quad(A,B,C,E):new G.Geometry().quad(E,C,B,A)});this.mesh(key,geom,0,0,0,1,1,1,'#b2b8aa',21,.2);}
  for(const side of[-1,1]){
   for(let x=-10;x<=10.01;x+=2){this.box(x,deck+.81,side*(d/2+.22),.26,1.65,.30,C.stone,10,.9);this.sphere(x,deck+1.70,side*(d/2+.22),.22,.22,.22,'#b5b9ad',10,.92,true);}
   for(let x=-9;x<10;x+=2){this.box(x,deck+.24,side*(d/2+.22),1.76,.30,.22,C.stone,10,.85);this.box(x,deck+1.42,side*(d/2+.22),1.76,.14,.28,C.stone,10,.90);for(const a of[-.58,0,.58])this.box(x+a,deck+.85,side*(d/2+.22),.10,1.05,.18,'#b4b8aa',10,.9);}
   for(const s of[-1,1])this.beam([s*10.5,deck+1.45,side*(d/2+.22)],[s*w/2,1.1,side*(d/2+.22)],.12,C.stone,10,.85);
  }
 };
 P.historicHuabiao=function(p){
  this.noPlant(0,0,8,42);for(let n=0;n<2;n++)this.local(0,0,(n?1:-1)*18,0,()=>{
   const r=p.detailModel.shaftRadii[n],c='#babfb3';this.solid(0,0,3,3);
   for(let k=0;k<4;k++)this.cyl(0,k*.31,0,1.43-k*.17,.31,c,8,1,10,.15+k*.04);
   this.cyl(0,1.24,0,r,5.66,c,32,.94,10,.7);
   for(let i=0;i<90;i++){let a=i*.26,yy=1.38+i*.058;this.sphere(Math.cos(a)*(r+.02),yy,Math.sin(a)*(r+.02),.081,.062,.081,'#a7b0a4',10,.76,true);}
   const key='v9-huabiao-cloud',cloud=this.geo(key,()=>{let a=new G.Geometry();let pts=[[-1.45,0],[-1.35,.18],[-1.0,.19],[-1.15,.35],[-.94,.51],[-.73,.42],[-.52,.60],[-.28,.49],[0,.58],[.28,.49],[.52,.60],[.73,.42],[.94,.51],[1.15,.35],[1,.19],[1.35,.18],[1.45,0]];for(let i=1;i<pts.length-1;i++)a.tri([pts[0][0],pts[0][1],.06],[pts[i][0],pts[i][1],.06],[pts[i+1][0],pts[i+1][1],.06]);for(let i=0;i<pts.length;i++){let q=pts[i],t=pts[(i+1)%pts.length];a.quad([q[0],q[1],-.06],[t[0],t[1],-.06],[t[0],t[1],.06],[q[0],q[1],.06]);}return a;});this.mesh(key,cloud,0,6.16,0,1,1,1,c,10,1.1,Math.PI/2);
   this.cyl(0,6.83,0,r+.26,.17,c,24,1,10,1.25);this.cyl(0,7.0,0,.43,.18,c,16,1,10,1.3);
   this.sphere(0,7.46,0,.25,.29,.33,c,10,1.35,true);this.sphere(0,7.73,.15,.19,.22,.22,c,10,1.4,true);for(const s of[-1,1])this.beam([s*.16,7.15,.17],[s*.14,7.50,.13],.056,c,10,1.35);
  });};
 P.v9TigerWall=function(x,z,w,h=1.6,r=0){this.local(x,0,z,r,()=>{
  this.box(0,h/2+.2,0,w,h,.43,'#92998c',18,.45);this.solid(0,0,w,.43);
  const k='v9-tiger-stone',stone=this.geo(k,()=>G.sphere(9,5,.045));
  for(let row=0;row<4;row++)for(let i=0;i<Math.ceil(w/.61);i++){let xx=-w/2+.31+i*.61+(row%2)*.21;if(xx>w/2-.18)continue;let a=Math.sin((i+1)*12.31+row*9.17),col=['#b3b4a8','#939e93','#a8a591','#b8b9aa'][(i+row)%4];for(const side of[-1,1])this.mesh(k,stone,xx,.32+row*(h-.2)/4,side*.222,.26+a*.02,h*.11,.072,col,10,.51);}
  this.box(0,h+.26,0,w+.10,.15,.58,'#737e73',10,.54);
 });};
 P.historicJingyuan=function(p,w=35,d=39){
  this.noPlant(0,0,w+4,d+4);this.box(0,.065,0,w,.09,d,'#b6b1a1',21,.02);const back=-d/2+5.2,bw=w-1.8,depth=9.6;
  this.local(0,0,back,0,()=>{
   this.solid(0,0,bw,depth);this.box(0,.41,0,bw+1,.8,depth+.8,C.stone,10,.17);this.box(0,4.75,0,bw,8.3,depth,C.wall,24,.5);
   for(const s of[-1,1])for(let i=-3;i<=3;i++){let xx=i*(bw/7.9),zz=s*(depth/2+.05);this.local(xx,0,zz,s===1?0:Math.PI,()=>{this.v9Lattice(0,2.77,0,bw/9.5,2.66,0,false);this.v9Lattice(0,6.48,0,bw/9.5,2.64,0,false);});}
   for(const s of[-1,1]){this.box(0,4.56,s*(depth/2+.20),bw,.27,.27,C.wall,24,.8);this.v9PaintedBeam(0,8.72,s*(depth/2+.14),bw,.43);}
   for(const i of[-3.5,-2.5,-1.5,-.5,.5,1.5,2.5,3.5])this.box(i*(bw/7.9),4.79,depth/2+.24,.13,8.0,.17,C.red,20,.9);
   this.heritageDoor(0,.82,depth/2+.29,1.8,2.7,0,C.red);this.v9Roof(0,9.20,0,bw+2.65,depth+3.25,3.1,'hipgable');
  });
  for(const s of[-1,1])this.local(s*(w/2-2.9),0,1.8,s===1?-Math.PI/2:Math.PI/2,()=>{
   const sw=16,sd=4.5;this.solid(0,0,sw,sd);this.box(0,.30,0,sw+.6,.6,sd+.6,C.stone,10,.18);this.box(0,2.5,0,sw,4.0,sd,C.wall,24,.5);for(let i=-2;i<=2;i++)this.v9Lattice(i*2.9,2.6,sd/2+.05,2.0,2.2,0,true);this.v9Roof(0,4.63,0,sw+1.6,sd+1.6,1.8,'gable',1.9);
  });
  const front=d/2-.85,gap=2.9,wing=(w-gap)/2;
  for(const s of[-1,1]){this.v9TigerWall(s*(gap/2+wing/2),front,wing,1.5);this.v9TigerWall(s*(w/2-.23),d*.08,d*.76,1.5,Math.PI/2);this.box(s*(gap/2+.20),1.99,front,.45,3.6,.78,C.wall,24,.65);this.cyl(s*(gap/2-.04),.3,front+.37,.12,2.97,C.red,16,1,20,.85);}
  this.box(0,3.48,front,gap+.9,.50,1.11,C.red,20,1.0);this.v9Roof(0,3.91,front,gap+2.0,2.26,1.00,'gable',1.8);
  this.local(-gap/2,.25,front-.18,Math.PI*.44,()=>this.heritageDoor(.67,0,0,1.25,2.85,0,C.red));
  this.sign(p.name,0,3.45,front+.59,1.7,.46,0,true);
  this.box(0,.14,2.8,w*.56,.11,d*.39,'#718562',0,.01);this.box(0,.235,(front+back+depth/2)/2,1.55,.07,front-(back+depth/2)+.3,'#bcb9a5',21,.1);
  this.box(0,.20,front+1.2,3.6,.17,3.2,'#b4b3a1',21,.08);
  const tz=7.3,tw=10.4;for(const sx of[-tw/2,tw/2])for(const zz of[tz-1.45,tz+1.45]){this.box(sx,1.55,zz,.15,2.9,.15,'#6b6550',20,.85);this.box(sx,2.9,tz,.17,.19,3.6,'#756f56',20,.9);}
  for(let xx=-tw/2;xx<=tw/2;xx+=.57)this.box(xx,3.03,tz,.10,.12,3.5,'#7b735a',20,.94);
  for(let i=0;i<35;i++){const xx=-tw/2+(i*.783)%tw,zz=tz-1.4+(i*.619)%2.8;this.sphere(xx,3.15+Math.sin(i)*.09,zz,.42,.16,.34,i%3?'#658056':'#7d8c60',3,1.00,true);}
  if(p.id===18){for(let i=0;i<35;i++){let xx=w/2-.42,yy=.6+(i*.637)%2.5,zz=-3+(i*1.479)%10;this.sphere(xx,yy,zz,.17,.26,.38,'#526b48',3,.83,true);}}
 };
}

// --- 3. Legacy v16 Builders (ex legacy/districts-v16.js) ---
{
 const C={stone:'#b3b8b4',edge:'#d1d4ce',glass:'#527b89',frame:'#65767a'};
 P.v16box=function(k,x,y,z,w,h,d,c,mat=24,part=.8){this.mesh(k,this.geo(k,G.box),x,y,z,w,h,d,c,mat,part);};
 P.v16TowerFace=function(key,x,y,z,width,height,bays,rows,rotation=0){this.local(x,y,z,rotation,()=>{
  this.v16box('v16-wang-window',0,height/2,-.17,width,height,.11,C.glass,28,.8);
  const bw=width/bays,fh=height/rows;
  for(let i=0;i<=bays;i++){let xx=-width/2+i*bw;this.v16box(key+'-pier',xx,height/2,.12,.28,height,.58,C.stone,24,.84);}
  for(let j=0;j<=rows;j++){let yy=j*fh;this.v16box(key+'-spandrel',0,yy,.04,width+.1,.63,.48,C.stone,24,.85);if(j<rows)for(let i=0;i<bays;i++){
   let xx=-width/2+bw*(i+.5);this.v16box('v16-wang-sash',xx,yy+fh/2,-.02,.055,fh-.64,.13,C.frame,29,.88);
   this.v16box('v16-wang-sash',xx,yy+fh*.31,-.01,bw-.25,.045,.12,C.frame,29,.88);
   this.v16box('v16-wang-sill',xx,yy+.30,.23,bw-.22,.11,.33,'#c6cbc5',24,.91);}}
 });};
 P.wangKezhen=function(p,w,d){
  this.noPlant(0,0,w+6,d+6);this.solid(0,0,w*.94,d*.89);
  const podiumW=w*.94,podiumD=d*.89;
  this.v16box('v16-wang-podium-base',0,.40,0,podiumW+1,.8,podiumD+1,'#969e99',24,.08);
  this.v16box('v16-wang-podium-core',0,6.8,0,podiumW,12.5,podiumD,'#777f80',24,.5);
  for(const s of[-1,1]){this.v16TowerFace('v16-wang-podium',0,.95,s*(podiumD/2+.03),podiumW,11.6,17,3,s<0?PI:0);
   this.v16TowerFace('v16-wang-podium',s*(podiumW/2+.02),.95,0,podiumD,11.6,15,3,s*PI/2);}
  this.v16box('v16-wang-podium-eave',0,13.12,0,podiumW+2,.5,podiumD+2,C.edge,29,1.35);
  const towerZ=-4.0,base=13.45;
  const blocks=[{x:0,z:towerZ,w:26,d:29,h:58.8,n:15},{x:-18,z:towerZ+1,w:10,d:27,h:47.6,n:12},{x:18,z:towerZ-1,w:10,d:27,h:47.6,n:12}];
  for(const o of blocks){this.v16box('v16-wang-setback-core',o.x,base+o.h/2,o.z,o.w,o.h,o.d,'#6e797b',24,.6);
   for(const s of[-1,1]){this.v16TowerFace('v16-wang-tower',o.x,base,s*o.d/2+o.z,o.w,o.h,Math.round(o.w/2.7),o.n,s<0?PI:0);
    this.v16TowerFace('v16-wang-tower',o.x+s*o.w/2,base,o.z,o.d,o.h,10,o.n,s*PI/2);}
   this.v16box('v16-wang-shoulder-cap',o.x,base+o.h+.35,o.z,o.w+1.1,.55,o.d+1.1,C.edge,29,1.6);}
  for(const x of[-13.3,13.3])for(const s of[-1,1]){let z=towerZ+s*14.9;this.v16box('v16-wang-glass-ribbon',x,42.6,z,2.5,56.4,.13,'#628f9b',28,1.05);
   for(let j=0;j<=15;j++)this.v16box('v16-wang-ribbon-crossbar',x,14.4+j*3.72,z+s*.10,2.6,.095,.13,'#a9b9bb',29,1.08);
   for(const dx of[-1.3,0,1.3])this.v16box('v16-wang-ribbon-fin',x+dx,42.6,z+s*.18,.07,56.4,.30,'#bbc6c3',29,1.10);}
  this.v16box('v16-wang-clerestory',0,73.0,towerZ,26.3,1.1,29.3,'#54656c',28,1.7);
  this.v16box('v16-wang-crown',0,74.4,towerZ,34.8,.7,39.2,'#c8cfcb',29,2.0);
  this.v16box('v16-wang-crown',0,74.05,towerZ,35.8,.13,40.2,'#879796',29,1.96);
  for(let x=-16.5;x<=16.5;x+=1.25)this.v16box('v16-wang-crown-rib',x,73.65,towerZ,.15,.75,38.4,'#8d9b9b',29,1.93);
  for(const s of[-1,1])for(const x of[-10.5,10.5])this.beam([x,70.9,towerZ+s*14.5],[x,74,towerZ+s*18.1],.16,'#a2aeaa',29,1.90);
  this.v16box('v16-wang-roof-equipment',-3.4,76.1,towerZ-2,12.8,2.6,10.5,'#a6b0ab',24,2.1);
  this.econCaption('王克桢楼',0,69.1,towerZ+15.28,9.9,1.60,'v16-wang-sign','#343f42',1.12);
  for(let j=0;j<6;j++)this.v16box('v16-wang-step',0,.10+j*.15,podiumD/2+3.35-j*.47,12.5,.20,1.02,'#babeb6',24,.05);
  this.v16box('v16-wang-entry-canopy',0,4.45,podiumD/2+1.6,14,.34,5.0,'#839ba0',29,1.25);
  for(const x of[-5.6,5.6])this.v16box('v16-wang-entry-support',x,2.3,podiumD/2+3,.15,4.05,.15,'#909f9f',29,.98);
  for(const x of[-2.9,-.97,.97,2.9]){this.v16box('v16-wang-entry-door',x,2.30,podiumD/2+.36,1.85,3.1,.15,C.glass,28,.94);this.v16box('v16-wang-door-pull',x+.54,2.15,podiumD/2+.49,.055,.72,.10,'#d7dcd5',29,.97);}
 };
 P.qiuGymnasium=function(p,w,d){
  const A=w/2,B=d/2,H=20,inner=16;
  this.noPlant(0,0,w+6,d+6);this.solid(0,0,w-4,d-4);
  this.v16box('qiu26-base',0,.38,0,w-2,.7,d-2,'#b2b5ab',24,.12);
  this.v16box('qiu26-wall',0,H/2,0,w-4,H,d-4,'#b9b9ad',24,.55);
  const face=(width,x,z,r)=>this.local(x,0,z,r,()=>{
   const bays=9,bw=width/bays;
   for(let i=0;i<bays;i++){
    const x=-width/2+(i+.5)*bw;
    for(let j=0;j<3;j++)for(const dx of[-bw*.23,bw*.23]){
     this.v16box('qiu26-window',x+dx,3.25+j*5.25,.04,bw*.15,3.30,.12,'#607b7d',28,.70);
     for(let k=0;k<3;k++)this.v16box('qiu26-window-bar',x+dx,2.30+j*5.25+k*.96,.14,bw*.16,.06,.10,'#adb5af',37,.74);
    }
    for(let k=0;k<3;k++)this.v16box('qiu26-panel-joint',x-bw*.32+k*bw*.32,H/2,.02,.025,H,.03,'#8e9995',24,.59);
   }
   for(let i=0;i<=bays;i++)this.v16box('qiu26-pier',-width/2+i*bw,H/2,.42,.75,H,1.05,'#d1d4ca',24,.85);
   for(const y of[.5,5.4,10.6,15.8])this.v16box('qiu26-spandrel',0,y,.07,width,.42,.20,'#b4b7ac',24,.76);
   for(let j=0;j<6;j++)this.v16box('qiu26-eave-louver',0,18.0+j*.27,.55,width,.12,.40,'#606c69',37,1.2);
  });
  face(w-4,0,B-2,0);face(w-4,0,-B+2,PI);face(d-4,A-2,0,PI/2);face(d-4,-A+2,0,-PI/2);
  this.local(0,0,0,0,()=>{const A=w/2,B=d/2;
   const radius=a=>Math.min(A/Math.max(1e-9,Math.abs(Math.cos(a))),B/Math.max(1e-9,Math.abs(Math.sin(a))));
   const a0=Math.atan2(-B*.64,A);
   const ridge=t=>{const v=1-t;return[-inner*v*v*v-3*inner*v*v*t-3*A*.05*v*t*t+A*t*t*t,-3*B*.60*v*v*t-3*B*.64*v*t*t-B*.64*t*t*t];};
   const ridgeAngle=t=>{const p=ridge(t);return Math.atan2(p[1],p[0]);};
   const twist=t=>ridgeAngle(t)-a0;
   const fraction=t=>{const p=ridge(t),a=Math.atan2(p[1],p[0]);return(Math.hypot(...p)-inner)/(radius(a)-inner);};
   const radialSamples=Array.from({length:4097},(_,i)=>fraction(i/4096));
   const inverseFraction=u=>{let lo=0,hi=4096;while(hi-lo>1){const k=(lo+hi)>>1;if(radialSamples[k]<u)lo=k;else hi=k;}return(lo+(u-radialSamples[lo])/(radialSamples[hi]-radialSamples[lo]))/4096;};
   const pointCache=new Map();
   const point=(leaf,s,t)=>{
    const key=leaf+','+s+','+t;if(pointCache.has(key))return pointCache.get(key);
    const a=a0+leaf*PI+s*PI,angle=a+twist(t),r=inner+(radius(angle)-inner)*fraction(t);
    const q=[r*Math.cos(angle),20.6+4.6*Math.pow(1-t,1.4)+4.2*Math.pow(1-s,2)*(.64+.36*t),r*Math.sin(angle)];pointCache.set(key,q);return q;};
   const quad=(g,a,b,c,d)=>{if(M.cross(M.sub(b,a),M.sub(c,a))[1]<0)g.quad(d,c,b,a);else g.quad(a,b,c,d);};
   for(let leaf=0;leaf<2;leaf++){
    const key='qiu26-roof-'+leaf+'-'+w+'-'+d,g=this.geo(key,()=>{const g=new G.Geometry(),S=96,T=48,normals=new Map();
     const normal=(s,t)=>{const key=s+','+t;if(normals.has(key))return normals.get(key);const e=.0001,a=M.sub(point(leaf,Math.min(1,s+e),t),point(leaf,Math.max(0,s-e),t)),b=M.sub(point(leaf,s,Math.min(1,t+e)),point(leaf,s,Math.max(0,t-e)));let n=M.norm(M.cross(a,b));if(n[1]<0)n=M.mul(n,-1);normals.set(key,n);return n;};
     for(let j=0;j<T;j++)for(let i=0;i<S;i++){let uv=[[i/S,j/T],[(i+1)/S,j/T],[(i+1)/S,(j+1)/T],[i/S,(j+1)/T]],q=uv.map(v=>point(leaf,...v)),n=uv.map(v=>normal(...v));if(M.cross(M.sub(q[1],q[0]),M.sub(q[2],q[0]))[1]<0){q.reverse();n.reverse();uv.reverse();}const emit=(a,b,c)=>{if(M.cross(M.sub(q[b],q[a]),M.sub(q[c],q[a]))[1]<0)[b,c]=[c,b];g.tri(q[a],q[b],q[c],[uv[a],uv[b],uv[c]],[n[a],n[b],n[c]]);};if(M.cross(M.sub(q[2],q[0]),M.sub(q[3],q[0]))[1]<0){emit(0,1,3);emit(1,2,3);}else{emit(0,1,2);emit(0,2,3);}}return g;});
    this.mesh(key,g,0,0,0,1,1,1,'#aaaead',43,2);
    const crest=this.geo(key+'-crest',()=>{const g=new G.Geometry();for(let j=0;j<96;j++){let a=point(leaf,0,j/96),b=point(leaf,0,(j+1)/96),c=[b[0],b[1]-(2.688+1.512*(j+1)/96),b[2]],e=[a[0],a[1]-(2.688+1.512*j/96),a[2]];g.quad(a,b,c,e);}return g;});this.mesh(key+'-crest',crest,0,0,0,1,1,1,'#858e8e',24,2.04);
    const seams=this.geo(key+'-seams28',()=>{const g=new G.Geometry();g.detailWidth=.028;
     const sample=(x,z)=>{const rr=Math.hypot(x,z),theta=Math.atan2(z,x),u=(rr-inner)/(radius(theta)-inner),t=inverseFraction(u),an=theta-twist(t);if(u<0||u>1||t<.03)return null;
      let ang=an-a0;ang=(ang%TAU+TAU)%TAU;const l=ang>=PI?1:0,ss=(ang-l*PI)/PI;if(l!==leaf)return null;
      return [x,20.76+4.6*Math.pow(1-t,1.4)+4.2*(1-ss)*(1-ss)*(.64+.36*t),z];};
     for(let x=-A+.3;x<A;x+=.66)for(let z=-B;z<B-.8;z+=.85){const a=sample(x-.014,z),b=sample(x+.014,z),c=sample(x+.014,z+.84),d=sample(x-.014,z+.84);if(a&&b&&c&&d&&Math.abs(a[1]-d[1])<1.2)quad(g,a,b,c,d);}return g;});
    this.mesh(key+'-seams28',seams,0,0,0,1,1,1,'#a0a5a3',37,2.06);
    for(let j=0;j<64;j++){const a=point(leaf,j/64,1),b=point(leaf,(j+1)/64,1);this.beam(a,b,.19,'#c9cec4',37,2.1);}
   }
   this.cyl(0,23.6,0,15.85,1.1,'#a1aba8',96,1,37,2.2);
   for(let i=0;i<96;i++){const a=i/96*TAU;this.v16box('qiu26-drum-rib',Math.cos(a)*15.90,24.2,Math.sin(a)*15.90,.07,1.1,.07,'#d0d5ca',37,2.3);}
   const dr=15.4,rise=3.8,Y0=24.8,SR=(dr*dr+rise*rise)/(2*rise),cy=Y0+rise-SR,dp=(r,a)=>[r*Math.cos(a),cy+Math.sqrt(Math.max(0,SR*SR-r*r)),r*Math.sin(a)];
   const dome=this.geo('qiu26-dome',()=>{const g=new G.Geometry();for(let j=0;j<12;j++)for(let i=0;i<48;i++)quad(g,dp(j/12*dr,i/48*TAU),dp(j/12*dr,(i+1)/48*TAU),dp((j+1)/12*dr,(i+1)/48*TAU),dp((j+1)/12*dr,i/48*TAU));return g;});this.mesh('qiu26-dome',dome,0,0,0,1,1,1,'#a1b5ad',28,2.5);
   for(let j=1;j<=12;j++)for(let i=0;i<48;i++){const a=dp(j/12*dr,i/48*TAU),b=dp(j/12*dr,(i+1)/48*TAU);a[1]+=.06;b[1]+=.06;this.beam(a,b,.065,'#d2d7cc',37,2.6);if(i%2===0)this.beam(dp((j-1)/12*dr,i/48*TAU),a,.065,'#d2d7cc',37,2.6);}
  });
  this.local(0,0,-B+2.0,PI,()=>{
   const width=60,riser=.16,tread=.40,landing=1.35,top=40*riser,near=2.1;
   this.v16box('qiu36-entry-surround',0,11.4,.63,w*.74,16.6,1.35,'#b9bfbb',24,.8);
   this.v16box('qiu36-entry-glazing',0,top+2.4,1.36,width-2,4.8,.16,'#405d61',28,.9);
   for(let x=-width/2+1;x<=width/2-1;x+=2.6)this.v16box('qiu36-entry-mullion',x,top+2.4,1.49,.10,4.8,.14,'#becbc5',37,1);
   for(const y of[top+.3,top+2.5,top+4.65])this.v16box('qiu36-entry-transom',0,y,1.49,width-2,.10,.14,'#becbc5',37,1);
   this.v16box('qiu36-top-landing',0,top/2,near+.5,width,top,2.5,'#beb9ad',10,.1);
   for(let i=0;i<40;i++){const z=near+(40-i-.5)*tread+(i<20?landing:0),h=(i+1)*riser;this.v16box('qiu36-front-stair',0,h/2,z,width,h,tread+.025,'#beb9ad',10,.1);}
   this.v16box('qiu36-mid-landing',0,20*riser/2,near+20*tread+landing/2,width,20*riser,landing,'#beb9ad',10,.1);
   const rail=(x,z0,y0,z1,y1)=>{
    for(const dh of[.38,.68,1.0])this.beam([x,y0+dh,z0],[x,y1+dh,z1],.038,'#c1ccc6',37,1);
    const n=Math.ceil(Math.hypot(z1-z0,y1-y0)/1.6);for(let i=0;i<=n;i++){const t=i/n;this.box(x,y0+(y1-y0)*t+.5,z0+(z1-z0)*t,.07,1,.07,'#b9c6c0',37,1);}
   };
   for(const x of[-width/2,-width*.24,width*.24,width/2]){
    rail(x,near+40*tread+landing,.16,near+20*tread+landing,top/2);
    rail(x,near+20*tread+landing,top/2,near+20*tread,top/2);
    rail(x,near+20*tread,top/2,near,top);
   }
   this.v16box('qiu36-canopy-glass',0,11.85,3.1,width+1,.12,5.0,'#adc3bd',28,1.15);
   for(let x=-width/2;x<=width/2;x+=5){this.v16box('qiu36-canopy-rib',x,11.65,3.1,.15,.24,5.1,'#adbeb9',37,1.18);this.beam([x,14.7,.95],[x,11.8,5.2],.045,'#aebfba',37,1.2);}
   for(const z of[.7,3.0,5.5])this.v16box('qiu36-canopy-crossbar',0,11.71,z,width+1,.16,.13,'#afc0ba',37,1.2);
   this.v16box('qiu36-louver-shadow',0,17.7,1.4,w*.74,3.0,.15,'#344b53',20,1.22);
   for(let j=0;j<8;j++)this.v16box('qiu36-front-louver',0,16.5+j*.35,1.62,w*.74,.13,.38,'#667d84',37,1.24);
   const inscription=(text,y,width,height,font)=>{
    const key='qiu36-inscription-'+text;let uv=this.signs.get(key);
    this.ctx.font=font;const natural=this.ctx.measureText(text).width;
    if(!uv){const k=this.nSigns++,px=k%8*512,py=Math.floor(k/8)*128;
     this.ctx.clearRect(px,py,512,128);this.ctx.textAlign='center';this.ctx.textBaseline='middle';this.ctx.fillStyle='#dcc47a';
     this.ctx.fillText(text,px+256,py+64);uv=[px/4096,1-(py+128)/4096,.125,.03125];this.signs.set(key,uv);}
    const scale=Math.min(width/natural,height/(text.startsWith('Khoo')?28:48));
    this.mesh('plane',this.geo('plane',G.plane),0,y,1.89,512*scale,128*scale,1,'#ffffff',8,.85,0,uv);
   };
   inscription('邱德拔体育馆',18.1,17.5,2.25,'48px "Kaiti SC","STKaiti","KaiTi",serif');
   inscription('Khoo Teck Puat Sports Complex',16.65,15.5,.85,'bold 28px Arial,sans-serif');
  });
 };
 P.yanyuanTower=function(p,w,d){
  this.noPlant(0,0,w+4,d+4);this.solid(0,0,w,d);
  const h=p.h,coreW=w*.92,coreD=d*.68;
  this.v16box('yanyuan26-podium',0,4.5,0,w,9,d,'#bfc0b3',24,.4);
  this.v16box('yanyuan26-tower',0,9+(h-9)/2,-d*.06,coreW,h-9,coreD,'#c5c5b8',24,.6);
  for(const s of[-1,1])for(let j=0;j<12;j++){
   const y=10.7+j*(h-11)/12,z=-d*.06+s*(coreD/2+.04);
   this.v16box('yanyuan26-glass-band',0,y,z,coreW*.84,2.7,.16,'#5c737a',28,.8);
   this.v16box('yanyuan26-floor-band',0,y-1.60,z+s*.15,coreW+.30,.42,.55,'#dbdccf',24,1);
   for(let i=-10;i<=10;i++)this.v16box('yanyuan26-mullion',i*coreW*.038,y,z+s*.12,.085,2.8,.10,'#c8cec5',29,.9);
  }
  for(const s of[-1,1])for(let j=0;j<13;j++)for(let i=-2;i<=2;i++)this.v16box('yanyuan26-side-window',s*(coreW/2+.05),5.4+j*(h-8)/13,-d*.06+i*coreD*.16,.14,2.45,coreD*.095,'#657d82',28,.8);
  this.v16box('yanyuan26-cap',0,h+.42,-d*.06,coreW+.8,.65,coreD+1.0,'#d4d7cb',24,1.8);
  this.v16box('yanyuan26-roof-house',w*.21,h+2.4,-d*.02,w*.27,3.4,d*.29,'#a9b3aa',24,1.85);
  for(let i=-6;i<=6;i++)this.v16box('yanyuan26-podium-window',i*w*.065,4.1,d/2+.06,w*.050,5.5,.15,'#5f777d',28,.8);
  this.econCaption('燕园大厦',0,7.6,d/2+.25,13,1.45,'yanyuan26-sign','#454f49',1.1);
 };
 P.westFlank=function(p,w,d){
  this.noPlant(0,1,w+5,d+8);this.solid(0,0,w,d);this.v16box('v16-west-flank-base',0,.5,0,w+1.8,1,d+1.8,'#b1b1a5',24,.10);
  this.v16box('v16-west-flank-body',0,5.35,0,w,9.7,d,'#c9c7b9',24,.5);
  for(const s of[-1,1])this.local(0,0,s*(d/2+.04),s<0?PI:0,()=>{for(let i=-6;i<=6;i++)for(const yy of[3.17,7.52]){let x=i*(w-6)/13;this.v9Lattice(x,yy,.06,(w-9)/13,3.27,0,false);}for(let i=-6;i<=6;i++)this.v9Bracket(i*(w-6)/13,9.84,.2,.64);this.v9PaintedBeam(0,9.95,.3,w-2,.55);});
  for(const s of[-1,1])this.local(s*(w/2+.04),0,0,s*PI/2,()=>{for(let x of[-4.1,0,4.1])for(let y of[3.2,7.5])this.v9Lattice(x,y,0,2.35,3.2,0,false);});
  this.v9Roof(0,10.7,0,w+3.0,d+3.6,4.2,'hip',2.0);this.heritageDoor(0,1.0,d/2+.44,3.3,3.6,0,'#78382d');
  for(let j=0;j<5;j++)this.v16box('v16-west-flank-step',0,.16+j*.19,d/2+3.0-j*.49,7.0,.26,1.1,'#b9b8ab',24,.09);
  this.econCaption('外文楼',0,9.2,d/2+.6,2.8,.72,'v16-west-flank-name','#3f3932',1.1);
 };
 P.westArchive=function(p,w,d){
  this.noPlant(0,1,w+5,d+8);
  const fw=w*.90,fd=d*.92,strip=fd*.32,H=11.7;
  for(const s of[-1,1]){let z=s*(fd/2-strip/2);this.solid(0,z,fw,strip);this.v16box('v16-archive-long-wing',0,H/2+.55,z,fw,H,strip,'#cac8b9',24,.55);this.v9Roof(0,H+1,z,fw+2.2,strip+2.5,2.9,'hip',2);this.local(0,0,s*fd/2,s<0?PI:0,()=>{for(let i=-5;i<=5;i++)for(let j=0;j<3;j++)this.v9Lattice(i*fw/12,2.60+j*3.50,.08,fw/13,2.75,0,false);});}
  for(const s of[-1,1]){const ew=fw*.17,x=s*(fw/2-ew/2);this.solid(x,0,ew,fd-strip*2);this.v16box('v16-archive-end-wing',x,H/2+.55,0,ew,H,fd-strip*2,'#c9c7b9',24,.55);this.local(x,H+1,0,PI/2,()=>this.v9Roof(0,0,0,fd-strip*2+1.5,ew+1.6,2.5,'hip',2));}
  this.v16box('v16-archive-courtyard',0,.18,0,fw*.6,.16,fd*.31,'#adada1',26,.02);
  for(let j=0;j<5;j++)this.v16box('v16-archive-step',0,.13+j*.14,fd/2+2.5-j*.47,7.8,.25,1.0,'#b6b8ac',24,.05);
  this.heritageDoor(0,.65,fd/2+.34,3.6,3.65,0,'#723b30');this.econCaption('北京大学档案馆',0,8.65,fd/2+.45,8.9,.80,'v16-archive-name','#423e35',1.1);
 };
}

// --- 4. Architecture Adapter (ex architecture-adapter.js) ---
{
 const EPS=1e-6,geoBounds=new WeakMap();
 function frame(geometry,preferred=0){
  const rings=F.polygons(geometry).map(p=>p[0]),points=rings.flat(),candidates=[];
  for(const ring of rings)for(let i=1;i<ring.length;i++){
   const a=ring[i-1],b=ring[i];if(Math.hypot(b[0]-a[0],b[1]-a[1])<2)continue;
   for(let k=0;k<4;k++){
    const r=-Math.atan2(b[1]-a[1],b[0]-a[0])+k*PI/2,c=Math.cos(r),s=Math.sin(r),xs=points.map(p=>c*p[0]-s*p[1]),zs=points.map(p=>s*p[0]+c*p[1]),x0=Math.min(...xs),x1=Math.max(...xs),z0=Math.min(...zs),z1=Math.max(...zs),x=(x0+x1)/2,z=(z0+z1)/2;
    candidates.push({r,w:x1-x0,d:z1-z0,centre:[c*x+s*z,-s*x+c*z],area:(x1-x0)*(z1-z0),angle:Math.abs(Math.atan2(Math.sin(r-preferred),Math.cos(r-preferred)))});
   }
  }
  const area=Math.min(...candidates.map(x=>x.area));return candidates.filter(x=>x.area<area*1.025).sort((a,b)=>a.angle-b.angle)[0];
 }
 function frameAt(g,r){const pts=F.polygons(g).map(p=>p[0]).flat(),c=Math.cos(r),s=Math.sin(r),xs=pts.map(p=>c*p[0]-s*p[1]),zs=pts.map(p=>s*p[0]+c*p[1]),x0=Math.min(...xs),x1=Math.max(...xs),z0=Math.min(...zs),z1=Math.max(...zs),x=(x0+x1)/2,z=(z0+z1)/2;return{r,w:x1-x0,d:z1-z0,centre:[c*x+s*z,-s*x+c*z]};}
 function bounds(geo){if(geoBounds.has(geo))return geoBounds.get(geo);const a=[Infinity,Infinity,Infinity,-Infinity,-Infinity,-Infinity];for(let i=0;i<geo.v.length;i+=8)for(let j=0;j<3;j++){a[j]=Math.min(a[j],geo.v[i+j]);a[j+3]=Math.max(a[j+3],geo.v[i+j]);}geoBounds.set(geo,a);return a;}
 function transformedBounds(geo,m){const a=bounds(geo),out=[Infinity,Infinity,Infinity,-Infinity,-Infinity,-Infinity];for(const x of[a[0],a[3]])for(const y of[a[1],a[4]])for(const z of[a[2],a[5]]){const p=M.apply(m,[x,y,z,1]);for(let j=0;j<3;j++){out[j]=Math.min(out[j],p[j]);out[j+3]=Math.max(out[j+3],p[j]);}}return out;}
 function boundary(geometry){return F.polygons(geometry).flatMap(p=>p.flatMap(r=>r.slice(1).map((b,i)=>[r[i],b])));}
 function contains(p,g,edges,tol=.015){return F.inside(p,g)||edges.some(e=>F.distSegment(p,...e)<=tol);}
 function bboxInside(bb,g,edges){
  const x0=bb[0],z0=bb[2],x1=bb[3],z1=bb[5],corners=[[x0,z0],[x1,z0],[x1,z1],[x0,z1]];
  if(!corners.every(p=>contains(p,g,edges)))return false;
  for(const[a,b]of edges){const loX=Math.min(a[0],b[0]),hiX=Math.max(a[0],b[0]),loZ=Math.min(a[1],b[1]),hiZ=Math.max(a[1],b[1]);if(hiX<=x0+EPS||loX>=x1-EPS||hiZ<=z0+EPS||loZ>=z1-EPS)continue;
   let t0=0,t1=1;const dx=b[0]-a[0],dz=b[1]-a[1];for(const [p,q] of [[-dx,a[0]-x0],[dx,x1-a[0]],[-dz,a[1]-z0],[dz,z1-a[1]]]){if(Math.abs(p)<EPS){if(q<0){t0=2;break;}}else{const t=q/p;if(p<0)t0=Math.max(t0,t);else t1=Math.min(t1,t);}}
   if(t0<t1-EPS){const t=(t0+t1)/2,x=a[0]+dx*t,z=a[1]+dz*t;if(x>x0+EPS&&x<x1-EPS&&z>z0+EPS&&z<z1-EPS)return false;}
  }
  return true;
 }
 function clipTriangle(vertices,triangle){let out=vertices;const sign=F.area([...triangle,triangle[0]])>=0?1:-1;
  for(let i=0;i<3;i++){const a=triangle[i],b=triangle[(i+1)%3],side=v=>sign*((b[0]-a[0])*(v[2]-a[1])-(b[1]-a[1])*(v[0]-a[0]));const input=out;out=[];if(!input.length)break;
   for(let k=0;k<input.length;k++){const p=input[k],q=input[(k+1)%input.length],dp=side(p),dq=side(q),pin=dp>=-EPS,qin=dq>=-EPS;if(pin)out.push(p);if(pin!==qin){const t=dp/(dp-dq);out.push(p.map((v,j)=>v+(q[j]-v)*t));}}
  }
  return out;
 }
 function bakeClipped(geo,m,shape,groups,color,params,uv=[0,0,1,1]){
  const detailWidth=(geo.detailWidth||0)*Math.min(...[0,4,8].map(k=>Math.hypot(m[k],m[k+1],m[k+2])));
  const groupKey=color+'|'+params[0]+'|'+detailWidth,out=groups.get(groupKey)||{geo:new G.Geometry(),color,params};if(detailWidth)out.geo.detailWidth=detailWidth;groups.set(groupKey,out);
  const inv=M.inverse(m),normal=n=>M.norm([inv[0]*n[0]+inv[1]*n[1]+inv[2]*n[2],inv[4]*n[0]+inv[5]*n[1]+inv[6]*n[2],inv[8]*n[0]+inv[9]*n[1]+inv[10]*n[2]]);
  for(let i=0;i<geo.v.length;i+=24){const vs=[];for(let k=0;k<3;k++){const a=geo.v.slice(i+k*8,i+k*8+8),p=M.apply(m,[...a.slice(0,3),1]),n=normal(a.slice(3,6));vs.push([...p.slice(0,3),...n,uv[0]+a[6]*uv[2],uv[1]+a[7]*uv[3]]);}const bx=[Math.min(...vs.map(v=>v[0])),Math.min(...vs.map(v=>v[2])),Math.max(...vs.map(v=>v[0])),Math.max(...vs.map(v=>v[2]))];
   for(const part of shape){if(part.bb[2]<bx[0]-EPS||part.bb[0]>bx[2]+EPS||part.bb[3]<bx[1]-EPS||part.bb[1]>bx[3]+EPS)continue;const clipped=clipTriangle(vs,part.tri);for(let k=1;k<clipped.length-1;k++){const t=[clipped[0],clipped[k],clipped[k+1]],cross=M.cross(M.sub(t[1].slice(0,3),t[0].slice(0,3)),M.sub(t[2].slice(0,3),t[0].slice(0,3)));if(Math.hypot(...cross)<1e-7)continue;for(const v of t)out.geo.vertex(v.slice(0,3),M.norm(v.slice(3,6)),v.slice(6,8));}}
  }
 }
 function roofCutFaces(geo,m,g,edges,base,out){
  for(let i=0;i<geo.v.length;i+=24){
   const vs=[0,8,16].map(k=>M.apply(m,[geo.v[i+k],geo.v[i+k+1],geo.v[i+k+2],1]).slice(0,3));
   for(const [a,b]of edges){
    const dx=b[0]-a[0],dz=b[1]-a[1],ll=dx*dx+dz*dz;if(ll<EPS)continue;
    const side=p=>dx*(p[2]-a[1])-dz*(p[0]-a[0]),hits=[];
    for(let k=0;k<3;k++){const p=vs[k],q=vs[(k+1)%3],dp=side(p),dq=side(q);if(Math.abs(dp)<EPS)hits.push(p);if(dp*dq<-EPS*EPS){const t=dp/(dp-dq);hits.push(p.map((v,j)=>v+(q[j]-v)*t));}}
    const ts=hits.map(p=>({p,t:((p[0]-a[0])*dx+(p[2]-a[1])*dz)/ll})).sort((a,b)=>a.t-b.t);
    if(ts.length<2)continue;const lo=ts[0],hi=ts[ts.length-1],s=Math.max(0,lo.t),e=Math.min(1,hi.t);if(e-s<EPS)continue;
    const at=t=>[a[0]+dx*t,lo.p[1]+(hi.p[1]-lo.p[1])*(t-lo.t)/(hi.t-lo.t),a[1]+dz*t];
    const p=at(s),q=at(e);if(Math.max(p[1],q[1])<=base+EPS)continue;
    const len=Math.sqrt(ll),mx=(p[0]+q[0])/2,mz=(p[2]+q[2])/2;
    const points=[[p[0],base,p[2]],[q[0],base,q[2]],q,p];
    if(F.inside([mx-dz/len*.003,mz+dx/len*.003],g))points.reverse();
    out.quad(...points);
   }
  }
 }
 function render(b,f,method,source,options={}){
  const p=f.properties,g=f.geometry,records=[],add=b.e.add.bind(b.e),previous=[b.origin,b.rotation,b.id,b.anim],first=b.mapBuildings.length;
  b.e.add=(key,geo,m,color,params,uv)=>{if(![0,3,16].includes(params[0]))records.push({key,geo,m:new Float32Array(m),color,params:[...params],uv});};b.origin=[0,0,0];b.rotation=0;b.id=p.pickId;b.anim=0;
  const w=source.modelSize?.[0]||source.w*2.5,d=source.modelSize?.[1]||source.d*2.5;
  try{if(typeof method==='function')method(b,source,w,d);else b[method](source,w,d);}finally{b.e.add=add;[b.origin,b.rotation,b.id,b.anim]=previous;b.mapBuildings.length=first;}
  const bb=[Infinity,Infinity,Infinity,-Infinity,-Infinity,-Infinity];for(const rec of records){const q=transformedBounds(rec.geo,rec.m);if(q[4]<Math.min(4,Math.max(1.3,p.height*.08)))continue;for(let j=0;j<3;j++){bb[j]=Math.min(bb[j],q[j]);bb[j+3]=Math.max(bb[j+3],q[j+3]);}}
  const fr=options.frame||frame(g,source.r||0),sf=options.sourceFrame,sx=(fr.w-.15)/(sf?.w||bb[3]-bb[0]),sz=(fr.d-.15)/(sf?.d||bb[5]-bb[2]),sy=options.keepHeight?1:p.height/bb[4],cx=sf?sf.centre[0]:(bb[0]+bb[3])/2,cz=sf?sf.centre[1]:(bb[2]+bb[5])/2;
  const root=M.multiply(M.transform([fr.centre[0],0,fr.centre[1]],[sx,sy,sz],fr.r),M.transform([-cx,0,-cz],[1,1,1],0));
  const filterRoot=options.preserveLowHeightFilter?M.multiply(M.transform([fr.centre[0],0,fr.centre[1]],[sx,p.height/bb[4],sz],fr.r),M.transform([-cx,0,-cz],[1,1,1],0)):null;
  const edges=boundary(g),shape=F.polygons(g).flatMap(pg=>F.capTriangles(pg)).map(tri=>({tri,bb:[Math.min(...tri.map(p=>p[0])),Math.min(...tri.map(p=>p[1])),Math.max(...tri.map(p=>p[0])),Math.max(...tri.map(p=>p[1]))]})),groups=new Map(),roofCuts=new G.Geometry();let retained=0,clipped=0,dropped=0;
  for(const rec of records){const m=M.multiply(root,rec.m),q=transformedBounds(rec.geo,m);const filterTop=filterRoot?transformedBounds(rec.geo,M.multiply(filterRoot,rec.m))[4]:q[4];if(filterTop<.10&&!options.retainLowKeys?.includes(rec.key))continue;if(!options.preserveOuterParts&&(q[3]<p.bounds[0]||q[0]>p.bounds[2]||q[5]<p.bounds[1]||q[2]>p.bounds[3])){dropped++;continue;}
   if(options.preserveOuterParts||options.noClip||bboxInside(q,g,edges)){add('v30-'+rec.key,rec.geo,m,rec.color,[rec.params[0],p.pickId,0,rec.params[3]],rec.uv);retained++;}else{bakeClipped(rec.geo,m,shape,groups,rec.color,[rec.params[0],p.pickId,0,rec.params[3]],rec.uv);clipped++;if(options.roofCutBase!=null&&rec.key.startsWith('v19-roof-shell-'))roofCutFaces(rec.geo,m,g,edges,M.apply(root,[0,options.roofCutBase,0,1])[1],roofCuts);}
  }
  for(const[k,v]of groups)if(v.geo.v.length)add('v30-clipped-'+p.pickId+'-'+(options.name||source.id)+'-'+k,v.geo,M.identity(),v.color,v.params);
  if(roofCuts.v.length)add('v30-roof-cut-closure-'+p.pickId,roofCuts,M.identity(),'#e5e5dc',[24,p.pickId,0,2.25]);
  return{id:p.id,strategy:options.name||method,source:source.id,frame:fr,scale:[sx,sy,sz],retained,clipped,dropped};
 }
 Y.ArchitectureAdapter={frame,frameAt,render,clipTriangle,bboxInside};
}

// --- 5. Districts37: Zhihua & Nongyuan (ex districts-v37.js) ---
{
 const palette={wall:'#e5d6b7',pier:'#eee1c5',stone:'#c9c5b7',roof:'#9b9d93',glass:'#52666a',frame:'#65594e'};
 function box(b,key,x,y,z,w,h,d,col=palette.wall,mat=24){b.mesh('v37-'+key,b.geo('box',G.box),x,y,z,w,h,d,col,mat);}
 function window(b,x,y,z,w,h,r=0,{frame=palette.frame,glass=palette.glass,vertical=2,horizontal=1}={}){
  b.local(x,y,z,r,()=>{
   box(b,'window-recess',0,0,-.045,w+.12,h+.12,.16,'#514f47');
   box(b,'window-glass',0,0,.045,w-.13,h-.13,.07,glass,28);
   for(const q of[-1,1]){box(b,'window-jamb',q*(w/2-.035),0,.13,.07,h,.14,frame,29);box(b,'window-head',0,q*(h/2-.035),.13,w,.07,.14,frame,29);}
   for(let k=1;k<vertical;k++)box(b,'window-mullion',-w/2+w*k/vertical,0,.14,.055,h-.07,.14,frame,29);
   for(let k=1;k<=horizontal;k++)box(b,'window-transom',0,-h/2+h*k/(horizontal+1),.14,w-.07,.05,.13,frame,29);
  });
 }
 function flatBlock(b,key,x0,z0,x1,z1,h,{tone=palette.wall,parapet=.5,base=.15,wall=true}={}){
  const x=(x0+x1)/2,z=(z0+z1)/2,w=x1-x0,d=z1-z0;
  if(wall)box(b,key+'-wall',x,(h+base)/2,z,w,h-base,d,tone);
  box(b,key+'-roof',x,h-.08,z,w-.08,.15,d-.08,palette.roof);
  for(const side of[-1,1]){box(b,key+'-parapet-x',x+side*(w/2-.11),h+parapet/2-.12,z,.22,parapet,d,tone);box(b,key+'-parapet-z',x,h+parapet/2-.12,z+side*(d/2-.11),w,parapet,.22,tone);}
 }
 function facade(b,x,z,r,width,h,floors,bays,{piers=true,first=2.0,fh=4.0,windowW,windowH=1.65,skip}={}){
  b.local(x,0,z,r,()=>{
   for(let i=0;i<bays;i++){const xx=-width/2+(i+.5)*width/bays;
    for(let f=0;f<floors;f++){if(skip?.(i,f))continue;window(b,xx,first+f*fh,.04,windowW||width/bays*.62,windowH,0,{vertical:3,horizontal:1});}
   }
   if(piers)for(let i=0;i<=bays;i++)box(b,'zhihua-pilaster',-width/2+i*width/bays,h/2,.28,.38,h,.65,palette.pier);
   if(piers)box(b,'zhihua-lintel',0,h-.42,.25,width+.35,.78,.66,palette.pier);
   for(let i=1;i<Math.ceil(width/.7);i++)box(b,'zhihua-panel-joint',-width/2+i*.7,h/2,.012,.012,h-.8,.014,'#cfc1a6');
  });
 }
 function verticalLetters(b,text,x,y,z,r=0,size=1.0){for(const [i,ch]of [...text].entries())b.lettering(ch,x,y-i*size*1.22,z,size,size,r,'#858577');}
 function stairs(b,key,x,z,width,run,top,r=0,{n=24,solidRail=false,solidRailSide=null}={}){
  b.local(x,0,z,r,()=>{
   for(let i=0;i<n;i++){const y=top*(i+1)/n,zz=run/2-(i+.5)*run/n;box(b,key+'-tread',0,y/2,zz,width,y,run/n+.014,palette.stone);}
   for(const side of[-1,1]){
    if(solidRail&&(solidRailSide===null||solidRailSide===side)){
     const gg=b.geo(key+'-solid-cheek-'+side,()=>{const g=new G.Geometry(),x=side*(width/2+.10),d=.17;const profile=[[run/2,0],[run/2,1.05],[-run/2,top+1.05],[-run/2,0]];
      for(const offset of[-d,d])g.quad([x+offset,profile[0][1],profile[0][0]],[x+offset,profile[1][1],profile[1][0]],[x+offset,profile[2][1],profile[2][0]],[x+offset,profile[3][1],profile[3][0]]);
      g.quad([x-d,1.05,run/2],[x+d,1.05,run/2],[x+d,top+1.05,-run/2],[x-d,top+1.05,-run/2]);
      for(const [z,h]of[[run/2,1.05],[-run/2,top+1.05]])g.quad([x-d,0,z],[x+d,0,z],[x+d,h,z],[x-d,h,z]);
      g.quad([x-d,0,run/2],[x-d,0,-run/2],[x+d,0,-run/2],[x+d,0,run/2]);return g;});
     b.mesh(key+'-solid-cheek-'+side,gg,0,0,0,1,1,1,palette.wall,24);
    }else{
     for(const dy of[.45,.95])b.beam([side*width/2,dy,run/2],[side*width/2,top+dy,-run/2],.035,'#b6bfb7',29);
     for(let i=0;i<=8;i++)box(b,key+'-rail-post',side*width/2,top*i/8+.5,run/2-run*i/8,.06,1,.06,'#aebbb2',29);
    }
   }
  });
 }
 const zhihuaParts=[
  {key:'north-range',rect:[-23.2,-36.6,19.5,-21.7],h:16.45},
  {key:'north-west-end',rect:[-38.25,-34.5,-23.2,-23.45],h:16.45},
  {key:'north-east-end',rect:[19.5,-34.15,34.55,-24.4],h:16.45},
  {key:'west-north-link',rect:[-28.25,-23.45,-21.05,-15.45],h:16.45},
  {key:'west-main',rect:[-29.5,-15.45,-21.05,12.9],h:20.28},
  {key:'west-south-link',rect:[-28.15,12.9,-20.2,22.55],h:16.45},
  {key:'south-range',rect:[-24.1,21.02,24.2,36.36],h:16.45},
  {key:'south-west-end',rect:[-38.35,22.65,-24.1,34.75],h:16.45},
  {key:'south-east-end',rect:[24.2,20.95,38.3,33.55],h:16.45},
  {key:'auditorium',rect:[-21.05,-14.05,6.78,10.2],h:8.7},
  {key:'east-foyer',rect:[6.78,-17.65,25.55,11.75],h:8.6}
 ];
 function zhihua(b){
  for(const p of zhihuaParts)flatBlock(b,'zhihua-'+p.key,...p.rect,p.h,{parapet:p.key==='west-main'?.5:.4});
  for(const [z,r,w,x]of[[-36.68,PI,42.7,-1.85],[-21.60,0,41.35,-.38],[36.48,0,48.3,.05],[20.91,PI,44.3,1.95]])facade(b,x,z,r,w,16.45,4,10,{first:2,fh:3.9,windowH:1.6});
  for(const [x,z,w]of[[-30.7,-34.59,15],[-30.9,34.85,14.4],[26.95,-34.24,15],[31.15,33.66,14.3]])facade(b,x,z,z<0?PI:0,w,16.45,4,3,{first:2,fh:3.9,windowH:1.6});
  for(const [x,z,d]of[[-38.35,-28.95,11.05],[-38.45,28.7,12.1]])facade(b,x,z,-PI/2,d,16.45,4,2,{first:2,fh:3.9,windowH:1.6,piers:false});
  b.local(-29.58,0,-1.275,-PI/2,()=>{
   facade(b,0,0,0,28.35,20.65,4,7,{first:6.0,fh:3.9,windowW:3.0,windowH:1.75});
   for(let i=0;i<7;i++)window(b,-12.15+i*4.05,2.25,.15,3.55,3.6,0,{vertical:2,horizontal:1});
   box(b,'zhihua-west-canopy',0,4.28,1.55,30.0,.30,3.7,'#d6cfbb');
   for(const x of[-12.1,-8.05,-4,0,4,8.05,12.1])box(b,'zhihua-west-entry-column',x,2.05,2.68,.28,4.1,.34,palette.pier);
   for(let i=0;i<5;i++)box(b,'zhihua-west-stair',0,.09*(i+1),3.75-i*.3,10,.18*(i+1),.34,palette.stone);
  });
  facade(b,-20.95,-1.275,PI/2,28.35,20.28,4,7,{first:6,fh:3.9,windowW:2.8,windowH:1.75,piers:false});
  for(const [z,d]of[[-19.45,8.0],[17.73,9.65]])facade(b,-28.32,z,-PI/2,d,16.45,4,1,{first:2,fh:3.9,windowW:1.65,piers:false});
  b.local(-28.37,0,-20.0,-PI/2,()=>verticalLetters(b,'智华楼',1.7,13.0,.12,0,1.0));
  b.local(-38.43,0,28.7,-PI/2,()=>verticalLetters(b,'数学科学学院',-3.7,14.2,.12,0,.68));
  b.local(25.66,0,-2.95,PI/2,()=>{
   for(let i=0;i<9;i++){const x=-13.1+i*3.275;window(b,x,4.35,.08,i%3===1?1.7:1.4,7.25,0,{vertical:2,horizontal:2});}
   for(let i=0;i<=9;i++)box(b,'zhihua-east-hall-pier',-14.7+i*3.27,4.45,.23,.46,8.6,.48,'#eee9da');
   box(b,'zhihua-east-hall-lintel',0,8.37,.20,29.45,.55,.55,'#eee9da');
   box(b,'zhihua-east-hall-floorband',0,4.40,.12,29.4,.24,.30,'#ded8c8');
  });
  const vault=b.geo('zhihua37-auditorium-vault',()=>{const g=new G.Geometry();for(let i=0;i<48;i++){const z=-14.05+24.25*i/48,zz=-14.05+24.25*(i+1)/48,y=q=>8.77+1.65*Math.sin((q+14.05)/24.25*PI);g.quad([-20.8,y(z),z],[6.6,y(z),z],[6.6,y(zz),zz],[-20.8,y(zz),zz]);}return g;});
  b.mesh('zhihua37-auditorium-vault',vault,0,0,0,1,1,1,'#a8aca1',24);
  for(const [x,z,dir]of[[36.12,-29.25,1],[39.88,27.15,-1]]){
   stairs(b,'zhihua37-escape-'+dir,x,z,2.7,8.2,3.75,dir<0?PI:0,{n:23,solidRail:true});
   b.local(x,3.75,z,0,()=>stairs(b,'zhihua37-escape-upper-'+dir,0,0,2.7,8.2,3.75,dir<0?0:PI,{n:23,solidRail:true}));
   box(b,'zhihua-east-stair-landing',x,3.6,z-dir*4.65,3.2,.3,1.2,palette.wall);
  }
  b.local(34.69,0,-29.2,PI/2,()=>verticalLetters(b,'智华楼',2.4,14.5,.12,0,.9));
  for(const p of zhihuaParts){const [x0,z0,x1,z1]=p.rect;box(b,'zhihua-plinth',(x0+x1)/2,.24,(z0+z1)/2,x1-x0+.1,.28,z1-z0+.1,'#b7b7a8');}
  return{parts:zhihuaParts.length,westFloors:5,wingFloors:4,eastHallFloors:2,independentStairs:2};
 }
 const nongForecourt={base:.12,top:.825,left:-23.6,right:3.85,front:-49.9,back:-39,rampOuter:-25.3,rampStart:-47.7,rampEnd:-39,landingEnd:-37.2};
 const nongNorthEntry={x:-14.25,w:4.2,base:nongForecourt.top,h:3.75,front:-39.78,rear:-35.8,curtainH:2.72};
 function nongNorthForecourt(b){
  const C=nongForecourt,tone='#b8b7ab',height=C.top-C.base,mid=(C.base+C.top)/2,width=C.right-C.left;
  box(b,'nong-forecourt-platform',(C.left+C.right)/2,mid,(C.front+C.back)/2,width,height,C.back-C.front,tone);
  for(let i=1;i<=5;i++){
   const y=C.base+height*i/5,z=C.front-1.65+(i-.5)*.33;
   box(b,'nong-forecourt-step',(C.left+C.right)/2,(C.base+y)/2,z,width,y-C.base,.33,tone);
   box(b,'nong-forecourt-nosing',(C.left+C.right)/2,y-.012,z-.145,width,.024,.04,'#d0cec1');
  }
  const rw=C.left-C.rampOuter,rx=(C.left+C.rampOuter)/2;
  box(b,'nong-ramp-upper-landing',rx,mid,(C.front+C.rampStart)/2,rw,height,C.rampStart-C.front,tone);
  const ramp=b.geo('nong37-side-ramp',()=>{const g=new G.Geometry(),a=C.rampOuter,c=C.left,z=C.rampStart,zz=C.rampEnd;
   g.quad([a,C.top,z],[c,C.top,z],[c,C.base,zz],[a,C.base,zz]);
   for(const x of[a,c])g.tri([x,C.base,z],[x,C.top,z],[x,C.base,zz]);
   g.quad([a,C.base,z],[c,C.base,z],[c,C.top,z],[a,C.top,z]);return g;});
  b.mesh('nong37-side-ramp',ramp,0,0,0,1,1,1,tone,24);
  box(b,'nong-ramp-bottom-landing',rx,C.base-.035,(C.rampEnd+C.landingEnd)/2,rw,.07,C.landingEnd-C.rampEnd,tone);
  for(const x of[C.rampOuter+.06,C.left-.06]){
   for(const dh of[.48,.94])b.beam([x,C.top+dh,C.rampStart],[x,C.base+dh,C.rampEnd],.027,'#a7b4b0',29);
   for(let i=0;i<=6;i++){const t=i/6,y=C.top-height*t,z=C.rampStart+(C.rampEnd-C.rampStart)*t;box(b,'nong-ramp-post',x,y+.48,z,.05,.96,.05,'#a7b4b0',29);}
  }
  for(const dh of[.48,.94])b.beam([C.rampOuter+.06,C.top+dh,C.front],[C.rampOuter+.06,C.top+dh,C.rampStart],.027,'#a7b4b0',29);
  box(b,'nong-ramp-corner-post',C.rampOuter+.06,C.top+.48,C.front,.05,.96,.05,'#a7b4b0',29);
  box(b,'nong-forecourt-apron',(C.rampOuter+C.right)/2,C.base-.035,C.front-2.65,C.right-C.rampOuter,.07,2,tone);
  const road=Y.CAMPUS?.features?.find(q=>q.properties.id==='way/595764178');
  if(road){const line=road.geometry.coordinates,a=line[0],c=line[1],dx=c[0]-a[0],dz=c[1]-a[1],len=Math.hypot(dx,dz),half=road.properties.width/2;
   const edgeA=[a[0]+dz/len*half,a[1]-dx/len*half];
   for(const [key,z0,z1]of[['ramp-road',C.rampEnd,C.landingEnd],['apron-road',C.front-3.65,C.front-1.65]]){
    const ends=[z0,z1].map(z=>b.world([C.rampOuter,C.base,z]));
    const edge=ends.map(p=>{const t=Math.max(0,Math.min(1,((p[0]-edgeA[0])*dx+(p[2]-edgeA[1])*dz)/(len*len)));return[edgeA[0]+t*dx,C.base,edgeA[1]+t*dz];});
    const loc=p=>{const x=p[0]-b.origin[0],z=p[2]-b.origin[2];return[Math.cos(b.rotation)*x-Math.sin(b.rotation)*z,p[1]-b.origin[1],Math.sin(b.rotation)*x+Math.cos(b.rotation)*z];};
    const g=new G.Geometry();g.quad(...[ends[0],ends[1],edge[1],edge[0]].map(loc));b.mesh('nong37-'+key+'-connection',g,0,0,0,1,1,1,tone,24);
   }
  }
  b.noPlant((C.rampOuter+C.right)/2,(C.front-3.65+C.landingEnd)/2,C.right-C.rampOuter,C.landingEnd-C.front+3.65);
 }
 function nongNorthVestibule(b){
  const E=nongNorthEntry,tone='#465a62',glass='#748c92',half=E.w/2,inner=half-.5,depth=.78;
  b.local(E.x,E.base,E.front,PI,()=>{
   box(b,'nong-entry-floor',0,-.065,-1.99,E.w,.13,3.98,palette.stone);
   box(b,'nong-entry-rear',0,E.h/2,-3.93,E.w,E.h,.05,'#333b38');
   box(b,'nong-entry-soffit',0,E.h-.04,-depth/2,E.w,.08,depth,tone,29);
   for(const x of[-half,half]){
    box(b,'nong-entry-jamb',x,E.h/2,0,.09,E.h,.12,tone,29);
    box(b,'nong-entry-return-glass',x,E.h/2,-depth/2,.025,E.h-.14,depth-.08,glass,28);
    box(b,'nong-entry-return-foot',x,.045,-depth/2,.08,.09,depth,tone,29);
   }
   for(const y of[.045,E.curtainH,E.h-.045])box(b,'nong-entry-crossbar',0,y,0,E.w,.09,.12,tone,29);
   for(const x of[-inner,inner])box(b,'nong-entry-sidelight-frame',x,E.h/2,0,.07,E.h,.12,tone,29);
   for(const side of[-1,1])box(b,'nong-entry-sidelight',side*(half-.25),E.curtainH/2,0,.41,E.curtainH-.12,.025,glass,28);
   for(const [a,c]of[[-half,-inner],[-inner,0],[0,inner],[inner,half]])box(b,'nong-entry-transom',(a+c)/2,(E.curtainH+E.h)/2,0,c-a-.09,E.h-E.curtainH-.10,.025,glass,28);
   box(b,'nong-entry-transom-mullion',0,(E.curtainH+E.h)/2,.025,.065,E.h-E.curtainH,.10,tone,29);
   const strips=b.geo('nong37-north-strip-curtain',()=>{const g=new G.Geometry(),count=30,step=inner*2/count;
    for(let i=0;i<count;i++){const x=-inner+i*step,w=step-.009,z=-.07-(i%3)*.006,low=.055+(i%4)*.004;
     g.quad([x,low,z],[x+w,low,z-.012],[x+w,E.curtainH-.06,z],[x,E.curtainH-.06,z]);
    }return g;});
   b.mesh('nong37-north-strip-curtain',strips,0,0,0,1,1,1,'#819597',28);
  });
 }
 function nongyuan(b){
  const brick='#aaa394',frame='#77796e',glass='#4c6870';
  nongNorthForecourt(b);
  flatBlock(b,'nong-main',-23.6,-39.0,23.55,19.65,12.15,{tone:brick,parapet:.25,wall:false});
  const E=nongNorthEntry,left=E.x-E.w/2,right=E.x+E.w/2,head=E.base+E.h;
  for(const [a,c]of[[-23.6,left],[right,23.55]])box(b,'nong-main-wall',(a+c)/2,6.15,-9.675,c-a,12,58.65,brick);
  box(b,'nong-main-wall-head',E.x,(head+12.15)/2,-9.675,E.w,12.15-head,58.65,brick);
  box(b,'nong-main-wall-rear',E.x,(head+.15)/2,(E.rear+19.65)/2,E.w,head-.15,19.65-E.rear,brick);
  box(b,'nong-main-entry-threshold',E.x,(E.base+.15)/2,-37.4,E.w,E.base-.15,3.2,palette.stone);
  flatBlock(b,'nong-south-wing',-7.15,19.65,23.5,50.3,12.15,{tone:brick,parapet:.25});
  for(const [key,x0,z0,x1,z1]of[['main',-22.7,-37.5,22.6,17.9],['south',-6.3,21.1,22.6,49.1]]){
   const zm=(z0+z1)/2,y=12.20,rise=2.2;
   const roof=b.geo('nong37-gable-'+key,()=>{const g=new G.Geometry();g.quad([x0,y,z0],[x0,y+rise,zm],[x1,y+rise,zm],[x1,y,z0]);g.quad([x1,y,z1],[x1,y+rise,zm],[x0,y+rise,zm],[x0,y,z1]);g.tri([x0,y,z0],[x0,y,z1],[x0,y+rise,zm]);g.tri([x1,y,z1],[x1,y,z0],[x1,y+rise,zm]);return g;});
   b.mesh('nong37-gable-'+key,roof,0,0,0,1,1,1,'#626762',24);
   for(let i=0;i<=Math.round((x1-x0)/.6);i++){const x=x0+(x1-x0)*i/Math.round((x1-x0)/.6);b.beam([x,y+.07,z0],[x,y+rise+.07,zm],.028,'#777c74',38);b.beam([x,y+rise+.07,zm],[x,y+.07,z1],.028,'#777c74',38);}
  }
  for(const [x,z,r,w]of[[-23.72,-10,-PI/2,57.8],[23.67,4.9,PI/2,90.1],[8.2,50.42,0,30.6]])b.local(x,0,z,r,()=>{
   for(let i=1;i<58;i++)box(b,'nong-brick-course',0,.21*i,.018,w,.012,.022,'#979487');
   const bays=Math.floor(w/6.4);for(let i=0;i<bays;i++)for(let floor=0;floor<3;floor++)window(b,-w/2+(i+.5)*w/bays,2.0+floor*3.75,.06,2.65,1.5,0,{frame,glass,vertical:2,horizontal:1});
  });
  b.local(-15.42,0,19.79,0,()=>{
   window(b,0,(3.40+6.725)/2,.12,10.9,6.725-3.40,0,{frame,glass,vertical:6,horizontal:1});
   for(const x of[-3.775,3.775])window(b,x,1.90,.12,3.35,2.60,0,{frame,glass,vertical:2,horizontal:1});
   for(const x of[-2.10,2.10])box(b,'window-jamb',x,1.90,.25,.07,2.60,.14,frame,29);
   box(b,'window-head',0,3.165,.25,4.20,.07,.14,frame,29);
   const southCurtain=b.geo('nong37-south-strip-curtain',()=>{const g=new G.Geometry(),count=30,inner=4.06,step=inner/count;
    for(let i=0;i<count;i++){const x=-inner/2+i*step,w=step-.009,z=.19-(i%3)*.006,low=.64+(i%4)*.004;
     g.quad([x,low,z],[x+w,low,z-.012],[x+w,3.11,z],[x,3.11,z]);
    }return g;});
   b.mesh('nong37-south-strip-curtain',southCurtain,0,0,0,1,1,1,'#819597',28);
   box(b,'nong-south-entry-canopy',0,3.3,1.65,12.5,.20,3.5,'#aaa99d');
   for(const x of[-5.35,5.35])box(b,'nong-south-entry-column',x,1.60,2.83,.20,3.20,.20,'#a6a99b');
   for(let i=0;i<5;i++)window(b,-3.2+i*1.6,9.55,.1,.37,1.8,0,{frame,glass,vertical:1,horizontal:0});
   for(let i=0;i<4;i++){const front=2.685,rear=-.08,z=i===3?(front+rear)/2:3.40-i*.29,d=i===3?front-rear:.31;box(b,'nong-south-entry-step',0,.075*(i+1),z,10.5,.15*(i+1),d,palette.stone);}
   b.lettering('农园',0,7.45,.12,2.35,.8,0,'#696b61');
  });
  b.local(0,0,-39.15,PI,()=>{
   for(let i=0;i<10;i++){
    const x=-21+i*4.65,a=x-2.06,c=x+2.06,cutA=-right,cutC=-left;
    if(c<=cutA||a>=cutC)window(b,x,4.7,.08,4.12,8.55,0,{frame,glass,vertical:2,horizontal:3});
    else{
     window(b,x,(head+8.975)/2,.08,4.12,8.975-head,0,{frame,glass,vertical:2,horizontal:1});
     for(const [l,r]of[[a,Math.min(c,cutA)],[Math.max(a,cutC),c]])if(r-l>.15)window(b,(l+r)/2,(.425+head)/2,.08,r-l,head-.425,0,{frame,glass,vertical:1,horizontal:1});
    }
   }
   const stairLeft=-3.88,stairRight=-1.32;
   for(const [a,c]of[[-22.75,stairLeft],[stairRight,22.75]])box(b,'nong-north-balcony',(a+c)/2,5.25,1.7,c-a,.26,3.4,'#aaa89a');
   box(b,'nong-north-balcony-landing',(stairLeft+stairRight)/2,5.25,.51,stairRight-stairLeft,.26,1.02,'#aaa89a');
   box(b,'nong-north-solid-balustrade175',7.565,5.735,3.28,17.77,.73,.24,'#aaa89a');
   for(let i=0;i<=18;i++){const x=-22.2+i*2.47;if(x>stairLeft-.03&&x<stairRight+.03)continue;box(b,'nong-balcony-post',x,5.88,3.34,.055,1.1,.055,'#acb5aa',29);}
   for(const [a,c]of[[-22.3,stairLeft],[stairRight,22.3]])box(b,'nong-balcony-handrail',(a+c)/2,6.4,3.34,c-a,.045,.06,'#acb5aa',29);
  });
  box(b,'nong-north-canopy',0,11.2,-44.5,47.35,.24,10.4,'#b2b3a6');
  box(b,'nong-canopy-joint-backing',0,11.08,-44.5,47.35,.012,10.4,'#959b94');
  const soffit=b.geo('nong37-canopy-soffit-panels',()=>{const g=new G.Geometry(),cols=32,rows=6,gap=.024,y=11.055,top=11.08;
   for(let i=0;i<cols;i++)for(let j=0;j<rows;j++){
    const a=-23.675+i*47.35/cols+gap/2,c=-23.675+(i+1)*47.35/cols-gap/2,z=-49.7+j*10.4/rows+gap/2,zz=-49.7+(j+1)*10.4/rows-gap/2;
    g.quad([a,y,z],[c,y,z],[c,y,zz],[a,y,zz]);
    g.quad([a,y,z],[a,y,zz],[a,top,zz],[a,top,z]);g.quad([c,y,zz],[c,y,z],[c,top,z],[c,top,zz]);
    g.quad([c,y,z],[a,y,z],[a,top,z],[c,top,z]);g.quad([a,y,zz],[c,y,zz],[c,top,zz],[a,top,zz]);
   }return g;});
  b.mesh('nong37-canopy-soffit-panels',soffit,0,0,0,1,1,1,'#b2b3a6',24);
  for(const x of[-21,-13,-5,3,11,21])b.mesh('nong37-grounded-column',b.geo('nong37-round-column',()=>G.cylinder(16)),x,.11,x>=3?-39.65:-48.45,.23,11.0,.23,'#bdbda9',24);
  box(b,'nong-nw-tower-side',-19,5.45,-43.6,5.1,10.7,7.7,brick);
  window(b,-19,5.0,-47.51,4.45,8.85,PI,{frame,glass,vertical:2,horizontal:4});
  window(b,-21.61,5.0,-43.6,7.0,8.85,-PI/2,{frame,glass,vertical:3,horizontal:4});
  const x0=4.7,x1=22.8,zFront=-49.5,zBack=-40.0,yFront=.55,yBack=5.65;
  const prism=b.geo('nong37-glass-prism',()=>{const g=new G.Geometry();g.quad([x0,yFront,zFront],[x0,yBack,zBack],[x1,yBack,zBack],[x1,yFront,zFront]);for(const x of[x0,x1])g.quad([x,.22,zFront],[x,yFront,zFront],[x,yBack,zBack],[x,.22,zBack]);return g;});
  b.mesh('nong37-enclosed-glass',prism,0,0,0,1,1,1,glass,28);
  box(b,'nong-glass-plinth',(x0+x1)/2,.22,(zFront+zBack)/2,x1-x0,.3,zBack-zFront,'#8f9286');
  for(let i=0;i<=9;i++){const x=x0+(x1-x0)*i/9;b.beam([x,yFront+.04,zFront],[x,yBack+.04,zBack],.065,frame,29);}
  for(let i=0;i<=4;i++){const t=i/4;b.beam([x0,yFront+(yBack-yFront)*t+.05,zFront+(zBack-zFront)*t],[x1,yFront+(yBack-yFront)*t+.05,zFront+(zBack-zFront)*t],.055,frame,29);}
  for(const x of[x0,x1])b.beam([x,.22,zFront],[x,yBack,zBack],.07,frame,29);
  b.local(0,nongForecourt.top,0,0,()=>stairs(b,'nong37-north-stair',2.6,-44.72,2.0,9.1,5.38-nongForecourt.top,PI,{n:30,solidRail:true,solidRailSide:-1}));
  nongNorthVestibule(b);
  return{northGlass:true,northColumns:6,southwestEntry:true,northVestibule:'photo-fitted',northDoorLeavesVerified:false};
 }
 function render(b,f){const p=f.properties;if(!['way/445012606','way/240832248','way/1091239428'].includes(p.id))return null;
  const old=[b.origin,b.rotation,b.id,b.anim];b.origin=[p.centre[0],0,p.centre[1]];b.rotation=.0467;b.id=p.pickId;b.anim=0;
  try{
   if(p.id==='way/240832248')return{id:p.id,strategy:'nongyuan37-photo-model',...nongyuan(b)};
   if(p.id==='way/445012606')return{id:p.id,strategy:'zhihua37-photo-model',...zhihua(b)};
   if(p.id==='way/1091239428'){
    const ring=f.geometry.coordinates[0],local=ring.map(q=>{const dx=q[0]-p.centre[0],dz=q[1]-p.centre[1];return[Math.cos(.0467)*dx-Math.sin(.0467)*dz,Math.sin(.0467)*dx+Math.cos(.0467)*dz];});
    b.mesh('unverified37-footprint',b.geo('unverified37-footprint',()=>G.ribbon(local,.07,.025,false)),0,0,0,1,1,1,'#acb0a4',24);return{id:p.id,strategy:'unverified-outline-only',noHeightEvidence:true};
   }
   return null;
  }finally{[b.origin,b.rotation,b.id,b.anim]=old;}
 }
 Y.Districts37={render,zhihuaParts,window,stairs,nongNorthEntry,nongForecourt};
}

// --- 6. Gates v33 (ex gates-v33.js) ---
{
 function pillar(b,x,h,w){
  b.box(x,.19,0,w+.30,.38,w+.30,'#c9cac0',10);
  b.box(x,h/2,0,w,h-.38,w,'#a8a99f',18);
  for(const s of[-1,1]){b.box(x+s*(w/2-.10),h*.49,w/2+.035,.14,h*.78,.12,'#c0c2b8',10);}
  b.box(x,h-.15,0,w+.26,.26,w+.26,'#c5c8be',10);
  b.box(x,h+.10,0,w+.46,.22,w+.46,'#d4d4c8',10);
  b.mesh('gate40-cap',b.geo('gate40-cap',()=>{
   const g=new G.Geometry(),levels=[[0,.50],[.12,.46],[.30,.33],[.57,.23],[.82,.18],[1,.17]];
   for(let j=1;j<levels.length;j++){const[y0,a]=levels[j-1],[y1,c]=levels[j];for(let k=0;k<4;k++){const ring=r=>[[-r,-r],[r,-r],[r,r],[-r,r]],p=ring(a),q=ring(c),n=(k+1)%4;g.quad([p[k][0],y0,p[k][1]],[q[k][0],y1,q[k][1]],[q[n][0],y1,q[n][1]],[p[n][0],y0,p[n][1]]);}}
   return g;
  }),x,h+.20,0,w+.74,.65,w+.74,'#d0d1c6',10);
  b.cyl(x,h+.82,0,.16,.20,'#cecec1',12,1,10);
  b.sphere(x,h+1.04,0,.19,.25,.19,'#d4d4ca',10,0,true);
 }
 function rail(b,a,c,y=1.4){
  for(let x=a;x<=c;x+=.29)b.box(x,y/2+.15,0,.045,y,.045,'#384b45',29);
  for(const h of[.30,y])b.box((a+c)/2,h,0,c-a,.065,.06,'#384b45',29);
 }
 function ironLeaf(b){return b.geo('east-iron-leaf',()=>{
  const g=new G.Geometry(),q=new Y.Builder({add(key,mesh,m){
   const axes=[0,4,8].map(k=>m[k]*m[k]+m[k+1]*m[k+1]+m[k+2]*m[k+2]);
   for(let i=0;i<mesh.v.length;i+=8){const v=mesh.v,n=v.slice(i+3,i+6),normal=[0,1,2].map(k=>m[k]*n[0]/axes[0]+m[k+4]*n[1]/axes[1]+m[k+8]*n[2]/axes[2]);
    g.vertex(M.apply(m,[v[i],v[i+1],v[i+2],1]).slice(0,3),M.norm(normal),v.slice(i+6,i+8));
   }
  }}),w=1.43,color='#34443e',top=x=>3.70+.65*Math.sin(x/2.95*PI);
  for(const x of[0,w])q.box(x,(.18+top(x))/2,0,.075,top(x)-.18,.10,color,29);
  for(const y of[.22,.52,.77,2.28,2.53])q.box(w/2,y,0,w,.055,.085,color,29);
  for(let i=1;i<10;i++){const x=w*i/10;q.box(x,(.24+top(x))/2,0,.027,top(x)-.24,.035,color,29);}
  for(let i=0;i<24;i++){const a=w*i/24,c=w*(i+1)/24;q.beam([a,top(a),0],[c,top(c),0],.036,color,29);}
  for(const cy of[.645,2.405])for(let j=0;j<5;j++)for(const side of[-1,1]){
   const cx=.145+j*.285,pts=[];
   for(let k=0;k<=20;k++){const a=-PI*.65+k/20*PI*1.7,r=.115-k/20*.055;pts.push([cx+side*r*Math.cos(a),cy+r*Math.sin(a),.012]);}
   for(let k=1;k<pts.length;k++)q.beam(pts[k-1],pts[k],.012,color,29);
  }
  for(const z of[-.075,.075]){q.beam([w-.11,1.05,z],[w-.11,1.39,z],.019,color,29);for(const y of[1.05,1.39])q.beam([w-.11,y,0],[w-.11,y,z],.014,color,29);}
  return g;
 });}
 function pedestrianLeaves(b,a,c){
  const g=ironLeaf(b),angle=.34*PI;
  for(const [x,r]of[[a,angle],[c,PI-angle]]){
   b.mesh('east-iron-leaf',g,x,0,0,1,1,1,'#34443e',29,0,r);
   for(const y of[.45,1.85,3.25]){b.cyl(x,y,0,.065,.22,'#384b45',16,1,29);b.box(x,y+.11,-.065,.15,.11,.17,'#384b45',29);}
  }
 }
 function retractableBarrier(b,a,c){
  const n=6,step=(c-a)/n,color='#394b45';
  for(const z of[-.17,.17]){
   for(let i=0;i<n;i++){const x=a+i*step;for(const reverse of[false,true])b.beam([x,reverse?1.18:.32,z],[x+step,reverse?.32:1.18,z],.022,color,29);}
   for(let i=0;i<=n;i++){const x=a+i*step;b.box(x,.76,z,.035,1.17,.045,color,29);b.sphere(x,.75,z,.045,.045,.035,'#a9b3ac',29,0,true);}
  }
  for(const x of[a,c]){b.box(x,.81,0,.22,1.38,.48,color,29);b.box(x,1.53,0,.28,.08,.54,'#65766e',29);for(const z of[-.21,.21])b.sphere(x,.15,z,.11,.11,.045,'#293832',29,0,true);}
 }
 function east(b){
  for(const s of[-1,1]){
   pillar(b,s*6.4,6.1,1.8);pillar(b,s*11.1,4.75,1.45);pillar(b,s*18.1,4.75,1.45);
   b.box(s*14.6,1.88,0,5.6,3.75,.72,'#a7aaa0',18);
   b.box(s*14.6,3.85,0,5.85,.17,.87,'#c7c9bf',10);
   b.box(s*14.6,2.18,.385,2.8,1.4,.09,'#d0d1c8',10);
   for(let j=0;j<20;j++){
    const x0=7.4+j*2.95/20,x1=7.4+(j+1)*2.95/20,h=x=>4.08+.72*Math.sin((x-7.4)/2.95*PI);
    b.beam([s*x0,h(x0),0],[s*x1,h(x1),0],.08,'#34443e',29);
    b.beam([s*x0,h(x0)-.22,0],[s*x1,h(x1)-.22,0],.045,'#34443e',29);
   }
   for(let j=0;j<8;j++){const cx=7.56+j*2.60/7,cy=4.08+.72*Math.sin((cx-7.4)/2.95*PI)-.11;
    for(let k=0;k<16;k++){const a=k*PI/8,c=(k+1)*PI/8;b.beam([s*(cx+.115*Math.cos(a)),cy+.115*Math.sin(a),0],[s*(cx+.115*Math.cos(c)),cy+.115*Math.sin(c),0],.018,'#34443e',29);}
   }
   pedestrianLeaves(b,Math.min(s*7.4,s*10.35),Math.max(s*7.4,s*10.35));
   b.eastGateLion(s*12.1,2);
  }
  b.box(6.4,3.32,.94,.83,3.9,.08,'#deded3',10);
  for(const[i,ch]of [...'北京大学'].entries())b.lettering(ch,6.4,4.5-i*.76,1.0,.58,.58,0,'#33362f');
  retractableBarrier(b,-5.4,-3.2);retractableBarrier(b,3.2,5.4);
  for(let x=-5;x<=5;x+=2.5)b.sphere(x,.31,2.5,.26,.28,.26,'#c4c6b9',10,0,true);
 }
 function south(b){
  const stone='#bcc0b8',trim='#c9cdc3',joint='#8a958b',metal='#778783';
  for(const x of[-7,-4,4,7]){
   b.box(x,3.3,0,1.05,6.6,1.28,stone,10);b.box(x,.16,0,1.3,.32,1.55,'#a6afa5',10);
   for(const y of[1.55,3.12,4.70])b.box(x,y,.649,1.04,.015,.018,joint,10);
   b.box(x,6.42,.63,1.14,.46,.10,'#46534c',29);
   for(let i=-3;i<=3;i++)b.box(x+i*.145,6.42,.724,.070,.45,.11,metal,29);
   b.box(x,6.13,.68,1.21,.08,.16,trim,10);
  }
  b.box(0,6.99,0,17.2,.66,2.65,stone,10);
  for(const y of[6.63,7.35])b.box(0,y,0,17.42,.095,2.79,trim,10);
  for(let x=-7.8;x<=7.8;x+=1.3)b.box(x,6.99,1.332,.017,.60,.018,joint,10);
  for(const x of[-6,-2,2,6]){b.box(x,6.642,.66,.66,.035,.40,'#4d5750',29);b.box(x,6.619,.66,.49,.012,.25,'#cbd0c2',10);}
  b.box(0,5.88,.15,7.15,1.06,.65,'#28332e',10);
  b.lettering('北京大学',0,5.90,.492,5.8,.73,0,'#c0a764');
  b.local(0,0,7.4,0,()=>{for(const side of[-1,1]){
   b.box(side*11.3,1.61,0,7.6,3.22,1.05,stone,10);
   b.box(side*11.3,3.31,0,7.9,.18,2.1,trim,10);
   for(const y of[.35,2.78])b.box(side*8.70,y,.59,2.03,.13,.16,trim,10);
   for(const x of[7.68,9.72])b.box(side*x,1.56,.59,.13,2.55,.16,trim,10);
   b.box(side*8.70,1.57,.555,1.91,2.30,.05,'#354a46',28);
   for(const y of[.93,1.67,2.65])b.box(side*8.70,y,.625,1.91,.055,.055,metal,29);
   b.box(side*8.70,1.57,.625,.05,2.30,.055,metal,29);
   b.box(side*12.48,1.63,.57,4.30,2.18,.12,'#d1d6c9',10);
   for(const y of[.49,2.77])b.box(side*12.48,y,.665,4.46,.10,.13,trim,10);
   for(const x of[10.20,14.76])b.box(side*x,1.63,.665,.10,2.37,.13,trim,10);
  }});
  for(const side of[-1,1]){b.box(side*7.50,1.61,3.7,.38,3.22,6.5,stone,10);b.box(side*7.50,3.31,3.7,.53,.18,6.5,trim,10);}
  for(const side of[-1,1]){b.box(side*5.5,5.88,.15,1.96,1.06,.65,'#28332e',10);const g=b.geo('south336-fascia-roundel',()=>{const g=new G.Geometry();for(let i=0;i<48;i++){const a=i*PI/24,c=(i+1)*PI/24;g.quad([Math.cos(a)*.28,Math.sin(a)*.28,0],[Math.cos(c)*.28,Math.sin(c)*.28,0],[Math.cos(c)*.24,Math.sin(c)*.24,0],[Math.cos(a)*.24,Math.sin(a)*.24,0]);}return g;});b.mesh('south336-fascia-roundel',g,side*5.5,5.9,.486,1,1,1,'#b59b58',29);b.box(side*5.5,5.28,.15,2.0,.16,.70,trim,10);}
  b.local(6.43,0,-.10,PI*.68,()=>{
   const w=1.76,h=2.53;
   for(const x of[0,w])b.box(x,h/2+.12,0,.055,h,.075,metal,29);
   for(const y of[.13,1.0,1.34,2.65])b.box(w/2,y,0,w,.050,.07,metal,29);
   for(let i=1;i<=7;i++){const x=w*i/8;b.box(x,1.38,0,.026,2.46,.035,metal,29);}
   for(const [cx,cy,ww,hh]of[[.88,1.18,.40,.65],[.66,1.18,.23,.37],[1.10,1.18,.23,.37]]){
    for(const x of[cx-ww/2,cx+ww/2])b.box(x,cy,.028,.026,hh,.035,metal,29);
    for(const y of[cy-hh/2,cy+hh/2])b.box(cx,y,.028,ww,.026,.035,metal,29);
   }
   b.beam([w-.12,1.07,.07],[w-.12,1.38,.07],.016,metal,29);
  });
  for(const y of[.35,1.35,2.35])b.cyl(6.43,y,-.10,.048,.18,metal,16,1,29);
  for(const x of[-3.25,3.25]){b.box(x,.75,.9,.25,1.5,.32,'#c0c7c0',29);b.box(x,1.08,.98,.13,.17,.10,'#283f38',29);}
 }
 function southeastGroup(b){
  const w=5.8,d=5.2,base=2.95,rise=.83;
  const g=b.geo('southeast33-blue-canopy',()=>{const a=new G.Geometry();for(let j=0;j<36;j++){const x=-w/2+j*w/36,xx=-w/2+(j+1)*w/36,h=q=>base+rise*Math.sqrt(Math.max(0,1-(q/(w/2))**2));a.quad([x,h(x),-d/2],[x,h(x),d/2],[xx,h(xx),d/2],[xx,h(xx),-d/2]);a.quad([xx,h(xx),-d/2],[xx,h(xx),d/2],[x,h(x),d/2],[x,h(x),-d/2]);}return a;});
  b.mesh('southeast33-blue-canopy',g,0,0,0,1,1,1,'#458e9c',28);
  for(const side of[-1,1])for(const z of[-d/2,0,d/2])b.box(side*w/2,base/2,z,.13,base,.13,'#a3b4af',29);
  for(const z of[-d/2,0,d/2])for(let j=0;j<24;j++){const x=-w/2+j*w/24,xx=-w/2+(j+1)*w/24,h=q=>base+rise*Math.sqrt(Math.max(0,1-(q/(w/2))**2));b.beam([x,h(x)+.015,z],[xx,h(xx)+.015,z],.045,'#c1ccc5',29);}
  for(const side of[-1,1])b.box(side*w/2,base-.08,0,.13,.18,d,'#a3b4af',29);
  for(const x of[-1.92,-.64,.64,1.92]){b.box(x,.53,.30,.21,1.06,1.10,'#a7b7b1',29);b.box(x,1.12,.60,.18,.22,.14,'#233c37',29);}
  for(const x of[-1.28,0,1.28])for(const side of[-1,1])b.box(x+side*.31,.66,.30,.50,.65,.035,'#bdd7d0',28);
  for(const side of[-1,1])b.local(side*3.45,0,0,PI/2,()=>rail(b,-2.6,2.6,1.2));
 }
 function southeast(b){for(const x of[-8.2,8.2])b.local(x,0,0,0,()=>southeastGroup(b));}
 function qiuUnverified(b){for(const side of[-1,1])b.box(side*4.2,1.05,0,.10,2.1,.10,'#71867c',29);}
 function provisional(b,p){
  const width=p.tags.motor_vehicle==='no'?4.6:p.id==='node/380722026'?13:8;
  for(const s of[-1,1]){b.box(s*(width/2+.35),1.15,0,.7,2.3,.7,'#adb1a6',18);b.box(s*(width/2+.35),2.36,0,.85,.16,.85,'#c7cbbf',10);rail(b,s<0?-width/2-3:-(-width/2-.8),s<0?-width/2-.8:width/2+3);}
  if(p.tags.access==='no')rail(b,-width/2,width/2);else{rail(b,-width/2,-width/2+1.1);rail(b,width/2-1.1,width/2);}
 }
 function render(b,f){const p=f.properties;if(p.id==='node/1422005424')return{profile:'existing-west-gate-building'};
  const q=p.id==='node/380722026'?[f.geometry.coordinates[0]+1.2,f.geometry.coordinates[1]-13.4]:f.geometry.coordinates,r=p.id==='node/380722026'?0:p.id==='node/2485149510'?-PI/2:PI/2;
  const old=[b.origin,b.rotation,b.id,b.anim];b.origin=[q[0],.12,q[1]];b.rotation=r;b.id=p.pickId;b.anim=0;
  try{if(p.id==='node/2748949454')east(b);else if(p.id==='node/380722026')south(b);else if(p.id==='node/6018578781')southeast(b);else if(['node/380742837','node/10729924621'].includes(p.id))qiuUnverified(b);else provisional(b,p);}finally{[b.origin,b.rotation,b.id,b.anim]=old;}
  return{profile:({'node/2748949454':'east-paired-quepillars-photo2025','node/380722026':'south-flat-canopy-photo2020','node/6018578781':'southeast-pedestrian-canopy-photo2023'})[p.id]||'entrance-layout-provisional'};
 }
 for(const f of Y.CAMPUS.features.filter(f=>f.properties.kind==='gate')){
  const p=f.properties;p.gate33=true;p.displayRadius=p.id==='node/2748949454'?39:p.id==='node/380722026'?33:18;
  p.rotation=p.id==='node/380722026'?0:p.id==='node/2485149510'?-PI/2:PI/2;
  if(p.id==='node/2748949454'){
   p.height=7.4;p.architecture={summary:'按 2025 年正面照片重建高低门柱、翼墙与拱形步行入口。'};
   p.scopeNote='平面沿用公开地图点位；门柱尺寸、跨度及背面细部为照片拟合，未实测。';
   p.references=[{title:'东门正面照片 · N509FZ · 2025 · CC BY-SA 4.0',url:'https://commons.wikimedia.org/wiki/File:East_gate_of_Peking_University_(20250605110404).jpg'},...(p.references||[])];
  }else if(p.id==='node/380722026'){p.height=7.6;p.architecture={summary:'四柱平顶门楼后退于外侧门控，两侧低翼墙前出；以注册街景校正与驿站的关系。'};p.frontObservation46={target:[125.591,3.65,736.0],bounds:[110.1,0,732.3,141.1,7.6,742.5],yaw:0,elevation:.16};p.displayBounds46=[110.1,0,732.3,141.1,7.6,748.0];p.scopeNote='原地图门点保留；门楼与翼墙的位置另按2023街景及正射影像显示拟合；跨度、高度、回墙和开启姿态非实测，当前通行安排未核。';p.references=[{title:'南门正面 · 新京报 · 2020-09-01',url:'https://m.bjnews.com.cn/detail/159892572315716.html'}];}else if(p.id==='node/6018578781'){p.height=3.8;p.displayRadius=23;p.architecture={summary:'南北两组蓝色弧形雨棚，每组设三条闸机通道。'};p.scopeNote='南北通道有校方文字记录；每组三条通道按使用者现场反馈，间距和尺寸为拟合。照片仅覆盖单组。';p.references=[{title:'东南门步行入口 · 新京报图 / 半岛都市报转载 · 2023-12-23',url:'https://www.sohu.com/a/746480932_355158'}];}else if(p.id!=='node/1422005424'){p.height=2.5;p.scopeNote='入口点位来自公开地图；外形仍待清晰实拍核对。';if(['node/380742837','node/10729924621'].includes(p.id)){p.architecture={summary:'已撤下无依据的石墩和门扇；暂保留入口位置。'};p.scopeNote='未取得能对应此点位的清晰邱门实拍，当前仅表示开口，尚未完成外观复原。';}}
 }
 Y.Gates33={render};
}

// --- 7. Dorm45 Basement Region338 (ex dorm45-basement-region338.js) ---
{
 const region={id:'45a-basement-southeast-area',parentId:'way/272303337',pickId:139,title:'45甲地下空间',note:'东南侧入口区域待细核',bounds:[-336,426,-316,449],source:'https://zwb.pku.edu.cn/zwdt/xwdt/fa40e140fc1343ae8c3e0ae7d47b50a3.htm',exactDoor:false};
 let node=null;
 function hide(){if(node)node.hidden=true;}
 function draw3D({engine,state,selected,ready,mode,container,viewport}){hide();if(!ready||mode!=='3d'||!state.labels||selected!==139||state.isolate)return;
  const b=region.bounds,ps=[[b[0],b[1]],[b[2],b[1]],[b[2],b[3]],[b[0],b[3]]].map(p=>engine.project([p[0],.35,p[1]]));if(ps.some(p=>!p.visible))return;
  const x=Math.min(...ps.map(p=>p.x)),right=Math.max(...ps.map(p=>p.x)),y=Math.min(...ps.map(p=>p.y)),bottom=Math.max(...ps.map(p=>p.y));if(right<0||x>viewport.width||bottom<130||y>viewport.height-100)return;
  if(!node){node=document.createElement('div');node.setAttribute('role','note');node.setAttribute('aria-label',region.title+'，'+region.note+'，非精确门位');node.style.cssText='position:absolute;pointer-events:none;border:1px dashed #a66c38;border-radius:12px;background:rgba(225,175,95,.07);box-sizing:border-box;';const label=document.createElement('span');label.textContent=region.title+' · '+region.note;label.style.cssText='position:absolute;left:50%;bottom:100%;transform:translateX(-50%);width:max-content;max-width:220px;white-space:normal;background:rgba(248,247,239,.96);color:#6c4b2c;font:12px/1.45 sans-serif;padding:5px 8px;border:1px dashed #a66c38;border-radius:7px;text-align:center;';node.append(label);container.append(node);}
  Object.assign(node.style,{left:x+'px',top:y+'px',width:Math.max(4,right-x)+'px',height:Math.max(4,bottom-y)+'px'});node.hidden=false;
 }
 function drawPlan({el,selected,state,show,metresPerPixel}){if(!show||!state.labels||selected!==139)return;const b=region.bounds;el('rect',{x:b[0],y:b[1],width:b[2]-b[0],height:b[3]-b[1],fill:'none',stroke:'#a66c38','stroke-width':metresPerPixel,'stroke-dasharray':`${4*metresPerPixel} ${3*metresPerPixel}`,'pointer-events':'none'});const t=el('text',{x:(b[0]+b[2])/2,y:b[1]-3*metresPerPixel,'text-anchor':'middle','font-size':11*metresPerPixel,fill:'#6c4b2c',stroke:'#f6f7ef','stroke-width':3*metresPerPixel,'paint-order':'stroke','pointer-events':'none'});t.textContent=region.title+' · '+region.note;}
 Y.Dorm45Basement338={region,hide,draw3D,drawPlan};
}

// --- 8. Shared Stage-1 Cutout Helpers + Foreign389 Entry Installer ---
function splitWorld(poly,axis,value,sign){const inside=[],outside=[],d=v=>sign*(v.q[axis]-value);for(let i=0;i<poly.length;i++){const a=poly[i],b=poly[(i+1)%poly.length],da=d(a),db=d(b);(da>=0?inside:outside).push(a);if((da>0&&db<0)||(da<0&&db>0)){const t=da/(da-db),mix=k=>a[k].map((v,j)=>v+(b[k][j]-v)*t),v={q:mix('q'),p:mix('p'),n:mix('n'),uv:mix('uv')};inside.push(v);outside.push(v);}}return{inside,outside};}
function diffBoxWorld(poly,cbox){if([0,1,2].some(i=>Math.max(...poly.map(v=>v.q[i]))<=cbox.min[i]||Math.min(...poly.map(v=>v.q[i]))>=cbox.max[i]))return{parts:[poly],changed:false};let rest=poly,parts=[];for(let i=0;i<3;i++)for(const[v,sign]of[[cbox.min[i],1],[cbox.max[i],-1]]){const q=splitWorld(rest,i,v,sign);if(q.outside.length>=3)parts.push(q.outside);rest=q.inside;if(rest.length<3)return{parts:[poly],changed:false};}return{parts,changed:true};}
function cutRecordWorld(r,fr,cuts){const v=r.g.v,inv=M.inverse(r.m),triangles=[],g=new G.Geometry();let changed=false;
 for(let i=0;i<v.length;i+=24){let polys=[[]];for(let j=0;j<3;j++){const k=i+j*8,p=M.apply(r.m,[v[k],v[k+1],v[k+2],1]).slice(0,3),n=M.norm([inv[0]*v[k+3]+inv[1]*v[k+4]+inv[2]*v[k+5],inv[4]*v[k+3]+inv[5]*v[k+4]+inv[6]*v[k+5],inv[8]*v[k+3]+inv[9]*v[k+4]+inv[10]*v[k+5]]);polys[0].push({p,n,q:fr.local(p),uv:[v[k+6],v[k+7]]});}
  for(const cbox of cuts){const next=[];for(const p of polys){const q=diffBoxWorld(p,cbox);changed||=q.changed;next.push(...q.parts);}polys=next;}
  triangles.push(...polys);
 }
 if(!changed)return null;
 for(const p of triangles)for(let j=1;j+1<p.length;j++){const t=[p[0],p[j],p[j+1]],a=M.sub(t[1].p,t[0].p),c=M.sub(t[2].p,t[0].p);if(Math.hypot(...M.cross(a,c))<1e-9)continue;for(const vert of t)g.vertex(vert.p,M.norm(vert.n),vert.uv);}
 if(r.g.detailWidth)g.detailWidth=r.g.detailWidth;return g;
}
function recordBounds(r,fr){const ps=[];for(let i=0;i<r.g.v.length;i+=8)ps.push(fr.local(M.apply(r.m,[...r.g.v.slice(i,i+3),1])));return[0,1,2].map(a=>[Math.min(...ps.map(p=>p[a])),Math.max(...ps.map(p=>p[a]))]);}

function installForeign389Entry63(){
 const A=Y.Architecture30,previous=A.render,ID='way/1009052052',cuts=[{min:[-3.65,.14,-2.6],max:[3.65,15.3,.7]}];
 function frame(){const centre=[205.484,-487.5],r=-PI/2+Math.atan2(9.3,75.926),c=Math.cos(r),s=Math.sin(r);return{centre,r,local:p=>[(p[0]-centre[0])*c-(p[2]-centre[1])*s,p[1],(p[0]-centre[0])*s+(p[2]-centre[1])*c],world:(u,y,v)=>[centre[0]+c*u+s*v,y,centre[1]-s*u+c*v]};}
 function entry(b,fr){const old=b.id;b.id=389;const box=(key,x,y,z,w,h,d,c='#a8aaa3',mat=24)=>b.mesh('f389-'+key,b.geo('f389-box',G.box),x,y,z,w,h,d,c,mat);
 try{b.local(fr.centre[0],0,fr.centre[1],fr.r,()=>{
  const metal='#aebbb8',glass='#496b75',dark='#344443';
  box('landing',0,.825,.75,7.3,1.65,2.0);
  for(let i=0;i<10;i++){const h=1.65-i*.165;box('step-'+i,0,h/2,1.92+i*.34,7.3,h,.36);}
  box('recess-floor',0,.825,-1.3,7.3,1.65,2.6);box('recess-back',0,8.4,-2.54,7.3,13.5,.10,dark,20);box('recess-ceiling',0,15.36,-1.25,7.5,.12,2.7);
  for(const sign of[-1,1])box('reveal-'+sign,sign*3.71,7.73,-1.25,.12,15.18,2.7);
  box('upper-glass',0,10.1,-.11,7.3,10.4,.06,glass,28);box('door-glass',0,3.27,-.18,7.3,3.24,.05,glass,5);
  for(const x of[-3.6,-2.4,-1.2,0,1.2,2.4,3.6]){box('door-upright-'+x,x,3.27,-.115,.065,3.24,.11,metal,29);box('upper-upright-'+x,x,10.1,-.055,.055,10.4,.10,metal,29);}
  for(const y of[1.68,4.15,4.88,7.5,10.15,12.8,15.24])box('transom-'+y,0,y,-.04,7.3,.07,.12,metal,29);
  const pane=b.geo('f389-clear-canopy-pane',()=>{const g=new G.Geometry();g.quad([-3.825,0,-.145],[-3.825,0,2.305],[3.825,0,2.305],[3.825,0,-.145]);return g;});
  b.mesh('f389-canopy-glass',pane,0,5.05,0,1,1,1,'#819c9d',44);
  for(let i=0;i<7;i++)box('canopy-rib-'+i,-3.75+i*1.25,4.94,1.08,.11,.20,2.5,metal,29);
  for(const z of[-.13,1.08,2.29])box('canopy-cross-'+z,0,4.94,z,7.65,.13,.11,metal,29);
  for(const sign of[-1,1]){
   for(let i=0;i<6;i++){const z=1.6+i*.68,y=1.65-Math.max(0,z-1.75)*1.65/3.4;box('rail-post-'+sign+'-'+i,sign*3.53,y+.47,z,.045,.94,.045,metal,29);}
   b.beam([sign*3.53,2.59,1.6],[sign*3.53,.99,5.0],.055,metal,29);b.beam([sign*3.53,2.16,1.6],[sign*3.53,.56,5.0],.035,metal,29);
  }
 });}finally{b.id=old;}}
 A.render=function(b,f,add){if(f.properties.id!==ID)return previous.call(this,b,f,add);const old=b.e.add,oldWindow=b.window,rows=[],fr=frame();let removedWindowGroups=0;
  b.window=function(...args){const emit=this.e.add,group=[];this.e.add=function(k,g,m,c,p,uv){group.push({k,g,m:new Float32Array(m),c,p:[...p],uv});};try{oldWindow.apply(this,args);}finally{this.e.add=emit;}
   const bb=[Infinity,Infinity,Infinity,-Infinity,-Infinity,-Infinity];for(const r of group)for(let i=0;i<r.g.v.length;i+=8){const q=fr.local(M.apply(r.m,[...r.g.v.slice(i,i+3),1]));for(let j=0;j<3;j++){bb[j]=Math.min(bb[j],q[j]);bb[j+3]=Math.max(bb[j+3],q[j]);}}
   if(bb[0]<3.65&&bb[3]>-3.65&&bb[1]<15.3&&bb[4]>.14&&bb[2]<.7&&bb[5]>-.7){removedWindowGroups++;return;}for(const r of group)emit.call(this.e,r.k,r.g,r.m,r.c,r.p,r.uv);};
  b.e.add=function(k,g,m,c,p,uv){rows.push({k,g,m:new Float32Array(m),c,p:[...p],uv});};let result;
  try{result=previous.call(this,b,f,add);}finally{b.e.add=old;b.window=oldWindow;}
  let changed=0;for(let i=0;i<rows.length;i++){const r=rows[i],g=cutRecordWorld(r,fr,cuts);if(g){changed++;if(g.v.length)old.call(b.e,'f389-cut-'+i,g,M.identity(),r.c,r.p,r.uv);}else old.call(b.e,r.k,r.g,r.m,r.c,r.p,r.uv);}
  entry(b,fr);return{...result,westEntryPhotoFitted:true,cutRecords:changed,removedWindowGroups,wholeBuildingComplete:false};
 };Y.Foreign389Entry={id:ID,frame,cuts};
}

Y.M2c1BakeCore={cutRecordWorld,recordBounds,installForeign389Entry63};
})(YY);
