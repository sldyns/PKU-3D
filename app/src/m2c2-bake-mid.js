/* Consolidated mid Stage-1 bake builders (student center south, statues, south halls, heren, yannan 55, trees, water). */
(function (Y){'use strict';const {Geo:G,M,Footprints:F,M2c2BakeKit:K}=Y;const A=Y.Architecture30,P=Y.Builder.prototype;
// --- south-studentcenter46 ---
(function southStudentCenter46(){const ID='way/445016209',O=[35.246,460.116],R=.05620279059964731,C=Math.cos(R),S=Math.sin(R);const world=p=>[O[0]+p[0]*C+p[1]*S,
O[1]-p[0]*S+p[1]*C];const local=p=>[(p[0]-O[0])*C-(p[1]-O[1])*S,(p[0]-O[0])*S+(p[1]-O[1])*C];const H={court:-2.65,entrance:1.85,front:11.30,glass:10.85,wingEave:
17.20,wingRidge:19.80,westEave:21.00,westRidge:23.50};const N=7.894,T=49.532,MID=(N+T)/2,U=41.69;const court=[[41.43,N+.12],[61.18,N+.12],[61.18,T-.12],[41.43,T-
.12]],ring=court.map(world);ring.push(ring[0]);const groundCut={id:ID,pickId:195,ring,floor:H.court,geometry:{type:'Polygon',coordinates:[ring]},basis:
'Two side courts below the east stair bridge; outer dimensions fitted to original C-shaped building bay.'};const Pal={brick:'#999b96',stone:'#c8cdc6',cap:
'#d9dbd2',roof:'#626b66',tile:'#7c8580',glass:'#49615b',wood:'#6b4338',steel:'#7f8c87',shade:'#33413c',floor:'#b7b9ae'};function clipGroundRibbon(g){const edges=
[[0,41.43,1],[0,61.18,-1],[1,N+.12,1],[1,T-.12,-1]],out=new G.Geometry();let changed=false;const coord=(p,k)=>local([p[0],p[2]])[k];const half=(poly,[k,v,s],ins)=>
K.polyClipFn(poly,p=>(coord(p,k)-v)*s*(ins?1:-1));const area=poly=>Math.abs(poly.reduce((s,p,i)=>{const q=poly[(i+1)%poly.length];return s+p[0]*q[2]-q[0]*p[2];},
0))/2;const emit=poly=>{for(let j=1;j+1<poly.length;j++)if(area([poly[0],poly[j],poly[j+1]])>1e-10)out.v.push(...poly[0],...poly[j],...poly[j+1]);};for(let i=0;
i<g.v.length;i+=24){const tri=[g.v.slice(i,i+8),g.v.slice(i+8,i+16),g.v.slice(i+16,i+24)];let inner=tri;for(const e of edges)inner=half(inner,e,true);if(inner.length<
3||area(inner)<1e-10){out.v.push(...g.v.slice(i,i+24));continue;}
changed=true;let remain=tri;for(const e of edges){emit(half(remain,e,false));remain=half(remain,e,true);if(remain.length<3)break;}}
if(!changed)return g;if(g.detailWidth!==undefined)out.detailWidth=g.detailWidth;return out;}
function render(b,f){b.id=f.properties.pickId;const group=(name,fn)=>K.withProp(b.e,'add',old=>function (k,...a){return old.call(this,'studentcenter46-'+name+
'-'+k,...a);},fn);const mesh=(name,g,c,mat=24)=>b.mesh('studentcenter46-'+name,g,0,0,0,1,1,1,c,mat);const slab=(name,poly,y,c,mat=24)=>mesh(name,G.polygon(poly,
y),c,mat);const box=(name,x,y,z,w,h,d,c,mat=24)=>group(name,()=>b.box(x,y,z,w,h,d,c,mat));const rect=(a,n,c,t)=>[[a,n],[c,n],[c,t],[a,t]];const glass=(name,x,y,
z,w,h,rot=0,cols=2)=>b.local(x,y,z,rot,()=>group(name,()=>{b.box(0,0,-.10,w,h,.06,Pal.glass,5);for(let j=0;j<=cols;j++)b.box(-w/2+w*j/cols,0,.005,.065,h+.10,.13,
Pal.wood,6);for(const yy of [-h/2,h/2,h/2-.46])b.box(0,yy,.012,w+.10,.07,.14,Pal.wood,6);}));function wingFace(name,a,q,top,rows,bays,{blank=false,clerestory=
true,whiteClerestory=false,base=H.entrance}={}){const len=Math.hypot(q[0]-a[0],q[1]-a[1]);b.local(a[0],0,a[1],-Math.atan2(q[1]-a[1],q[0]-a[0]),()=>group(name+
'-masonry',()=>{if(base===H.entrance)b.box(len/2,(base-.1)/2,-.18,len,base+.1,.36,Pal.stone,24);if(blank)b.box(len/2,(top+base)/2,-.25,len,top-base,.50,Pal.brick,
18);else {const bw=len/bays,ww=Math.min(2.35,bw*.58),rowTop=clerestory?top-3.25:top-.45,fh=(rowTop-base)/rows;const clCol=whiteClerestory?Pal.cap:Pal.brick,
clMat=whiteClerestory?24:18,bodyTop=clerestory&&whiteClerestory?rowTop:top;for(let i=0;i<bays;i++){const x=(i+.5)*bw;b.box(i*bw+(bw-ww)/4,(bodyTop+base)/2,-.23,
(bw-ww)/2,bodyTop-base,.46,Pal.brick,18);b.box((i+1)*bw-(bw-ww)/4,(bodyTop+base)/2,-.23,(bw-ww)/2,bodyTop-base,.46,Pal.brick,18);if(clerestory&&whiteClerestory){
b.box(i*bw+(bw-ww)/4,(top+rowTop)/2,-.23,(bw-ww)/2,top-rowTop,.46,clCol,clMat);b.box((i+1)*bw-(bw-ww)/4,(top+rowTop)/2,-.23,(bw-ww)/2,top-rowTop,.46,clCol,clMat);
}
for(let j=0;j<rows;j++){const lo=base+j*fh,hi=lo+fh,wl=lo+.62,wh=hi-.44;b.box(x,(lo+wl)/2,-.23,ww,wl-lo,.46,Pal.brick,18);b.box(x,(wh+hi)/2,-.23,ww,hi-wh,.46,
Pal.brick,18);glass(name+'-window',x,(wl+wh)/2,-.045,ww,wh-wl,0,2);}
if(clerestory){b.box(x,rowTop+.30,-.23,ww,.60,.46,clCol,clMat);glass(name+'-clerestory',x,top-1.64,-.045,ww,1.36,0,2);b.box(x,top-.47,-.23,ww,.94,.46,clCol,
clMat);}}}
b.box(len/2,top-.13,.12,len+.32,.26,.72,Pal.cap,24);b.box(len/2,top-.50,.045,len,.14,.54,Pal.stone,24);}));}
function hip(name,a,n,c,t,eave,ridge,axis){const ext=.55,A=a-ext,B=c+ext,Nn=n-ext,Tt=t+ext,g=new G.Geometry(),ribs=new G.Geometry();const h=axis==='ns'?(B-A)/2:
(Tt-Nn)/2;const p=axis==='ns'?[[(A+B)/2,ridge,Nn+h],[(A+B)/2,ridge,Tt-h]]:[[A+h,ridge,(Nn+Tt)/2],[B-h,ridge,(Nn+Tt)/2]];const corners=[[A,eave,Nn],[B,eave,Nn],[
B,eave,Tt],[A,eave,Tt]];if(axis==='ns'){g.tri(corners[0],p[0],corners[1]);g.quad(corners[1],p[0],p[1],corners[2]);g.tri(corners[2],p[1],corners[3]);g.quad(
corners[3],p[1],p[0],corners[0]);}else {g.quad(corners[0],p[0],p[1],corners[1]);g.tri(corners[1],p[1],corners[2]);g.quad(corners[2],p[1],p[0],corners[3]);g.tri(
corners[3],p[0],corners[0]);}
mesh(name+'-hip',g,Pal.roof,2);const at=(u,v)=>eave+(ridge-eave)*Math.min(1,Math.min(u-A,B-u,v-Nn,Tt-v)/h);if(axis==='ns')for(let v=Nn+.2;v<Tt-.1;v+=.34){const br=
[A,Math.min(B,A+Math.min(v-Nn,Tt-v)),Math.max(A,B-Math.min(v-Nn,Tt-v)),B].sort((x,y)=>x-y);for(let i=1;i<br.length;i++)if(br[i]-br[i-1]>.001)ribs.quad([br[i-1],
at(br[i-1],v+.045)+.017,v+.045],[br[i],at(br[i],v+.045)+.017,v+.045],[br[i],at(br[i],v)+.017,v],[br[i-1],at(br[i-1],v)+.017,v]);}else for(let u=A+.2;u<B-.1;u+=
.34){const br=[Nn,Math.min(Tt,Nn+Math.min(u-A,B-u)),Math.max(Nn,Tt-Math.min(u-A,B-u)),Tt].sort((x,y)=>x-y);for(let i=1;i<br.length;i++)if(br[i]-br[i-1]>.001)ribs.quad(
[u,at(u,br[i-1])+.017,br[i-1]],[u,at(u,br[i])+.017,br[i]],[u+.045,at(u+.045,br[i])+.017,br[i]],[u+.045,at(u+.045,br[i-1])+.017,br[i-1]]);}
ribs.detailWidth=.045;mesh(name+'-tile-lines',ribs,Pal.tile,2);group(name+'-ridge',()=>b.beam(p[0].map((x,i)=>i===1?x+.07:x),p[1].map((x,i)=>i===1?x+.07:x),.16,
Pal.tile,2));slab(name+'-soffit',rect(A,Nn,B,Tt),eave-.18,Pal.stone);}
b.local(O[0],0,O[1],R,()=>{slab('original-occupied-floor',f.geometry.coordinates[0].slice(0,-1).map(local),.12,Pal.stone);slab('west-ceiling',rect(0,0,20,58.94),
H.westEave-.32,Pal.brick,18);slab('north-ceiling',rect(20,-6.752,56.7,N),H.wingEave-.32,Pal.brick,18);slab('south-ceiling',rect(20,T,56.6,63.749),H.wingEave-.32,
Pal.brick,18);wingFace('west-outside',[0,0],[0,58.94],H.westEave,4,15,{whiteClerestory:true});wingFace('west-north-end',[20,0],[0,0],H.westEave,4,5,{
whiteClerestory:true});wingFace('west-south-end',[0,58.94],[20,58.94],H.westEave,4,5,{whiteClerestory:true});wingFace('west-above-atrium',[20,T],[20,N],H.westEave,
2,11,{base:H.glass,clerestory:true,whiteClerestory:true});wingFace('west-northeast-upper',[20,N],[20,0],H.westEave,1,1,{base:H.wingEave,blank:true,clerestory:
false});wingFace('west-southeast-upper',[20,58.94],[20,T],H.westEave,1,1,{base:H.wingEave,blank:true,clerestory:false});box('atrium-rear-support',19.76,H.glass/
2,MID,.48,H.glass,T-N,Pal.brick,18);wingFace('north-outside',[56.7,-6.752],[20,-6.752],H.wingEave,3,9);wingFace('north-shoulder-outer',[61.255,-6.752],[56.7,-
6.752],H.wingEave-1.5,3,1,{clerestory:false});wingFace('south-outside',[20,63.749],[56.6,63.749],H.wingEave,3,9);wingFace('south-shoulder-outer',[56.6,63.749],[
61.133,63.749],H.wingEave-1.5,3,1,{clerestory:false});wingFace('southwest-south',[10.358,63.749],[20,63.749],H.wingEave-1.5,3,2,{clerestory:false});wingFace(
'southwest-west',[10.358,58.94],[10.358,63.749],H.wingEave-1.5,3,1,{blank:true,clerestory:false});wingFace('north-inner',[20,N],[56.7,N],H.wingEave,3,9);
wingFace('north-shoulder-inner',[56.7,N],[61.255,N],H.wingEave-1.5,3,1,{clerestory:false});wingFace('south-inner',[56.6,T],[20,T],H.wingEave,3,9);wingFace(
'south-shoulder-inner',[61.133,T],[56.6,T],H.wingEave-1.5,3,1,{clerestory:false});wingFace('north-east',[61.255,N],[61.255,-6.752],H.wingEave-1.50,3,3,{
clerestory:false});wingFace('south-east',[61.133,63.749],[61.133,T],H.wingEave-1.50,3,3,{clerestory:false});slab('north-flat-shoulder',rect(56.7,-6.752,61.255,N),
H.wingEave-1.50,Pal.floor);slab('south-flat-shoulder',rect(56.6,T,61.133,63.749),H.wingEave-1.50,Pal.floor);slab('southwest-flat-link',rect(10.358,58.94,20,
63.749),H.wingEave-1.50,Pal.floor);wingFace('north-shoulder-upper-step',[56.7,N],[56.7,-6.752],H.wingEave,1,1,{base:H.wingEave-1.5,blank:true,clerestory:false});
wingFace('south-shoulder-upper-step',[56.6,63.749],[56.6,T],H.wingEave,1,1,{base:H.wingEave-1.5,blank:true,clerestory:false});slab('northwest-flat-link',[[4.931,
-6.752],[20,-6.752],[20,0],[4.927,0]],H.wingEave-1.50,Pal.floor);wingFace('northwest-north',[20,-6.752],[4.931,-6.752],H.wingEave-1.50,3,4,{clerestory:false});
wingFace('northwest-west',[4.931,-6.752],[4.927,0],H.wingEave-1.50,3,1,{blank:true,clerestory:false});hip('west',0,0,20,58.94,H.westEave,H.westRidge,'ns');hip(
'north',20,-6.752,56.7,N,H.wingEave,H.wingRidge,'ew');hip('south',20,T,56.6,63.749,H.wingEave,H.wingRidge,'ew');const frontV=[...Array.from({length:4},(_,i)=>
MID-5.65-i*3.6).reverse(),MID,...Array.from({length:4},(_,i)=>MID+5.65+i*3.6)];const openings=frontV.map(v=>({v,w:v===MID?6.5:2.0}));group('east-front-masonry',
()=>{const cuts=[{v:N,w:0},...openings,{v:T,w:0}];for(let i=1;i<cuts.length;i++){const left=cuts[i-1].v+cuts[i-1].w/2,right=cuts[i].v-cuts[i].w/2;if(right>left)b.box(
U-.48,(2.10+10.20)/2,(left+right)/2,.96,8.10,right-left,Pal.brick,18);}
b.box(U-.48,10.75,MID,.96,1.10,T-N,Pal.brick,18);b.box(U-.42,H.front+.03,MID,1.16,.15,T-N+.30,Pal.cap,24);const baseHoles=openings.filter(q=>q.v!==MID).map(q=>(
{v:q.v,w:1.85})),baseCuts=[{v:N,w:0},...baseHoles,{v:T,w:0}];for(let i=1;i<baseCuts.length;i++){const a=baseCuts[i-1].v+baseCuts[i-1].w/2,c=baseCuts[i].v-
baseCuts[i].w/2;if(c>a)b.box(U-.30,(H.court+H.entrance)/2,(a+c)/2,.60,H.entrance-H.court,c-a,Pal.stone,24);}
for(const q of baseHoles){b.box(U-.30,(H.court-2.28)/2,q.v,.60,-2.28-H.court,q.w,Pal.stone,24);b.box(U-.30,(.20+H.entrance)/2,q.v,.60,H.entrance-.20,q.w,Pal.stone,
24);}
for(const q of openings)b.box(U-.35,5.65,q.v,1.12,.58,q.w,Pal.stone,24);});for(const q of openings){glass('east-front-lower',U-.95,3.55,q.v,q.w-.15,3.10,Math.PI/
2,q.v===MID?5:2);glass('east-front-upper',U-.95,7.90,q.v,q.w-.15,3.14,Math.PI/2,q.v===MID?5:2);if(q.v!==MID)glass('east-basement',U-.025,-1.04,q.v,1.75,2.48,
Math.PI/2,2);}
b.local(U-.66,H.entrance,MID,Math.PI/2,()=>group('main-door',()=>{for(const x of [-.64,.64]){b.box(x,1.28,.02,1.25,2.56,.10,Pal.glass,5);for(const xx of [x-.64,
x+.64])b.box(xx,1.28,.10,.10,2.70,.16,Pal.wood,6);b.box(x,2.56,.10,1.28,.12,.16,Pal.wood,6);b.box(x>0?.17:-.17,1.22,.22,.04,.65,.08,Pal.steel,9);}}));group(
'building-name',()=>b.lettering('新太阳学生中心',U+.025,10.60,MID,15.0,.83,Math.PI/2,'#4a423d'));slab('atrium-raised-floor',rect(20.22,N+.18,U-.40,T-.18),H.entrance,
Pal.stone);const skyA=20.22,skyC=U-.97,skyN=N+.18,skyT=T-.18,skyBase=new G.Geometry(),skyPanes=new G.Geometry();const margin=1.55,u0=skyA+margin,u1=skyC-margin,
v0=skyN+margin,v1=skyT-margin;const dq=(g,a,c,n,t,y)=>g.quad([a,y,n],[a,y,t],[c,y,t],[c,y,n],[0,1,0]);dq(skyBase,skyA,u0,skyN,skyT,H.glass);dq(skyBase,u1,skyC,
skyN,skyT,H.glass);dq(skyBase,u0,u1,skyN,v0,H.glass);dq(skyBase,u0,u1,v1,skyT,H.glass);mesh('atrium-glass',skyBase,'#98a5a3',29);const bays=5,bayLen=(v1-v0)/
bays,rise=.58;for(let k=0;k<bays;k++){const ba=v0+k*bayLen,bm=ba+bayLen*.5,bb=ba+bayLen;skyPanes.quad([u0,H.glass+.05,ba],[u0,H.glass+rise,bm],[u1,H.glass+rise,
bm],[u1,H.glass+.05,ba]);skyPanes.quad([u0,H.glass+rise,bm],[u0,H.glass+.05,bb],[u1,H.glass+.05,bb],[u1,H.glass+rise,bm]);for(const s of [0,1]){const ux=s?u1:u0,
tri=[[ux,H.glass+.05,ba],[ux,H.glass+.05,bb],[ux,H.glass+rise,bm]];if(!s)tri.reverse();skyPanes.tri(...tri);}}
mesh('atrium-skylight-bays',skyPanes,'#bcc8c6',29);group('atrium-grid',()=>{for(let i=0;i<=9;i++)b.box(skyA+(skyC-skyA)*i/9,H.glass+.04,(skyN+skyT)/2,.13,.20,
skyT-skyN,Pal.cap,29);for(let j=0;j<=18;j++)b.box((skyA+skyC)/2,H.glass+.04,skyN+(skyT-skyN)*j/18,skyC-skyA,.20,.13,Pal.cap,29);for(let k=0;k<bays;k++){const bm=
v0+(k+.5)*bayLen;b.box((u0+u1)/2,H.glass+rise+.04,bm,u1-u0,.12,.14,Pal.cap,29);for(let i=1;i<6;i++){const ux=u0+(u1-u0)*i/6;b.beam([ux,H.glass+.06,v0+k*bayLen],
[ux,H.glass+rise+.02,bm],.045,Pal.cap,29);b.beam([ux,H.glass+rise+.02,bm],[ux,H.glass+.06,v0+(k+1)*bayLen],.045,Pal.cap,29);}}});slab('sunken-court-floor',court,
H.court,Pal.floor);group('court-stone-walls',()=>{for(const v of [N+.15,T-.15])b.box((U+61.18)/2,(H.court+.22)/2,v,61.18-U,.22-H.court,.26,Pal.stone,24);b.box(
61.07,(H.court+.22)/2,MID,.24,.22-H.court,T-N-.26,Pal.stone,24);for(const v of [N+.12,T-.12])b.box((U+61.18)/2,.30,v,61.18-U,.15,.42,Pal.cap,24);b.box(61.16,.30,
MID,.40,.15,T-N-.26,Pal.cap,24);});group('stair-bridge',()=>{const width=12.5,step=.19;for(let i=0;i<6;i++)b.box(60.80-i*.39,(.20+step*(i+1))/2,MID,.42,.20+step*
(i+1),width,Pal.stone,24);b.box(53.52,1.34-.14,MID,10.24,.28,width,Pal.stone,24);for(let i=0;i<3;i++)b.box(48.20-i*.40,1.34+(.51/3)*(i+.5),MID,.42,.51/3,width,
Pal.stone,24);b.box(43.895,1.85-.14,MID,6.69,.28,width,Pal.stone,24);for(const v of [MID-width/2,MID+width/2]){const wall=new G.Geometry(),points=[[47.08,1.34],
[47.08,2.95],[56.80,2.45],[56.80,1.34]];for(const off of [-.18,.18]){const ps=points.map(p=>[p[0],p[1],v+off]);if(off>0)ps.reverse();wall.quad(...ps);}
for(let i=0;i<points.length;i++){const a=points[i],c=points[(i+1)%points.length];wall.quad([a[0],a[1],v-.18],[a[0],a[1],v+.18],[c[0],c[1],v+.18],[c[0],c[1],v-
.18]);}
mesh('bridge-brick-parapet-'+v,wall,Pal.brick,18);b.beam([47.08,2.99,v],[56.8,2.49,v],.19,Pal.cap,24);for(const u of [60.9,59.65,58.4]){const ground=.22+(60.9-u)/
.39*.19;b.box(u,ground+.48,v,.10,.96,.11,Pal.steel,9);}
b.beam([60.9,1.18,v],[58.4,2.40,v],.065,Pal.steel,9);b.beam([60.9,.72,v],[58.4,1.94,v],.045,Pal.steel,9);}});group('court-railings',()=>{for(const [n,t]of [[N+
.5,MID-6.4],[MID+6.4,T-.5]]){for(let v=n;v<=t;v+=1.6)b.box(61.15,.83,v,.065,1.0,.065,Pal.steel,9);b.box(61.15,1.29,(n+t)/2,.065,.065,t-n,Pal.steel,9);b.box(
61.15,.85,(n+t)/2,.06,.06,t-n,Pal.steel,9);}});});return {id:ID,strategy:'south-studentcenter46',entranceFacing:'east',roofAxes:['north-south','east-west',
'east-west'],glassHall:true,groundCutRequired:true,heights:H,heightsMeasured:false,allFacadesVerified:false,originalOutlineRetained:true};}
K.wrapRender(A,'render',f=>f.properties.id===ID,(b,f)=>render(b,f));Y.StudentCenterSouth46={id:ID,render,world,local,groundCut,clipGroundRibbon,heights:H,
facadeOpenings:9};})();
// --- statue1104-bust ---
(function statue1104Bust(){const prev=P.statue;P.statue=function (...args){if(this.id!==1104)return prev.apply(this,args);this.box(0,1.2,0,2.7,2.4,2.4,'#bcbeba',
10);const key='cai1104-registered-bronze',g=this.geo(key,()=>{const q=new G.Geometry(),pi=Math.PI;const norm=a=>{const n=Math.hypot(...a)||1;return a.map(v=>v/n);
};const sub=(a,b)=>a.map((v,i)=>v-b[i]),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];const gauss=(x,y,cx,cy,sx,sy)=>Math.exp(-(((x-
cx)/sx)**2)-(((y-cy)/sy)**2));const profile=rows=>{const slopes=[1,2,3].map(k=>rows.map((r,i)=>{if(!i)return (rows[1][k]-r[k])/(rows[1][0]-r[0]);if(i===rows.length-
1)return (r[k]-rows[i-1][k])/(r[0]-rows[i-1][0]);const a=(r[k]-rows[i-1][k])/(r[0]-rows[i-1][0]),b=(rows[i+1][k]-r[k])/(rows[i+1][0]-r[0]);return a*b<=0?0:2*a*b/
(a+b);}));return y=>{let i=0;while(i<rows.length-2&&rows[i+1][0]<y)i++;const a=rows[i],b=rows[i+1],h=b[0]-a[0],t=Math.max(0,Math.min(1,(y-a[0])/h));return [1,2,
3].map((k,j)=>(2*t*t*t-3*t*t+1)*a[k]+(t*t*t-2*t*t+t)*h*slopes[j][i]+(-2*t*t*t+3*t*t)*b[k]+(t*t*t-t*t)*h*slopes[j][i+1]);};};const smooth=v=>{const u=Math.min(1,
Math.max(0,v));return u*u*(3-2*u);};const makeSurface=relief=>{const bytes=atob(relief.data),depths=new Uint16Array(bytes.length/2);for(let i=0;i<depths.length;
i++)depths[i]=bytes.charCodeAt(i*2)|(bytes.charCodeAt(i*2+1)<<8);return (x,y,z,cosine,fade)=>{if(cosine<=.34||x<=relief.xMin||x>=relief.xMax||y<=relief.yMin||y>=
relief.yMax)return z;const col=(x-relief.xMin)*(relief.width-1)/(relief.xMax-relief.xMin),row=(y-relief.yMin)*(relief.height-1)/(relief.yMax-relief.yMin);const i=
Math.floor(col),j=Math.floor(row),idx=j*relief.width+i;const q00=depths[idx],q10=depths[idx+1],q01=depths[idx+relief.width],q11=depths[idx+relief.width+1];if(!q00||
!q10||!q01||!q11)return z;const u=col-i,v=row-j,s0=q00+(q10-q00)*u,s1=q01+(q11-q01)*u,target=relief.zMin+relief.zStep*(s0+(s1-s0)*v);const edge=Math.min(col-
Math.max(relief.left[j],relief.left[j+1]),Math.min(relief.right[j],relief.right[j+1])-col);return z+(target-z)*smooth(edge/5)*smooth((cosine-.34)/.43)*fade;};};
const faceDepth=makeSurface(Y.Cai1104FrontRelief.face),robeDepth=makeSurface(Y.Cai1104FrontRelief.robe);const frontRelief=(x,y,z,cosine)=>faceDepth(x,y,z,cosine,
smooth((y-3.49)/.15)*smooth((4.51-y)/.105));const surface=(f,nu,nv,flip=false)=>{const sample=(u,v)=>{const p=f(u,v),du=sub(f(u+1e-5,v),f(u-1e-5,v)),dv=sub(f(u,
v+1e-5),f(u,v-1e-5));let nc=cross(du,dv);if(Math.hypot(...nc)<1e-14){const vv=v+.0001,uu=Math.max(.0001,Math.min(.9999,u));nc=cross(sub(f(uu+1e-5,vv),f(uu-1e-5,
vv)),sub(f(uu,vv+1e-5),f(uu,vv-1e-5)));}
let n=norm(nc);if(flip)n=n.map(x=>-x);return {p,n};};const tri=(a,b,c)=>{if(Math.hypot(...cross(sub(b.p,a.p),sub(c.p,a.p)))>1e-12)q.tri(a.p,b.p,c.p,undefined,[a.n,
b.n,c.n]);};let a=Array.from({length:nu+1},(_,i)=>sample(i/nu,0));for(let j=0;j<nv;j++){const b=Array.from({length:nu+1},(_,i)=>sample(i/nu,(j+1)/nv));for(let i=
0;i<nu;i++){if(flip){tri(a[i],b[i],b[i+1]);tri(a[i],b[i+1],a[i+1]);}else {tri(a[i],a[i+1],b[i+1]);tri(a[i],b[i+1],b[i]);}}
a=b;}};const head=profile([[3.36,.228,.16,-.17],[3.51,.225,.146,-.19],[3.61,.235,.143,-.22],[3.690,.246,.174,-.242],[3.725,.258,.237,-.253],[3.775,.270,.250,-
.278],[3.84,.286,.251,-.30],[3.96,.327,.274,-.32],[4.04,.330,.283,-.333],[4.12,.322,.281,-.343],[4.20,.325,.276,-.342],[4.28,.329,.258,-.335],[4.36,.304,.227,-
.311],[4.40,.283,.205,-.291],[4.44,.250,.177,-.270],[4.48,.204,.135,-.242],[4.525,.109,.05,-.15],[4.54,.003,-.035,-.041]]);const eyeBounds=(side,u)=>{const t=
Math.max(0,Math.min(1,u)),w=4*t*(1-t),x=side*(.077+.135*t),base=4.122-.002*t+(side===1?.003:0);return [x,base-(side===1?.013:.016)*w,base+(side===1?.025:.027)*w*
(1-.22*t)];};const browLine=profile([[.025,4.163,0,0],[.080,4.178,0,0],[.137,4.181,0,0],[.216,4.174,0,0],[.300,4.153,0,0]]);const nose=profile([[3.867,.028,0,0],
[3.912,.030,.006,0],[3.942,.031,.028,0],[3.979,.042,.036,0],[4.066,.040,.022,0],[4.17,.028,.012,0],[4.22,.026,0,0],[4.24,.026,0,0]]);const faceZ=(x,y,z)=>{let d=
0,ax=Math.abs(x);if(y>3.867&&y<4.24){const [w,h]=nose(y);d+=h*Math.exp(-((Math.abs(x+.003)/w)**1.8));}
d+=.060*gauss(x,y,-.004,3.952,.041,.046)+.017*gauss(x,y,0,3.918,.015,.024);for(const side of [-1,1]){const ex=side*.1455,ey=4.128+(side===1?.003:0),u=(side*x-
.077)/.135;d+=.027*gauss(x,y,side*.071,3.939+(side===1?.003:0),.027,.033)-.007*gauss(x,y,side*.053,3.921,.013,.010)-.004*gauss(x,y,side*.091,3.938,.012,.023)-
.012*gauss(x,y,ex,ey,.080,.041);if(side*x>0&&ax>.025&&ax<.30){const by=browLine(ax)[0],gate=Math.exp(-(((ax-.145)/.149)**6));d+=.007*gate*(1-.50*Math.max(0,(ax-
.12)/.18))*Math.exp(-(((y-by)/.014)**2));}
if(u>-.08&&u<1.08){const [,lo,hi]=eyeBounds(side,u),gate=Math.max(0,1-((u-.5)/.59)**8);d+=.005*gate*Math.exp(-(((y-hi)/.009)**2))+.004*gate*Math.exp(-(((y-lo)/
.009)**2))-.003*gate*Math.exp(-(((y-hi-.023)/.013)**2));}
d+=.001*gauss(x,y,ex+side*.031,4.054,.038,.027);const bag=4.061-.032*((x-ex)/.11)**2;d-=.003*Math.exp(-(((x-ex)/.091)**4)-(((y-bag)/.019)**2));const crease=.104+
(3.94-y)*.39,gate=Math.exp(-(((y-3.855)/.102)**2));d+=(-.010*Math.exp(-(((x-side*crease)/.029)**2))+.009*Math.exp(-(((x-side*(crease-.031))/.036)**2)))*gate;
const xx=side*x,along=(xx-.226)*.83+(y-3.987)*.56,across=-(xx-.226)*.56+(y-3.987)*.83;const qq=xx-.212,yy=y-3.892,obl=.82*qq+.57*yy,dep=-.57*qq+.82*yy;d+=.026*
Math.exp(-((along/.076)**2)-((across/.041)**2))-.021*Math.exp(-((obl/.093)**2)-((dep/.048)**2))+.009*gauss(x,y,side*.132,3.893,.058,.073);}
const mt=Math.min(1,ax/.133),mGate=Math.exp(-((x/.119)**6)),line=3.835-.005*mt*mt+.0015*Math.sin(15*x),cupid=.010+.004*Math.exp(-(((ax-.026)/.017)**2));d+=-.006*
mGate*Math.exp(-(((y-line)/.008)**2))+.008*mGate*Math.exp(-(((y-line-cupid)/.009)**2))+.011*Math.exp(-((x/.099)**4)-(((y-line+.014)/.012)**2));for(const side of [
-1,1]){const sweep=3.900-.27*ax;d+=-.012*gauss(x,y,side*.117,3.831,.023,.027)+.020*Math.exp(-(((x-side*.065)/.068)**4)-(((y-sweep)/.027)**2))+.008*gauss(x,y,
side*.064,3.910,.038,.032);for(let i=0;i<4;i++){const cx=side*(.028+i*.022),cy=3.900-.27*Math.abs(cx);d-=.0018*Math.exp(-(((x-cx-side*(y-cy)*.45)/.004)**2)-(((y-
cy)/.014)**4));}}
return z+d+.007*gauss(x,y,0,3.746,.125,.028)-.004*gauss(x,y,0,3.792,.091,.013)-.010*gauss(x,y,0,3.893,.015,.025);};const hairline=a=>{const c=Math.cos(a);return (
c>0?4.06+.357*c:4.06+.23*c)+.009*Math.sin(2*a)+.012*Math.sin(a-.4)*Math.max(0,c);};const headAt=(a,y)=>{const [rx,front,back]=head(y),c=Math.cos(a);let x=rx*
Math.sin(a),z=(front+back)/2+(front-back)/2*c;if(c>0){const e=.08,t=c/e,w=c<e?Math.pow(e,.45)*(2.55*t*t-1.55*t*t*t):Math.pow(c,.45);z+=(faceZ(x,y,z)-z)*w;}
const h=hairline(a);if(y>h){const v=Math.min(1,(y-h)/(4.54-h)),ang=a<pi?a:a-2*pi,part=Math.exp(-(((ang+.43+.18*v)/.055)**2)),t=Math.min(1,v/.36),fade=t*t*(3-2*t)*
Math.sin(pi*v)**2;let locks=0;const starts=[.02,.20,.39,.60,.82,1.06,1.35,1.67,2.05,2.48,2.91];for(const side of [-1,1])for(let i=0;i<starts.length;i++){const len=
.48+.035*(i%4)+.025*(side===1?1:0);if(v<len){const bend=side*(.17+.03*(i%3)),ctr=side*starts[i]+bend*v+.08*Math.sin(pi*v),da=Math.atan2(Math.sin(a-ctr),Math.cos(
a-ctr)),w=.033+.009*(i%3);locks+=Math.exp(-((da/w)**2))*Math.sin(pi*v/len)**2;}}
const r=fade*(.0025+.0028*locks-.0015*part*Math.sin(pi*v)**2);x+=r*Math.sin(a);z+=r*c;}
const fY=y-.025*Math.max(0,Math.min(1,(y-3.48)/.22));return [x,fY,frontRelief(x,fY,z,c)];};surface((u,v)=>headAt(2*pi*u,3.36+1.18*v),176,140);for(const side of [
-1,1]){surface((u,v)=>{const a=2*pi*u,ca=Math.cos(a),sa=Math.sin(a),edge=.040*ca+.006*sa,helix=.017*Math.exp(-(((v-.85)/.115)**2)),anti=.010*(.5+.5*Math.cos(a-
.2))*Math.exp(-(((v-.49)/.11)**2));return [side*(.333+v*edge),3.955+.094*v*sa-.010*v*v*Math.max(0,-sa),-.026+v*(-.015*ca+.009*sa)+helix+anti];},52,24,side>0);}
const torso=profile([[2.4,1.00,.31,-.29],[2.49,1.075,.35,-.34],[2.59,1.15,.39,-.37],[2.72,1.22,.43,-.38],[2.82,1.18,.43,-.38],[3.01,1.09,.42,-.37],[3.19,.94,.35,
-.33],[3.30,.72,.28,-.28],[3.37,.52,.24,-.23],[3.42,.328,.22,-.21],[3.47,.282,.21,-.205]]);const torsoAt=(a,y)=>{const [rx,front,back]=torso(y),x=rx*Math.sin(a),
c=Math.cos(a);let z=(front+back)/2+(front-back)/2*c;if(c>0){const folds=[[-1,.39,.21,.037,.025,3.03,.28],[-1,.59,.30,.051,.032,2.98,.30],[-1,.81,.43,.030,.027,
2.95,.24],[1,.43,.18,.026,.031,3.06,.24],[1,.67,.38,.040,.028,2.94,.32],[1,.85,.49,.021,.036,2.86,.27]];for(const [s,x0,k,amp,w,cy,sy]of folds){const target=s*(
x0+(3.28-y)*k+.018*Math.sin((y-2.4)*5+x0)),gate=Math.exp(-(((y-cy)/sy)**4));z+=c*amp*gate*(Math.exp(-(((x-target)/w)**2))-.72*Math.exp(-(((x-target-s*w*1.3)/(w*
.70))**2)));}
z+=.008*c*Math.sin(5*x+2*y)*Math.exp(-(((y-2.67)/.24)**2));}
return [x,y,z];};surface((u,v)=>{const p=torsoAt(2*pi*u,2.4+1.07*v);p[0]*=.90;p[2]=robeDepth(p[0],p[1],p[2],Math.cos(2*pi*u),0.36*smooth((p[1]-2.4)/.11)*smooth(
(3.47-p[1])/.09));return p;},112,64);const collar=(a,v)=>{const c=Math.cos(a),top=3.61-.064*Math.max(0,c)**2,y=3.411+v*(top-3.411);return [(.287-.025*v)*Math.sin(
a),y,(.236-.012*v)*c];};surface((u,v)=>collar(.024+(2*pi-.048)*u,v),112,12);surface((u,v)=>{const a=.024+(2*pi-.048)*u,p=collar(a,1);return [p[0]-.013*v*Math.sin(
a),p[1]+.002*Math.sin(pi*v),p[2]-.013*v*Math.cos(a)];},112,4);return q;});const fit=Y.Cai1104FrontRelief.registration;this.mesh(key,g,0,0,fit.offsetZ,fit.scaleX,
1,fit.scaleZ,'#424b40',37);const text='蔡元培先生',atlasKey='cai1104-gilded-five-character',ctx=this.ctx;let uv=this.signs.get(atlasKey);if(!uv){const i=this.nSigns++,
px=i%8*512,py=Math.floor(i/8)*128;ctx.save();ctx.clearRect(px,py,512,128);ctx.fillStyle='#b99c57';ctx.font='70px "Songti SC",serif';ctx.textAlign='center';ctx.textBaseline=
'middle';ctx.fillText(text,px+256,py+64);ctx.restore();uv=[px/4096,1-(py+128)/4096,512/4096,128/4096];this.signs.set(atlasKey,uv);}
this.mesh('plane',this.geo('plane',G.plane),0,1.40,1.205,2.1,.52,1,'#ffffff',8,1,0,uv);};})();
// --- snow1105-details ---
(function snow1105Details(){const prev=P.snow31;const lines=[['中国人民的美国朋友',0,1.17,1.23,.075],['埃德加·斯诺',0,1.04,1.30,.115],['之墓',0,.93,.32,.060],[
'IN MEMORY OF EDGAR SNOW',0,.76,1.34,.068],['AN AMERICAN FRIEND OF THE CHINESE PEOPLE',0,.64,1.73,.053],['1905–1972',0,.53,.49,.063]];function label(b,[text,x,y,
w,h]){const ctx=b.ctx,key='snow1105-inscription-'+text,color='#a59050';b.snow1105Labels??=new Map();let entry=b.snow1105Labels.get(key);if(!entry){const k=b.nSigns++,
px=k%8*512,py=Math.floor(k/8)*128;ctx.save();ctx.clearRect(px,py,512,128);ctx.beginPath();ctx.rect(px+8,py+8,496,112);ctx.clip();ctx.textAlign='left';ctx.textBaseline=
'alphabetic';const family='"Songti SC","Noto Serif CJK SC","Times New Roman",serif';ctx.font='400 80px '+family;let m=ctx.measureText(text),size=Math.min(80,80*
448/Math.max(m.width,1));ctx.font='400 '+size+'px '+family;m=ctx.measureText(text);const left=m.actualBoundingBoxLeft??0,right=m.actualBoundingBoxRight??m.width,
asc=m.actualBoundingBoxAscent??size*.8,desc=m.actualBoundingBoxDescent??size*.2,iw=left+right,ih=asc+desc;const dx=px+(512-iw)/2+left,dy=py+(128-ih)/2+asc;ctx.fillStyle=
color;ctx.fillText(text,dx,dy);ctx.restore();const pad=8,l=(512-iw)/2-pad,t=(128-ih)/2-pad,cw=iw+2*pad,ch=ih+2*pad;entry={uv:[(px+l)/4096,1-(py+t+ch)/4096,cw/
4096,ch/4096],w:w*cw/iw,h:h*ch/ih,ink:[iw,ih],cell:[px,py],crop:[l,t,cw,ch]};b.snow1105Labels.set(key,entry);b.signs.set(key,entry.uv);}
b.mesh('plane',b.geo('plane',G.plane),x,y,-.603,entry.w,entry.h,1,'#ffffff',8,.85,0,entry.uv);}
P.snow31=function (...args){if(this.id!==1105)return prev.apply(this,args);K.withProp(this,'sign',sign=>function (text,...p){if(text!=='埃德加·斯诺之墓')return sign.call(
this,text,...p);},()=>prev.apply(this,args));for(const line of lines)label(this,line);};Y.Snow1105={lines};})();
// --- southhuabiao1106-details ---
(function southHuabiao1106(){function piercedCloud(){const g=new G.Geometry();const contour=[[1146,-150],[1146,-135],[1262,-119],[1271,-87],[1316,-79],[1325,-31],
[1379,-8],[1414,87],[1405,143],[1432,159],[1432,270],[1450,278],[1414,412],[1423,508],[1164,682],[1093,682],[1057,658],[914,666],[753,587],[744,555],[664,508],[
601,412],[539,373],[494,246],[-337,246],[-346,294],[-426,317],[-471,357],[-525,357],[-694,317],[-721,278],[-811,230],[-811,183],[-846,159],[-918,159],[-980,198],
[-1105,198],[-1195,143],[-1239,143],[-1266,190],[-1204,238],[-1213,286],[-1257,309],[-1347,309],[-1418,262],[-1463,143],[-1445,40],[-1356,-55],[-1257,-87],[-
1079,-71],[-962,-166],[-882,-190],[-757,-182],[-668,-127],[-596,-127],[-516,-166],[-444,-158],[-417,-119],[-364,-95],[-364,-39],[494,-39],[494,-87],[530,-119],[
628,-127],[655,-158],[923,-182],[950,-158],[932,64],[976,56],[976,16],[887,40],[1128,460],[1137,405],[1102,381],[1057,412],[1057,444],[798,325],[825,294],[780,
254],[735,301],[1066,262],[1110,286],[1164,238],[1110,214],[932,143],[905,167],[914,214],[994,190],[968,151]];const loops=[[0,1,2,3,4,5,6,7,8,9,10,11,12,13,14,
15,16,17,18,19,20,21,22,23,24,25,26,27,28,29,30,31,32,33,34,35,36,37,38,39,40,41,42,43,44,45,46,47,48,49,50,51,52,53,54,55,56,57,58,59,60,61,62,63,64,65,66],[67,
68,69,70],[71,72,73,74,75],[76,77,78,79],[80,81,82,83],[84,85,86,87,88]];const triangles=[[1,2,3],[3,4,5],[5,6,7],[8,9,10],[10,11,12],[71,13,14],[12,72,82],[12,
71,72],[14,15,16],[88,83,87],[84,70,67],[70,85,78],[3,68,69],[80,86,87],[17,19,75],[76,20,21],[79,22,23],[24,25,26],[26,27,28],[28,29,30],[30,31,32],[49,35,36],
[42,40,41],[39,42,43],[39,44,45],[38,46,47],[37,48,49],[52,33,51],[33,52,53],[57,55,56],[57,58,59],[60,61,62],[70,66,69],[66,0,1],[68,3,5],[5,7,8],[82,10,12],[
13,71,12],[81,82,72],[16,71,14],[23,78,79],[83,88,68],[19,17,18],[22,79,21],[30,26,28],[54,30,32],[49,36,37],[40,42,39],[46,38,45],[51,33,50],[55,57,54],[60,62,
63],[66,70,65],[82,5,8],[10,82,8],[73,81,72],[71,16,75],[68,88,67],[76,75,19],[30,24,26],[38,48,37],[44,39,43],[30,59,24],[54,57,59],[65,70,64],[68,5,83],[81,73,
80],[17,75,16],[67,88,84],[80,77,86],[53,32,33],[39,45,38],[30,54,59],[5,82,83],[80,73,74],[76,74,75],[70,84,85],[50,34,49],[48,38,47],[60,24,59],[3,69,1],[77,
80,74],[86,78,85],[35,49,34],[87,83,80],[78,86,77],[34,50,33],[1,69,66],[74,76,77],[32,53,54],[64,70,63],[20,76,19],[24,60,23],[63,70,60],[76,21,79],[78,60,70],
[60,78,23]];const vertex=(i,z)=>[contour[i][0]/1000,contour[i][1]/1000,z],uv=id=>[contour[id][0]/1000,contour[id][1]/1000];for(const [a,b,c]of triangles){g.tri(
vertex(a,.06),vertex(b,.06),vertex(c,.06),[uv(a),uv(b),uv(c)]);g.tri(vertex(c,-.06),vertex(b,-.06),vertex(a,-.06),[uv(c),uv(b),uv(a)]);}
for(const loop of loops)for(let j=0;j<loop.length;j++){const a=loop[j],b=loop[(j+1)%loop.length];g.quad(vertex(a,-.06),vertex(b,-.06),vertex(b,.06),vertex(a,.06));
}
return g;}
function lotusBand(){const g=new G.Geometry(),N=576,H=14,tau=Math.PI*2;const pt=(a,t)=>{t=Math.max(0,Math.min(1,t));const q=Math.abs(Math.atan2(Math.sin(a*24),
Math.cos(a*24)))/Math.PI,bot=.62+.055*q*q,wide=.08+.92*Math.sin(Math.min(1,t/.8)*Math.PI/2),sh=Math.max(0,1-(q/wide)**2),rel=.036*Math.sin(Math.PI*t)*sh,r=.72+
.095*t+.012*Math.sin(Math.PI*t)+rel;return [Math.sin(a)*r,bot+(.93-bot)*t,Math.cos(a)*r];};const normal=(a,t)=>M.norm(M.cross(M.sub(pt(a+.0001,t),pt(a-.0001,t)),
M.sub(pt(a,t+.0001),pt(a,t-.0001))));for(let j=0;j<H;j++)for(let i=0;i<N;i++){const a=i*tau/N,b=(i+1)*tau/N,t=j/H,u=(j+1)/H,A=pt(a,t),B=pt(b,t),C=pt(b,u),D=pt(a,
u);const ns=[normal(a,t),normal(b,t),normal(b,u),normal(a,u)],uv=[[a*.78,A[1]],[b*.78,B[1]],[b*.78,C[1]],[a*.78,D[1]]];g.tri(A,B,C,[uv[0],uv[1],uv[2]],[ns[0],ns[
1],ns[2]]);g.tri(A,C,D,[uv[0],uv[2],uv[3]],[ns[0],ns[2],ns[3]]);}
for(let i=0;i<N;i++){const a=i*tau/N,b=(i+1)*tau/N;g.tri([0,.62,0],pt(b,0),pt(a,0));g.tri([0,.93,0],pt(a,1),pt(b,1));}
return g;}
const prev=Y.Heritage31.render;Y.Heritage31.render=function (b,f){if(f.properties.id!=='node/4754165059')return prev(b,f);const emit=b.e.add;let corrected=false;
b.e.add=function (k,g,m,c,p,uv){if(k==='v9-huabiao-cloud'&&p[1]===1106)return emit.call(this,k,b.geo('southhuabiao1106-pierced-cloud',piercedCloud),m,c,p,uv);if(
k==='cyl8_1'&&p[1]===1106&&Math.abs(m[5]-.31)<1e-5&&Math.abs(m[0]-1.09)<1e-5&&Math.abs(m[10]-1.09)<1e-5){const mm=new Float32Array(m),sc=.68/1.09;for(const i of [
0,1,2,8,9,10])mm[i]*=sc;corrected=true;return emit.call(this,k,g,mm,c,p,uv);}
return emit.call(this,k,g,m,c,p,uv);};let result;try{result=prev(b,f);}finally{b.e.add=emit;}
if(corrected){const old=b.id;b.id=1106;try{b.local(f.properties.centre[0],.1,f.properties.centre[1],f.properties.rotation||0,()=>b.mesh(
'southhuabiao1106-lotus-band',b.geo('southhuabiao1106-lotus-band',lotusBand),0,0,0,1,1,1,'#babfb3',10,.23));}finally{b.id=old;}}
return result;};})();
// --- stone1120-details ---
(function stone1120Details(){const prior=P.snowArch33;function shoulder(side){const ring=[[.91,2.963],[1.155,2.963],[1.155,2.61],[1.12,2.61]];for(let i=1;i<24;i++){
const t=i/24;ring.push([1.12-.21*t,2.61+.353*(t*t)]);}
if(side<0){for(const p of ring)p[0]*=-1;ring.reverse();}
const geo=new G.Geometry(),flat=G.polygon(ring),depth=.34;for(let i=0;i<flat.v.length;i+=24){const ps=[0,8,16].map(k=>[flat.v[i+k],flat.v[i+k+2]]);for(const z of [
-depth/2,depth/2]){const vs=ps.map(p=>[p[0],p[1],z]);if(z>0)vs.reverse();geo.tri(...vs,vs.map(p=>[p[0],p[1]]));}}
const area=ring.reduce((s,p,i)=>s+p[0]*ring[(i+1)%ring.length][1]-ring[(i+1)%ring.length][0]*p[1],0);let length=0;for(let i=0;i<ring.length;i++){const a=ring[i],
b=ring[(i+1)%ring.length],d=Math.hypot(b[0]-a[0],b[1]-a[1]);const ps=[[a[0],a[1],depth/2],[a[0],a[1],-depth/2],[b[0],b[1],-depth/2],[b[0],b[1],depth/2]],uv=[[
length,depth],[length,0],[length+d,0],[length+d,depth]];if(area<0){ps.reverse();uv.reverse();}
geo.tri(ps[0],ps[1],ps[2],[uv[0],uv[1],uv[2]]);geo.tri(ps[0],ps[2],ps[3],[uv[0],uv[2],uv[3]]);length+=d;}
return geo;}
P.snowArch33=function (...args){const value=prior.apply(this,args);if(this.id!==1120)return value;this.mesh('snow1120-lintel-infill',this.geo(
'snow1120-lintel-infill',G.box),0,3.3375,0,2.3,.085,.34,'#b9b6a7',10);for(const s of [-1,1]){const k='snow1120-shoulder-'+s;this.mesh(k,this.geo(k,()=>shoulder(
s)),0,0,0,1,1,1,'#b9b6a7',10);}
return value;};})();
// --- south22 / south23 / south-heren46 / south24 ---
function makeSouthHallGable(b,tag,C,P,side,includeWestRail,addVent){b.local(side*P.W/2,0,0,side*Math.PI/2,()=>{for(const x of [-2.20,0,2.20]){K.southWindow(b,C,
x,5.05,.09,x===0?1.85:1.38,2.05);K.southWindow(b,C,x,8.18,.09,x===0?1.85:1.38,x===0?2.65:2.05);}
for(const x of [-3.2,-1.15,1.15,3.2])b.box(x,6.3,.17,.24,6.5,.34,C.stone,10);b.local(0,0,.11,0,()=>{K.southArchedDoor(b,tag+'-',C);if(tag==='south24')b.mesh(
'south24-east-entry-threshold',G.box(),0,.175,0,2.08,.37,.40,C.stone,10);});b.box(0,3.68,.91,6.7,.22,1.72,C.stone,10);for(const x of [-3.18,3.18])b.box(x,2.0,
.73,.28,3.4,.32,C.stone,10);if(includeWestRail||side===1){b.box(0,4.11,1.74,6.65,.67,.17,C.stone,10);b.box(0,4.60,1.74,6.65,.13,.18,C.stone,10);for(const x of [
-3.2,-1.6,0,1.6,3.2])b.box(x,4.44,1.74,.13,.68,.18,C.stone,10);for(const x of [-3.24,3.24]){b.box(x,4.12,.93,.17,.68,1.66,C.stone,10);b.box(x,4.60,.93,.18,.13,
1.66,C.stone,10);}}else {b.box(2.50,4.11,1.74,1.45,.67,.17,C.stone,10);b.box(2.50,4.60,1.74,1.45,.13,.18,C.stone,10);b.box(3.24,4.12,.93,.17,.68,1.66,C.stone,10);
b.box(3.24,4.60,.93,.18,.13,1.66,C.stone,10);}
for(const [x,w,y]of [[-2.24,2.22,9.74],[0,3.0,10.26],[2.24,2.22,9.74]]){const q=new G.Geometry(),fascia=new G.Geometry(),N=20,prof=u=>y+.38*Math.pow(Math.abs(u)/
(w/2),3);for(let j=0;j<N;j++){const u=-w/2+w*j/N,v=-w/2+w*(j+1)/N,a=prof(u),c=prof(v);q.quad([x+u,a,1.02],[x+v,c,1.02],[x+v,c+.38,.04],[x+u,a+.38,.04]);fascia.quad(
[x+u,a-.17,1.02],[x+v,c-.17,1.02],[x+v,c,1.02],[x+u,a,1.02]);}
b.mesh(tag+'-gable-three-decorative-eaves-'+x,q,0,0,0,1,1,1,C.roof,2);b.mesh(tag+'-gable-curved-red-fascia-'+x,fascia,0,0,0,1,1,1,C.red,6);for(let u=-w/2+.12;u<
w/2;u+=.26)b.box(x+u,prof(u)-.11,.67,.07,.12,.7,C.green,6);}
if(addVent){const disc=new G.Geometry();for(let j=0;j<24;j++){const a=j/24*Math.PI*2,c=(j+1)/24*Math.PI*2;disc.tri([0,11.70,.025],[.24*Math.cos(a),11.70+.16*
Math.sin(a),.025],[.24*Math.cos(c),11.70+.16*Math.sin(c),.025]);}
b.mesh('south22-attic-vent',disc,0,0,0,1,1,1,C.red,6);}});}
(function south22Visual46(){const ID='relation/12815352';const P22={centre:[87.50275,674.6455000000001],rotation:0.049677933097649174,W:51.2,D:
11.722701602950904,roofW:52.6,roofD:13.12,entryX:-0.8028756950982472,entryZ:5.862864183206034,faceSkew:0.005856322958403833,wallRing:[[-25.54777317911164,
6.011277476640334],[-0.8028756950982472,5.862864183206034],[25.653283264757725,5.711424126310399],[25.537370376800702,-5.711424126310571],[-25.6428804624468,-
6.011277476640505],[-25.54777317911164,6.011277476640334]]};const H={base:.45,floor:3.2,eave:10.10,ridge:12.85};const C={brick:'#91968f',stone:'#b3b4a7',roof:
'#69716e',tile:'#8d9589',red:'#863a33',glass:'#5b706c',green:'#3e685d'};const roofY=v=>H.eave+(H.ridge-H.eave)*Math.pow(Math.max(0,1-Math.abs(v)/(P22.roofD/2)),
1.43);function southDoorWall(ground){const original=F.walls(ground,.5,H.eave),g=new G.Geometry(),r=P22.wallRing,cs=Math.cos(P22.faceSkew),sn=Math.sin(P22.faceSkew),
u=p=>cs*(p[0]-P22.entryX)-sn*(p[1]-P22.entryZ);g.v.push(...original.v.slice(2*6*8));for(let i=0;i<2;i++){const a=r[i],c=r[i+1],ua=u(a),uc=u(c),cuts=[ua,...[-
1.45,1.45].filter(x=>x>ua&&x<uc),uc];const at=(x,y)=>{const t=(x-ua)/(uc-ua);return [a[0]+(c[0]-a[0])*t,y,a[1]+(c[1]-a[1])*t];},panel=(a,c,lo,hi)=>g.quad(at(a,
lo),at(c,lo),at(c,hi),at(a,hi));for(let j=1;j<cuts.length;j++){const lo=cuts[j-1],hi=cuts[j],mid=(lo+hi)/2;if(mid>-1.45&&mid<1.45){panel(lo,hi,.5,.6);panel(lo,
hi,3.25,H.eave);}else panel(lo,hi,.5,H.eave);}}
return g;}
function southDoor(b){const box=(x,y,z,w,h,d,c=C.red,mat=6)=>b.box(x,y,z,w,h,d,c,mat);const pane=(x0,x1,y0,y1)=>box((x0+x1)/2,(y0+y1)/2,.13,x1-x0,y1-y0,.04,C.glass,
5);for(const x of [-1.41,-1.04,1.04,1.41])box(x,1.925,.10,.08,2.65,.16);box(0,1.625,.10,.08,2.05,.16);for(const y of [.64,2.65,3.21])box(0,y,.10,2.9,.08,.16);
pane(-1.37,-1.08,1.43,2.61);pane(1.08,1.37,1.43,2.61);pane(-1,-.04,1.43,2.61);pane(.04,1,1.43,2.61);pane(-1,1,2.69,3.17);pane(-1.37,-1.08,2.69,3.17);pane(1.08,
1.37,2.69,3.17);for(const [x0,x1]of [[-1.37,-1.08],[-1,-.04],[.04,1],[1.08,1.37]]){for(const [lo,hi]of [[.68,1.05],[1.09,1.39]])box((x0+x1)/2,(lo+hi)/2,.075,x1-
x0,hi-lo,.10);for(const y of [1.07,1.41])box((x0+x1)/2,y,.105,x1-x0,.04,.16);for(const y of [1.84,2.24])box((x0+x1)/2,y,.158,x1-x0,.025,.025);}
for(const x of [-1.45,1.45])box(x,1.925,-.02,.025,2.65,.26,C.brick,30);box(0,3.25,-.02,2.9,.025,.26,C.brick,30);box(.09,1.51,.22,.035,.18,.05,'#303533',29);box(
.17,1.56,.235,.18,.035,.045,'#303533',29);box(.87,2.68,.22,.19,.055,.07,'#b8c0bb',29);b.beam([.91,2.71,.22],[.98,2.79,.18],.012,'#b8c0bb',29);}
function render(b,f){b.id=f.properties.pickId;const add=b.e.add;b.e.add=()=>{};try{b.lettering('22号楼',0,0,0,1,1,0,'#663d34');b.lettering('外国哲学研究所',0,0,0,1,1,0,
'#775749');}finally{b.e.add=add;}
b.local(P22.centre[0],0,P22.centre[1],P22.rotation,()=>{const ground={type:'Polygon',coordinates:[P22.wallRing]};b.mesh('south22-ground-plinth-walls',F.walls(
ground,0,.6),0,0,0,1,1,1,C.stone,10);b.mesh('south22-ground-plinth-top',F.surface(ground,.6),0,0,0,1,1,1,C.stone,10);b.mesh('south22-original-ground-walls',
southDoorWall(ground),0,0,0,1,1,1,C.brick,30);b.mesh('south22-wall-top',F.surface(ground,H.eave),0,0,0,1,1,1,C.brick,30);for(const side of [-1,1])b.local(0,0,
side*P22.D/2,side<0?Math.PI-P22.faceSkew:P22.faceSkew,()=>{for(const y of [.85,3.64,6.84,9.94]){if(side>0&&y===.85){const center=P22.entryX*Math.cos(P22.faceSkew)-
(P22.entryZ-P22.D/2)*Math.sin(P22.faceSkew);for(const [a,c]of [[-P22.W/2,center-1.49],[center+1.49,P22.W/2]])b.box((a+c)/2,y,.10,c-a,.19,.22,C.stone,10);}else b.box(
0,y,.10,P22.W,.19,.22,C.stone,10);}
for(let k=-6;k<=6;k++)for(let fl=0;fl<3;fl++){if(side>0&&k===0&&fl===0)continue;K.southWindow(b,C,k*3.58,1.88+H.floor*fl,.105,1.85,1.95);}
for(const k of [-6.5,-4.5,-2.5,-.5,.5,2.5,4.5,6.5]){const x=k*3.58,doorC=P22.entryX*Math.cos(P22.faceSkew)-(P22.entryZ-P22.D/2)*Math.sin(P22.faceSkew);if(side>0&&
Math.abs(x-doorC)<1.45+.145){for(const [lo,hi]of [[.415,.6],[3.25,10.045]])b.box(x,(lo+hi)/2,.20,.29,hi-lo,.27,C.stone,10);}else b.box(x,5.23,.20,.29,9.63,.27,C.stone,
10);}});K.southRoof(b,'south22-',C,0,0,P22.roofW,P22.roofD,H.eave,H.ridge-H.eave,'main',P22.W);for(const side of [-1,1]){makeSouthHallGable(b,'south22',C,P22,
side,false,true);const x=side*(P22.roofW/2-.15);for(const [a,c]of [[[x,12.95,0],[x-side*.10,13.16,0]],[[x-side*.10,13.16,0],[x-side*.42,13.25,0]],[[x-side*.42,
13.25,0],[x-side*.63,13.13,0]]])b.beam(a,c,.13,C.tile,2);}
b.local(P22.entryX,0,P22.entryZ+.13,P22.faceSkew,()=>{southDoor(b);for(const x of [-1.75,1.75])b.box(x,1.87,.37,.38,3.0,.73,C.brick,30);K.southRoof(b,'south22-',
C,0,.58,4.4,1.45,3.5,.55,'south-entry',P22.W);for(let j=0;j<3;j++)b.box(0,.08+j*.12,1.28-j*.31,4.12,.16,.64,C.stone,10);});});return {id:ID,strategy:
'south22-independent-hard-gable',floors:3,storeyHeight:3.2,totalHeightApproximate:13,heightIsSurvey:false,roof:'two-curved-slopes-with-ridge',eastGable:
'three-decorative-eaves-arched-entry-and-balcony',southEntry:'courtyard',planFit:true,allFacadesVerified:false};}
K.wrapRender(A,'render',f=>f.properties.id===ID,(b,f)=>render(b,f));Y.South22Visual46={id:ID,render,plan:P22,height:H,roofY};})();(function south23Visual46(){
const ID='relation/12815355';const P23={centre:[60.96357264744615,700.890327655374],rotation:1.6423182804843675,W:29.8,D:11.4,roofW:31.2,roofD:12.6};const H={
base:.45,floor:3.2,eave:10.10,ridge:12.85};const C={brick:'#92948d',stone:'#b4b4a6',plinth:'#b9af9c',roof:'#69716e',tile:'#8d9589',red:'#863a33',glass:'#5b706c',
green:'#3e685d'};const profile=v=>H.eave+(H.ridge-H.eave)*Math.pow(Math.max(0,1-Math.abs(v)/(P23.roofD/2)),1.43);function roof(b){const top=new G.Geometry(),
tile=new G.Geometry(),ends=new G.Geometry(),coping=new G.Geometry();for(let j=0;j<32;j++){const z=-P23.roofD/2+P23.roofD*j/32,t=-P23.roofD/2+P23.roofD*(j+1)/32,
y=profile(z),v=profile(t);top.quad([-P23.roofW/2,y,z],[-P23.roofW/2,v,t],[P23.roofW/2,v,t],[P23.roofW/2,y,z]);for(let x=-P23.roofW/2+.10;x<P23.roofW/2;x+=.24)tile.quad(
[x-.023,y+.027,z],[x-.023,v+.027,t],[x+.023,v+.027,t],[x+.023,y+.027,z]);for(const side of [-1,1]){const x=side*P23.W/2,q=[[x,H.eave,z],[x,H.eave,t],[x,v,t],[x,
y,z]];if(side>0)q.reverse();ends.quad(...q);const a=side*P23.roofW/2;coping.quad([a-.09,y+.09,z],[a-.09,v+.09,t],[a+.09,v+.09,t],[a+.09,y+.09,z]);}}
b.mesh('south23-main-two-slopes',top,0,0,0,1,1,1,C.roof,2);tile.detailWidth=.046;b.mesh('south23-main-tile-rows',tile,0,0,0,1,1,1,C.tile,2);b.mesh(
'south23-hard-gable',ends,0,0,0,1,1,1,C.brick,30);b.mesh('south23-gable-coping',coping,0,0,0,1,1,1,C.tile,2);b.box(0,H.ridge+.055,0,P23.roofW,.16,.23,C.tile,2);
for(const s of [-1,1]){b.box(0,H.eave-.17,s*P23.roofD/2,P23.roofW,.25,.19,C.red,6);for(let x=-P23.roofW/2+.12;x<P23.roofW/2;x+=.29)b.box(x,H.eave-.11,s*(P23.roofD/
2-.17),.085,.12,.49,C.green,6);const x=s*(P23.roofW/2-.15);b.beam([x,12.96,0],[x-s*.13,13.18,0],.12,C.tile,2);b.beam([x-s*.13,13.18,0],[x-s*.46,13.25,0],.12,C.tile,
2);}}
function win23(b,x,y,z){const w=1.86,h=1.95;b.box(x,y,z,w+.14,h+.14,.10,C.red,6);b.box(x,y,z+.065,w,h,.04,C.glass,5);for(const d of [-1/6,1/6])b.box(x+d*w,y+h*
.12,z+.10,.052,h*.72,.04,C.red,6);b.box(x,y-h*.245,z+.103,w,.055,.045,C.red,6);b.box(x,y-h*.375,z+.106,.052,h*.25,.045,C.red,6);b.box(x,y+h*.55,z,w+.28,.18,.20,
C.stone,10);b.box(x,y-h*.54,z+.1,w+.22,.15,.27,C.stone,10);}
function entry(b){b.box(0,1.93,.07,2.70,2.92,.13,C.red,6);b.box(0,2.02,.16,2.47,2.55,.05,C.glass,5);for(const x of [-1.05,-.50,.50,1.05])b.box(x,1.96,.205,.07,
2.76,.07,C.red,6);for(const y of [.90,2.72,3.21])b.box(0,y,.21,2.57,.075,.08,C.red,6);for(const x of [-1.64,1.64])b.box(x,1.97,.33,.37,3.40,.62,C.stone,10);b.box(
0,3.46,.34,3.68,.49,.72,C.stone,10);const top=new G.Geometry(),fascia=new G.Geometry(),tiles=new G.Geometry(),w=4.32,yy=x=>3.77+.24*Math.pow(Math.abs(x)/(w/2),4);
for(let j=0;j<24;j++){const x=-w/2+w*j/24,t=-w/2+w*(j+1)/24,a=yy(x),c=yy(t);top.quad([x,a,1.12],[t,c,1.12],[t,c+.46,-.12],[x,a+.46,-.12]);fascia.quad([x,a-.16,
1.12],[t,c-.16,1.12],[t,c,1.12],[x,a,1.12]);}
for(let x=-w/2+.10;x<w/2;x+=.24){const a=yy(x);tiles.quad([x-.024,a+.03,1.12],[x+.024,a+.03,1.12],[x+.024,a+.49,-.12],[x-.024,a+.49,-.12]);}
b.mesh('south23-east-entry-curved-canopy',top,0,0,0,1,1,1,C.roof,2);b.mesh('south23-east-entry-fascia',fascia,0,0,0,1,1,1,C.red,6);tiles.detailWidth=.048;b.mesh(
'south23-entry-tile-rows',tiles,0,0,0,1,1,1,C.tile,2);for(let x=-w/2+.10;x<w/2;x+=.26)b.box(x,yy(x)-.09,.73,.07,.12,.70,C.green,6);for(let j=0;j<3;j++){const t=
.16+j*.12;b.box(0,t/2,1.20-j*.32,4.10,t,.65,C.stone,10);}
b.box(0,.20,.0575,4.74,.40,.355,C.stone,10);b.box(0,.435,.065,2.70,.07,.37,C.stone,10);const cheek=new G.Geometry(),a=[-.16,0,.235],c=[.16,0,.235],d=[.16,0,
1.525],e=[-.16,0,1.525],A0=[-.16,.40,.235],B0=[.16,.40,.235],D0=[.16,.16,1.525],E0=[-.16,.16,1.525];cheek.quad(A0,B0,c,a);cheek.quad(d,D0,E0,e);cheek.quad(e,E0,
A0,a);cheek.quad(B0,D0,d,c);cheek.quad(E0,D0,B0,A0);cheek.quad(c,d,e,a);for(const x of [-2.21,2.21])b.mesh('south23-entry-stone-cheek',cheek,x,0,0,1,1,1,C.stone,
10);}
function render(b,f){b.id=f.properties.pickId;const add=b.e.add;b.e.add=()=>{};try{b.lettering('23号楼',0,0,0,1,1,0,'#663d34');b.lettering('23号楼',0,0,0,1,1,0,
'#775749');}finally{b.e.add=add;}
b.local(P23.centre[0],0,P23.centre[1],P23.rotation,()=>{b.box(0,.30,0,P23.W,.60,P23.D,C.stone,10);b.box(0,5.30,0,P23.W,9.60,P23.D,C.brick,30);for(const side of [
-1,1])b.local(0,0,side*P23.D/2,side<0?Math.PI:0,()=>{b.box(0,.80,.04,P23.W,1.02,.12,C.plinth,10);b.box(0,9.95,.10,P23.W,.20,.22,C.stone,10);for(let k=-4;k<=4;k++)for(
let floor=0;floor<3;floor++){if(side>0&&k===0&&floor===0)continue;win23(b,k*3.08,2.07+3.2*floor,.09);}
for(const x of [-13.7,-4.55,4.55,13.7])b.box(x,6.27,.11,.30,7.35,.26,C.stone,10);});for(const side of [-1,1])Y.SouthHeren46.galleryDoor(b,side*P23.W/2,0,side*
Math.PI/2);roof(b);b.local(0,0,P23.D/2+.12,0,()=>entry(b));});for(const c of Y.SouthHeren46.gallerySpecs.filter(c=>c.near===23))Y.SouthHeren46.straightGallery(b,
c);return {id:ID,strategy:'south23-independent-courtyard-hall',floors:3,storeyHeight:3.2,totalHeightApproximate:13,heightIsSurvey:false,roof:
'two-curved-slopes-with-ridge',entry:'east-courtyard-centred',endFacadesVerified:false,connectionsVerified:false,connectionTopologyUserConfirmed:true};}
K.wrapRender(A,'render',f=>f.properties.id===ID,(b,f)=>render(b,f));Y.South23Visual46={id:ID,render,plan:P23,height:H,roofY:profile};})();(function southHeren46(
){const C={brick:'#97988d',plaster:'#aaa99b',stone:'#b5b5a6',belt:'#b2b3a9',red:'#87362f',glass:'#63736a',roof:'#92978d',tile:'#b7bab0',green:'#497368',dark:
'#444e47'};const S={'relation/12815351':{number:19,pick:10,corners:[[54.940,563.633],[106.080,561.390],[106.763,572.782],[55.641,575.636]],front:1,entry:[81.202,
574.2090000000001],windowDatum:[72.243,574.714],bays:15,eave:10.25,crown:13.00,ends:[true,false]},'relation/12815354':{number:20,pick:13,corners:[[60.094,
580.955],[62.896,620.061],[48.343,620.794],[45.533,581.699]],front:0,entry:[61.495000000000005,600.508],windowDatum:[61.376000000000005,598.864],bays:11,eave:
10.35,crown:13.65,ends:[true,true]},'relation/12815350':{number:21,pick:9,corners:[[57.178,624.858],[108.318,622.615],[109.001,634.007],[57.878,636.860]],front:
0,entry:[82.74799999999999,623.7365],windowDatum:[74.293,624.103],bays:15,eave:10.25,crown:13.00,ends:[true,false]}};const gallerySpecs=[{name:'north19-20',ring:
[[55.21121648754478,567.9345],[50.81121648754478,567.9345],[51.598213529950854,581.41],[55.99821352995085,581.41]],width:4.4,wall:[[54.94,563.633],[55.641,
575.636]],doorZ:569.6345,endZ:581.41,north:true,near:20,eastOpenEdge:[[55.661,575.636],[55.99821352995085,581.41]],deckTop:3.64,deckBottom:3.28},{name:
'south20-21',ring:[[56.935077153807704,620.35],[52.535077153807705,620.35],[53.24715014164307,632.5590000000001],[57.64715014164307,632.5590000000001]],width:
4.4,wall:[[57.178,624.858],[57.878,636.86]],doorZ:630.859,endZ:620.35,north:false,near:20,eastOpenEdge:[[56.935077153807704,620.35],[57.198,624.858]],deckTop:
3.64,deckBottom:3.28},{name:'north22-23',ring:[[61.860991168874456,674.2165],[57.46099116887446,674.2165],[58.150137382321084,686.17],[62.55013738232108,686.17]],
width:4.4,wall:[[61.593,669.915],[62.285,681.918]],doorZ:675.9165,endZ:686.17,north:true,near:23,eastOpenEdge:[[62.305,681.918],[62.55013738232108,686.17]],
deckTop:3.64,deckBottom:3.28},{name:'south23-24',ring:[[63.67455074154307,715.6],[59.274550741543074,715.6],[60.378150141643054,734.522],[64.77815014164305,
734.522]],width:4.4,wall:[[64.309,726.821],[65.009,738.823]],doorZ:732.822,endZ:715.6,north:false,near:23,eastOpenEdge:[[63.67455074154307,715.6],[64.329,
726.821]],deckTop:3.64,deckBottom:3.28}];const links={north:gallerySpecs[0].ring,south:gallerySpecs[1].ring};function straightGallery(b,c){K.withProp(b.e,'add',
old=>function (k,...q){return old.call(this,'straight-'+c.name+'-'+k,...q);},()=>{const ring=c.ring,top=c.deckTop,lo=c.deckBottom,mesh=(key,g,col,mat=24)=>b.mesh(
key,g,0,0,0,1,1,1,col,mat);mesh('paving',G.polygon(ring,.14),C.stone);const deck=G.polygon(ring,top),under=new G.Geometry(),fascia=new G.Geometry();mesh('deck',
deck,C.stone);for(let k=0;k<deck.v.length;k+=24)under.tri([deck.v[k+16],lo,deck.v[k+18]],[deck.v[k+8],lo,deck.v[k+10]],[deck.v[k],lo,deck.v[k+2]]);mesh(
'underside',under,C.plaster);for(let i=0;i<4;i++){const p=ring[i],q=ring[(i+1)%4];fascia.quad([p[0],lo,p[1]],[q[0],lo,q[1]],[q[0],top,q[1]],[p[0],top,p[1]]);}
mesh('fascia',fascia,C.belt);const posts=new Set();const rail=(p,q,columns=true)=>{const w=Math.hypot(q[0]-p[0],q[1]-p[1]);if(w<.10)return;b.local(p[0],0,p[1],-
Math.atan2(q[1]-p[1],q[0]-p[0]),()=>{b.box(w/2,3.92,0,w,.52,.26,C.plaster,24);b.box(w/2,4.41,0,w,.12,.35,C.belt,24);const n=Math.max(1,Math.round(w/.48));for(
let j=0;j<=n;j++)b.box(j*w/n,4.24,0,.20,.24,.30,C.brick,30);const bays=Math.max(1,Math.round(w/3.2));for(let j=0;j<=bays;j++){const x=j*w/bays,key=[p[0]+(q[0]-p[
0])*j/bays,p[1]+(q[1]-p[1])*j/bays].map(t=>t.toFixed(3)).join(',');if(posts.has(key))continue;posts.add(key);if(columns)b.box(x,1.71,0,.42,3.14,.42,C.brick,30);
b.box(x,4.04,0,.46,1.01,.46,C.brick,30);b.box(x,4.58,0,.62,.12,.62,C.belt,24);}});};rail(ring[1],ring[2]);rail(...c.eastOpenEdge);if(c.north)rail(ring[0],ring[1]);
else rail(ring[2],ring[3]);});}
const galleryDoor=(b,x,z,rotation)=>b.local(x,0,z,rotation,()=>{b.box(0,1.88,.075,2.25,2.80,.12,C.red,6);b.box(0,2.02,.15,2.05,2.42,.035,C.glass,5);for(const u of [
-1.06,0,1.06])b.box(u,1.89,.19,.07,2.76,.08,C.red,6);for(const y of [.75,2.77,3.24])b.box(0,y,.19,2.18,.07,.08,C.red,6);for(const u of [-1.27,1.27])b.box(u,1.91,
.09,.22,3.02,.20,C.belt,24);b.box(0,3.48,.24,2.80,.20,.60,C.belt,24);for(let j=0;j<3;j++)b.box(0,.15+j*.12,1.20-j*.29,2.72,.16,.62,C.stone,24);});function render(
b,f){const s=S[f.properties.id];b.id=f.properties.pickId;if(b.lettering){const add=b.e.add;b.e.add=()=>{};try{b.lettering(s.number+'号楼',0,0,0,1,1,0,'#663d34');b.lettering(
'河仁苑',0,0,0,1,1,0,'#775749');}finally{b.e.add=add;}}
const [a,c,d,e]=s.corners,W=(Math.hypot(c[0]-a[0],c[1]-a[1])+Math.hypot(d[0]-e[0],d[1]-e[1]))/2,D=(Math.hypot(e[0]-a[0],e[1]-a[1])+Math.hypot(d[0]-c[0],d[1]-c[1]))/
2;const pt=(u,v,y=0)=>[(a[0]*(1-u)+c[0]*u)*(1-v)+(e[0]*(1-u)+d[0]*u)*v,y,(a[1]*(1-u)+c[1]*u)*(1-v)+(e[1]*(1-u)+d[1]*u)*v];const group=(name,fn)=>K.withProp(b.e,
'add',old=>function (k,...q){return old.call(this,'heren-'+s.number+'-'+name+'-'+k,...q);},fn);const mesh=(name,g,col,mat=24)=>{if(g.v.length)b.mesh('heren-'+s.number+
'-'+name,g,0,0,0,1,1,1,col,mat);};const openings=[];function face(name,p,q,count,entry,end=false){const w=Math.hypot(q[0]-p[0],q[1]-p[1]),r=-Math.atan2(q[1]-p[1],
q[0]-p[0]),holes=[];const entryX=entry&&!end?((s.entry[0]-p[0])*(q[0]-p[0])+(s.entry[1]-p[1])*(q[1]-p[1]))/w:w/2,entryBay=entry&&!end?Math.round(entryX/w*count-
.5):Math.floor(count/2);const datum=s.windowDatum||s.entry,rhythmX=entry&&!end?((datum[0]-p[0])*(q[0]-p[0])+(datum[1]-p[1])*(q[1]-p[1]))/w:w/2,rhythmBay=entry&&
!end?Math.round(rhythmX/w*count-.5):Math.floor(count/2);const centres=Array.from({length:count},(_,k)=>entry&&!end?(k<rhythmBay?rhythmX-(rhythmBay-k)*rhythmX/(
rhythmBay+.5):k>rhythmBay?rhythmX+(k-rhythmBay)*(w-rhythmX)/(count-rhythmBay-.5):rhythmX):(k+.5)*w/count);for(let floor=0;floor<3;floor++)for(let k=0;k<count;k++){
if(end&&floor===0&&!entry)continue;const door=entry&&floor===0&&k===entryBay;let x=door&&!end?entryX:centres[k];if(entry&&!end&&floor===0&&!door){const clearance=
Math.max(3.385,w/count);if(Math.abs(x-entryX)<clearance)x=entryX+Math.sign(x-entryX)*clearance;}
holes.push({x,w:door?2.25:(end?1.70:1.95),lo:door?.48:1.25+3.2*floor,hi:door?3.22:3.32+3.2*floor,door,floor,k});}
openings.push({face:name,positions:holes,observed:entry||end&&s.ends[name==='end0'?0:1],countFitted:count!==11&&count!==1});b.local(p[0],0,p[1],r,()=>{group(
name+'-wall',()=>{const levels=[.05,.95,6.95,s.eave,...holes.flatMap(h=>[h.lo,h.hi])].sort((a,b)=>a-b).filter((v,i,a)=>!i||v-a[i-1]>1e-7);for(let j=1;j<levels.length;
j++){const lo=levels[j-1],hi=levels[j];if(hi>s.eave)continue;const cuts=holes.filter(h=>h.lo<=lo+1e-7&&h.hi>=hi-1e-7).sort((a,b)=>a.x-b.x);let cursor=0;const part=
(u,v)=>{if(v-u>1e-7)b.box((u+v)/2,(lo+hi)/2,-.18,v-u,hi-lo,.36,hi<=.95?C.stone:!end&&lo>=6.95?C.plaster:C.brick,hi<=.95||!end&&lo>=6.95?24:30);};for(const h of cuts){
part(cursor,h.x-h.w/2);cursor=h.x+h.w/2;}part(cursor,w);}
for(const yy of [.96,3.63,6.83]){const doors=holes.filter(h=>h.door&&yy+.10>h.lo&&yy-.10<h.hi).sort((a,b)=>a.x-b.x);let cursor=0;for(const h of doors){const right=
h.x-h.w/2;if(right>cursor)b.box((cursor+right)/2,yy,.045,right-cursor,.20,.14,C.belt,24);cursor=h.x+h.w/2;}
if(cursor<w)b.box((cursor+w)/2,yy,.045,w-cursor,.20,.14,C.belt,24);}
b.box(w/2,s.eave-.14,.055,w,.18,.17,C.brick,30);if(!end){const riseAtWall=(s.crown-s.eave)*Math.pow(1-1/(1+1.36/D),1.48);b.box(w/2,s.eave+riseAtWall/2,-.05,w,
riseAtWall+.012,.18,C.red,6);}
for(let k=0;k<=count&&count>0;k++){const x=k===0?0:k===count?w:(centres[k-1]+centres[k])/2;if(end){if(k===0||k===count)b.box(x,s.eave/2,.07,.28,s.eave,.22,C.belt,
24);}else b.box(x,(s.eave+6.95)/2,.025,.28,s.eave-6.95,.17,C.brick,30);}});if(s.number===19&&name==='long1')group(name+'-plinth-joints',()=>{const joint=G.plane(
),gap=.012,lo=.055,mid=.46,hi=.855,clear=2.30,spans=[[.02,entryX-clear],[entryX+clear,w-.02]];const line=(x,y,width,height)=>b.mesh('unit-joint',joint,x,y,.006,
width,height,1,'#96998d',24);for(const [a,c]of spans)if(c>a){line((a+c)/2,mid,c-a,gap);const pitch=w/(count*2);for(let x=pitch;x<w;x+=pitch)if(x-gap/2>=a&&x+gap/
2<=c){line(x,(lo+mid-gap/2)/2,gap,mid-gap/2-lo);line(x,(mid+gap/2+hi)/2,gap,hi-mid-gap/2);}}});group(name+'-openings',()=>{for(const h of holes){const cy=(h.lo+
h.hi)/2,hh=h.hi-h.lo;b.box(h.x,cy,-.13,h.w,hh,.025,h.door?C.dark:C.glass,h.door?5:28);for(const x of [h.x-h.w/2,h.x-h.w/6,h.x+h.w/6,h.x+h.w/2])b.box(x,cy,.015,
.07,hh+.07,.11,C.red,6);for(const y of [h.lo,h.door?2.81:h.lo+.63,h.hi])b.box(h.x,y,.018,h.w+.06,.065,.12,C.red,6);if(h.door){for(const side of [-1,1])b.box(h.x+
side*h.w*.38,.92,.045,h.w*.22,.85,.14,C.red,6);}else {if(entry||end&&s.ends[name==='end0'?0:1]){for(const side of [-1,1])b.box(h.x+side*(h.w/2-.055),cy,-.09,.11,
hh,.22,C.brick,30);b.box(h.x,h.hi+.10,.055,h.w+.32,.20,.29,C.belt,24);}
b.box(h.x,h.lo-.07,.11,h.w+.22,.13,.35,C.brick,30);}}});if(end)group(name+'-frame',()=>{for(const x of [w/2-1.25,w/2+1.25])b.box(x,s.eave/2,.10,.26,s.eave,.23,C.belt,
24);});if(entry&&!end)group(name+'-porch',()=>{const x=entryX;for(const side of [-1,1]){b.box(x+side*1.78,2.02,.76,.53,3.10,1.53,C.brick,30);b.box(x+side*1.78,
.94,.80,.59,1.02,1.58,C.stone,24);for(let j=0;j<4;j++)b.box(x+side*1.78,3.39+j*.12,.81,.60+j*.08,.12,1.58+j*.05,C.brick,30);}
b.box(x,3.90,.78,4.34,.16,1.90,C.red,6);const cap=new G.Geometry(),cp=(u,v)=>[x+u,3.93+.45*Math.pow(1-v,1.4)+.10*Math.pow(Math.abs(u)/2.25,8),.02+v*1.85];for(
let k=0;k<10;k++)cap.quad(cp(-2.25,k/10),cp(-2.25,(k+1)/10),cp(2.25,(k+1)/10),cp(2.25,k/10));b.mesh('porch-tiles',cap,0,0,0,1,1,1,C.roof,2);for(let k=0;k<=18;k++)for(
let j=0;j<8;j++){const u=-2.22+k*4.44/18;b.beam(cp(u,j/8),cp(u,(j+1)/8),.035,C.tile,2);}
for(let j=0;j<4;j++)b.box(x,.075+j*.12,2.91-j*.31,4.30,.15,.66,C.stone,24);b.box(x,.38,1.015,4.30,.22,1.93,C.stone,24);if(s.number===20){const cheek=new G.Geometry(
),prof=[[1.94,.49],[2.31,.51],[3.55,.08]];for(const side of [-1,1]){const xl=x+(side<0?-2.53:2.15),xr=xl+.38;for(let j=1;j<prof.length;j++){const [za,ya]=prof[j-
1],[zb,yb]=prof[j];cheek.quad([xl,ya,za],[xl,yb,zb],[xr,yb,zb],[xr,ya,za]);cheek.quad([xl,0,za],[xr,0,za],[xr,0,zb],[xl,0,zb]);cheek.quad([xl,0,za],[xl,0,zb],[
xl,yb,zb],[xl,ya,za]);cheek.quad([xr,0,zb],[xr,0,za],[xr,ya,za],[xr,yb,zb]);}
const [za,ya]=prof[0],[zb,yb]=prof[prof.length-1];cheek.quad([xr,0,za],[xl,0,za],[xl,ya,za],[xr,ya,za]);cheek.quad([xl,0,zb],[xr,0,zb],[xr,yb,zb],[xl,yb,zb]);}
b.mesh('porch-stone-cheeks',cheek,0,0,0,1,1,1,C.stone,24);}
if(s.number===21){const cheek=b.geo('heren21-stair-cheek',()=>{const g=new G.Geometry(),prof=[[0,1.65],[0,3.24],[.18,3.24],[.65,1.94],[.65,1.65]],pt=(side,i)=>[
side*.19,prof[i][0],prof[i][1]];for(const side of [-1,1])for(let i=1;i<prof.length-1;i++){const tri=[pt(side,0),pt(side,i),pt(side,i+1)];g.tri(...(side>0?tri.reverse(
):tri));}
for(let i=0;i<prof.length;i++){const j=(i+1)%prof.length;g.quad(pt(-1,i),pt(1,i),pt(1,j),pt(-1,j));}
return g;});for(const side of [-1,1])b.mesh('porch-stone-cheek21',cheek,x+side*2.34,0,0,1,1,1,C.stone,24);}
const disk=new G.Geometry();for(let j=0;j<32;j++){const t=j*Math.PI/16,u=(j+1)*Math.PI/16;disk.tri([x,6.99,.13],[x+Math.cos(t)*.28,6.99+Math.sin(t)*.28,.13],[x+
Math.cos(u)*.28,6.99+Math.sin(u)*.28,.13]);}
b.mesh('number-disc',disk,0,0,0,1,1,1,'#d5d8cc',24);const digits={'0':[0,1,2,3,4,5],'1':[1,2],'2':[0,1,6,4,3],'9':[0,1,2,3,5,6]},segs=[[0,.14,.12,.028],[.07,
.075,.025,.13],[.07,-.075,.025,.13],[0,-.14,.12,.028],[-.07,-.075,.025,.13],[-.07,.075,.025,.13],[0,0,.12,.028]];[...String(s.number)].forEach((n,k)=>{for(const t of digits[
n]){const q=segs[t];b.box(x+(k-.5)*.18+q[0]*.8,6.99+q[1],.15,q[2]*.8,q[3],.02,C.dark,24);}});});if(entry&&end)group(name+'-end-entry',()=>{b.box(w/2,3.51,.36,
2.64,.20,.92,C.belt,24);for(let j=0;j<3;j++)b.box(w/2,.07+j*.14,1.25-j*.26,2.64,.16,.54,C.stone,24);});});}
const xy=p=>[p[0],p[2]];face('long0',xy(pt(1,0)),xy(pt(0,0)),s.bays,s.front===0);face('long1',xy(pt(0,1)),xy(pt(1,1)),s.bays,s.front===1);face('end0',xy(pt(0,0)),
xy(pt(0,1)),1,true,true);face('end1',xy(pt(1,1)),xy(pt(1,0)),s.ends[1]?1:0,s.number===20,true);const roof=new G.Geometry(),tiles=new G.Geometry(),gable=new G.Geometry(
),over=.68/D,umin=-.055/W,umax=1+.055/W;const roofY=v=>s.eave+(s.crown-s.eave)*Math.pow(Math.max(0,1-Math.abs(2*v-1)/(1+2*over)),1.48),rp=(u,v,up=0)=>pt(u,v,
roofY(v)+up);for(let j=0;j<32;j++){const v=-over+(1+2*over)*j/32,q=-over+(1+2*over)*(j+1)/32;roof.quad(rp(umin,v),rp(umin,q),rp(umax,q),rp(umax,v));for(let u=0;
u<=1;u+=.245/W)tiles.quad(rp(u-.032/W,v,.028),rp(u-.032/W,q,.028),rp(u+.032/W,q,.028),rp(u+.032/W,v,.028));}
for(const u of [0,1])for(let j=0;j<32;j++){const v=j/32,q=(j+1)/32,pts=[pt(u,v,s.eave-.15),pt(u,q,s.eave-.15),rp(u,q),rp(u,v)];if(u===1)pts.reverse();gable.quad(
...pts);}
mesh('gray-timber-gable-roof',roof,C.roof,2);tiles.detailWidth=.064;mesh('gray-tile-courses',tiles,C.tile,2);mesh('hard-gables',gable,C.brick,30);group(
'roof-trim',()=>{b.beam(rp(umin,.5,.11),rp(umax,.5,.11),.18,C.tile,2);for(const u of [umin,umax]){for(let j=0;j<32;j++)b.beam(rp(u,-over+(1+2*over)*j/32,.10),rp(
u,-over+(1+2*over)*(j+1)/32,.10),.13,C.tile,2);const p=rp(u,.5);b.box(p[0],p[1]+.28,p[2],.20,.42,.28,C.tile,2);}
for(const v of [-over,1+over]){const p=rp(0,v),q=rp(1,v);b.beam([p[0],s.eave-.13,p[2]],[q[0],s.eave-.13,q[2]],.14,C.red,6);for(let k=0;k<=Math.floor(W/.31);k++){
const u=k/Math.floor(W/.31),p2=rp(u,v),q2=pt(u,v<0?0:1,s.eave-.23);b.beam([p2[0],s.eave-.23,p2[2]],q2,.062,C.red,6);b.box(p2[0],s.eave-.18,p2[2],.095,.11,.095,C.green,
24);}}});mesh('ceiling',G.polygon(s.corners,s.eave-.20),C.plaster,24);if(s.number===20)for(const c of gallerySpecs.filter(c=>c.near===20))straightGallery(b,c);
return {id:f.properties.id,strategy:'south-heren-specific-v46',number:s.number,wallFootprint:s.number===20?'user-corrected-west-offset':'original-OSM-baseline',
depth:D,length:W,floors:3,storeyHeight:3.2,eave:s.eave,crown:s.crown,roofAxis:s.number===20?'north-south':'east-west',courtEntry:s.number===19?'south':s.number===
20?'east':'north',openings,heightMeasured:false,hiddenFacadesVerified:false};}
K.wrapRender(A,'render',f=>!!S[f.properties.id],(b,f)=>render(b,f));Y.SouthHeren46={ids:Object.keys(S),spec:S,links,gallerySpecs,straightGallery,galleryDoor,
render};const treeObstacles={'relation/12815350':{geometry:{type:'MultiPolygon',coordinates:[[[[57.878,636.86],[109.001,634.007],[108.318,622.615],[74.293,
624.103],[57.178,624.858],[57.878,636.86]]],[[[76.54083895612087,624.0044098009663],[72.04516104387915,624.2015901990336],[71.96190709802855,622.3034150805315],
[76.45758501027026,622.1062346824642],[76.54083895612087,624.0044098009663]]]]},bounds:[57.178,622.1062346824642,109.001,636.86]},'relation/12815351':{geometry:
{type:'MultiPolygon',coordinates:[[[[55.641,575.636],[72.243,574.714],[106.763,572.782],[106.08,561.39],[54.94,563.633],[55.641,575.636]]],[[[69.99649809071299,
574.8394159940751],[74.489501909287,574.588584005925],[74.59540874872816,576.4856300626562],[70.10240493015415,576.7364620508064],[69.99649809071299,
574.8394159940751]]]]},bounds:[54.94,561.39,106.763,576.7364620508064]},'relation/12815354':{geometry:{type:'MultiPolygon',coordinates:[[[[49.893,620.794],[
64.446,620.061],[62.926,598.864],[61.644,580.955],[47.083,581.699],[49.893,620.794]]],[[[55.641,575.636],[61.251,575.324],[61.644,580.955],[56.034,581.242],[
55.641,575.636]]],[[[54.243,620.575],[61.702,620.199],[62.05,624.644],[57.178,624.858],[57.559,631.393],[53.861,631.603],[53.451,624.972],[54.538,624.911],[
54.243,620.575]]],[[[63.086803422356965,601.1082464791904],[62.76519657764304,596.6197535208097],[64.66033804895933,596.4839639641527],[64.98194489367326,
600.9724569225334],[63.086803422356965,601.1082464791904]]]]},bounds:[47.083,575.324,64.98194489367326,631.603]},'relation/12815355':{geometry:{type:'Polygon',
coordinates:[[[56.3429,716.1596],[54.2134,686.4357],[65.5842,685.6211],[66.4946,698.3285],[68.1404,698.2106],[68.4491,702.5196],[66.8034,702.6375],[67.7138,
715.3449],[56.3429,716.1596]]]},bounds:[54.2134,685.6211,68.4491,716.1596]},'way/1153752222':{geometry:{type:'LineString',coordinates:[[115.42122,595.933],[
72.926,598.298],[72.243,574.714]]},bounds:[72.243,574.714,116.158,598.298]},'way/1153752223':{geometry:{type:'LineString',coordinates:[[72.926,598.298],[74.293,
624.103]]},bounds:[72.926,598.298,74.293,624.103]},'way/1153752224':{geometry:{type:'LineString',coordinates:[[72.926,598.298],[62.926,598.864]]},bounds:[62.926,
598.298,72.926,598.864]}};const samplingData=D=>({...D,features:D.features.map(f=>{const q=treeObstacles[f.properties.id];return q?{...f,geometry:q.geometry,
properties:{...f.properties,bounds:q.bounds}}:f;})});if(Y.Vegetation33){const gen=Y.Vegetation33.generate,mc=Y.Vegetation33.makeClear;Y.Vegetation33.generate=D=>
gen(samplingData(D)).map(t=>t.id===815054?{...t,point:[80,613.8]}:t);Y.Vegetation33.makeClear=D=>mc(samplingData(D));}})();(function south24Visual46(){const ID=
'relation/12815353';const P24={centre:[90.22475,731.55075],rotation:.04968380779364279,W:51.20,D:11.72268,roofW:52.60,roofD:13.12,entryX:-.2689879493069703,
entryZ:-5.861341664510534,faceSkew:.00585045,wallRing:[[-25.54579855,6.01097703],[25.65525966,5.71142447],[25.53941388,-5.71142447],[-.26898795,-5.86134166],[-
25.64887499,-6.01097703],[-25.54579855,6.01097703]]};const H={base:.45,floor:3.2,eave:10.10,ridge:12.85};const C={brick:'#91968f',stone:'#b3b4a7',roof:'#69716e',
tile:'#8d9589',red:'#863a33',glass:'#5b706c',green:'#3e685d'};const roofY=v=>H.eave+(H.ridge-H.eave)*Math.pow(Math.max(0,1-Math.abs(v)/(P24.roofD/2)),1.43);
function render(b,f){b.id=f.properties.pickId;const frameKey='v30-recessFrametrue';if(b.e.buckets&&!b.e.buckets.has(frameKey)){const add=b.e.add;b.e.add=(key,
geometry)=>{if(key==='recessFrametrue'&&!b.e.buckets.has(frameKey))b.e.buckets.set(frameKey,{geometry:{v:new Float32Array(geometry.v)},detailWidth:geometry.detailWidth||
0,instances:[]});};try{b.window(0,0,0,1,1);}finally{b.e.add=add;}}
const add=b.e.add;b.e.add=()=>{};try{b.lettering('24号楼',0,0,0,1,1,0,'#663d34');b.lettering('全球健康发展研究院',0,0,0,1,1,0,'#775749');}finally{b.e.add=add;}
b.local(P24.centre[0],0,P24.centre[1],P24.rotation,()=>{const ground={type:'Polygon',coordinates:[P24.wallRing]};b.mesh('south24-ground-plinth-walls',F.walls(
ground,0,.6),0,0,0,1,1,1,C.stone,10);b.mesh('south24-ground-plinth-top',F.surface(ground,.6),0,0,0,1,1,1,C.stone,10);b.mesh('south24-original-ground-walls',F.walls(
ground,.5,H.eave),0,0,0,1,1,1,C.brick,30);b.mesh('south24-wall-top',F.surface(ground,H.eave),0,0,0,1,1,1,C.brick,30);for(const side of [-1,1])b.local(0,0,side*
P24.D/2,side<0?Math.PI-P24.faceSkew:P24.faceSkew,()=>{for(const y of [.85,9.94])b.box(0,y,.10,P24.W,.19,.22,C.stone,10);for(let k=-6;k<=6;k++)for(let fl=0;fl<3;
fl++){if(side<0&&k===0&&fl===0)continue;K.southWindow(b,C,k*3.58,1.88+H.floor*fl,.105,1.85,1.95);}
for(const k of [-6.5,-4.5,-2.5,-.5,.5,2.5,4.5,6.5])b.box(k*3.58,5.23,.20,.29,9.63,.27,C.stone,10);});K.southRoof(b,'south24-',C,0,0,P24.roofW,P24.roofD,H.eave,H.ridge-
H.eave,'main',P24.W);for(const side of [-1,1]){if(side===1)makeSouthHallGable(b,'south24',C,P24,side,true,false);const x=side*(P24.roofW/2-.15);for(const [a,c]of [
[[x,12.95,0],[x-side*.10,13.16,0]],[[x-side*.10,13.16,0],[x-side*.42,13.25,0]],[[x-side*.42,13.25,0],[x-side*.63,13.13,0]]])b.beam(a,c,.13,C.tile,2);}
Y.SouthHeren46.galleryDoor(b,-P24.W/2,0,-Math.PI/2);b.local(P24.entryX,0,P24.entryZ-.13,Math.PI-P24.faceSkew,()=>{b.box(0,1.85,.10,2.9,2.8,.16,C.red,6);b.box(0,
2.10,.20,2.65,2.0,.05,C.glass,5);for(const x of [-1.04,0,1.04])b.box(x,1.87,.25,.09,2.66,.08,C.red,6);b.box(0,2.98,.25,2.85,.11,.08,C.red,6);b.box(0,.71,.25,
2.83,.09,.08,C.red,6);for(const x of [-1.75,1.75])b.box(x,1.87,.37,.38,3.0,.73,C.brick,30);K.southRoof(b,'south24-',C,0,.58,4.4,1.45,3.5,.55,'north-entry',P24.W);
for(let j=0;j<3;j++)b.box(0,.08+j*.12,1.28-j*.31,4.12,.16,.64,C.stone,10);});});return {id:ID,strategy:'south24-independent-hard-gable',floors:3,storeyHeight:
3.2,totalHeightApproximate:13,heightIsSurvey:false,roof:'two-curved-slopes-with-ridge',eastGable:'three-decorative-eaves-arched-entry-and-balcony',northEntry:
'courtyard',planFit:true,allFacadesVerified:false};}
K.wrapRender(A,'render',f=>f.properties.id===ID,(b,f)=>render(b,f));Y.South24Visual46={id:ID,render,plan:P24,height:H,roofY};})();})(YY);
