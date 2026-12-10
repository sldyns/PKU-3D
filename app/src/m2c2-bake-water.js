/* Consolidated Stage-1 bake water & Yannan terrain/tree builders (yannan268..water866). */
(function (Y){'use strict';const {Geo:G,M,Footprints:F,M2c2BakeKit:K,Architecture30:A}=Y;const P=Y.Builder.prototype;
// --- yannan268-details & yannan268-stairs201 ---
(function yannan268(){const ID='way/866277606';function closeCuts(f,roof,add){const ring=f.geometry.coordinates[0],mesh=new G.Geometry(),cross=(a,b)=>a[0]*b[1]-
a[1]*b[0];const height=(t,p)=>{const a=t[0],u=[t[1][0]-a[0],t[1][2]-a[2]],v=[t[2][0]-a[0],t[2][2]-a[2]],q=[p[0]-a[0],p[1]-a[2]],det=cross(u,v),s=cross(q,v)/det,
r=cross(u,q)/det;return {inside:s>=-1e-5&&r>=-1e-5&&s+r<=1.00001,y:a[1]+s*(t[1][1]-a[1])+r*(t[2][1]-a[1])};};for(let edge=0;edge<ring.length-1;edge++){const a=
ring[edge],z=ring[edge+1],d=[z[0]-a[0],z[1]-a[1]],at=t=>[a[0]+d[0]*t,a[1]+d[1]*t],cuts=[0,1];for(const tri of roof)for(let k=0;k<3;k++){const p=tri[k],q=tri[(k+
1)%3],v=[q[0]-p[0],q[2]-p[2]],det=cross(d,v);if(Math.abs(det)<1e-9)continue;const w=[p[0]-a[0],p[2]-a[1]],t=cross(w,v)/det,u=cross(w,d)/det;if(t>0&&t<1&&u>=-
1e-6&&u<=1.000001)cuts.push(t);}
cuts.sort((a,b)=>a-b);for(let k=1;k<cuts.length;k++){const lo=cuts[k-1],hi=cuts[k];if(hi-lo<1e-7)continue;const mid=at((lo+hi)/2),cand=roof.filter(t=>height(t,
mid).inside);if(!cand.length)continue;const tri=cand.sort((a,b)=>height(b,mid).y-height(a,mid).y)[0],p=at(lo),q=at(hi),hp=height(tri,p).y,hq=height(tri,q).y;
const pts=[[p[0],.03,p[1]],[q[0],.03,q[1]],[q[0],hq,q[1]],[p[0],hp,p[1]]],len=Math.hypot(...d);if(F.inside([mid[0]-d[1]/len*.003,mid[1]+d[0]/len*.003],f.geometry))pts.reverse(
);mesh.quad(...pts);}}
if(mesh.v.length)add('yannan268-cut-wall-shell',mesh,'#a4a49b',18,268);}
K.wrapRender(A,'render',f=>f.properties.id===ID,function (b,f,add,prev){const names=['heritageDoor','heritageRoof','box'],saved=names.map(n=>b[n]),own=names.map(
n=>Object.hasOwn(b,n)),roofFaces=[],eAdd=b.e.add;b.e.add=function (k,g,m,c,p,uv){if(p[0]===19)for(let i=0;i<g.v.length;i+=24){const t=[0,8,16].map(j=>M.apply(m,
[...g.v.slice(i+j,i+j+3),1]).slice(0,3));if(Math.abs((t[1][0]-t[0][0])*(t[2][2]-t[0][2])-(t[1][2]-t[0][2])*(t[2][0]-t[0][0]))>1e-7)roofFaces.push(t);}return eAdd.call(
this,k,g,m,c,p,uv);};b.box=function (x,y,z,w,h,d,...args){if(Math.abs(x)<.25&&Math.abs(y-1.93)<1e-6&&Math.abs(w-.11)<1e-6&&Math.abs(h-3.12)<1e-6&&Math.abs(d-.11)<
1e-6)return;return saved[2].call(this,x,y,z,w,h,d,...args);};b.heritageDoor=function (x,y,z,w=1.3,h=2.5,r=0){this.local(x,y,z,r,()=>{const bx=(key,x,y,z,w,h,d,c,
mat=20)=>this.heritageBox('yannan268-'+key,x,y,z,w,h,d,c,mat,.92),wood='#8d3928',edge='#733327',glass='#617572';bx('door-reveal',0,h/2,0,w+.17,h+.18,.22,
'#4a4e46',18);bx('single-lower-panel',0,h*.19,.14,w*.91,h*.38,.09,wood);bx('single-glass',0,h*.625,.16,w*.77,h*.49,.028,glass,5);for(const s of [-1,1])bx(
'door-stile',s*w*.465,h/2,.18,w*.07,h,.13,wood);for(const yy of [h*.025,h*.375,h*.89,h*.98])bx('door-rail',0,yy,.18,w,.07,.13,wood);const rect=(key,cx,cy,rw,rh)=>
{for(const s of [-1,1]){bx(key,cx+s*rw/2,cy,.23,.026,rh,.04,edge);bx(key,cx,cy+s*rh/2,.23,rw,.026,.04,edge);}};rect('leaf-lattice',0,h*.63,w*.52,h*.46);rect(
'leaf-inner-lattice',0,h*.63,w*.35,h*.40);bx('upper-transom-glass',0,h*1.045,.13,w*.88,h*.16,.035,glass,5);for(const s of [-1,1])bx('transom-frame',s*w*.475,h*
1.045,.19,.07,h*.23,.12,wood);for(const yy of [h*.94,h*1.15])bx('transom-frame',0,yy,.19,w,.085,.12,wood);rect('transom-lattice',0,h*1.045,w*.68,h*.095);bx(
'lever-plate',-w*.40,h*.36,.255,.055,.13,.035,'#b2aa88',9);bx('lever',-w*.355,h*.36,.28,.15,.025,.055,'#b2aa88',9);this.box(0,-.045,.1,w+.4,.16,.47,'#b3b4a9',10,
.2);for(let i=0;i<3;i++){const top=-y+(i+1)*y/3,front=.32+(2-i)*.30;bx('entry-step',0,(-y+top)/2,front-.15,w+.55,top+y,.30,'#b3b4a9',10);}});};b.heritageRoof=
function (x,y,z,w,d,h,kind,col,detailed,part){const profile=t=>(1+Math.cos(2*Math.PI*t))/2;return K.withProps([[this,'mesh',oldMesh=>function (k,g,x,y,z,sx,sy,
sz,...a){if(k==='heritage-roof-gable'){k='yannan268-roll-roof';g=this.geo(k,()=>{const q=new G.Geometry();for(let i=0;i<48;i++){const a=-.5+i/48,c=-.5+(i+1)/48;
q.quad([-.5,profile(a),a],[-.5,profile(c),c],[.5,profile(c),c],[.5,profile(a),a]);}return q;});}else if(k==='heritage-gable-wall'){const right=x>0;k=
'yannan268-roll-gable-'+(right?'right':'left')+'-'+d.toFixed(4);g=this.geo(k,()=>{const q=new G.Geometry();for(let i=0;i<48;i++){const a=-.5+i/48,c=-.5+(i+1)/48,
pts=[[0,0,a],[0,0,c],[0,profile(c*sz/d),c],[0,profile(a*sz/d),a]];if(right)pts.reverse();q.quad(...pts);}return q;});y+=.09;}else if(k==='heritage-eave-tile')y=
profile(z/d)*h;return oldMesh.call(this,k,g,x,y,z,sx,sy,sz,...a);}],[this,'beam',oldBeam=>function (a,c,...args){if(Math.abs(a[1]-h-.03)<1e-5&&Math.abs(c[1]-h-
.03)<1e-5)return;return oldBeam.call(this,a,c,...args);}]],()=>saved[1].call(this,x,y,z,w,d,h,kind,col,detailed,part));};let result;try{result=prev.call(this,b,
f,add);}finally{names.forEach((n,i)=>{if(own[i])b[n]=saved[i];else delete b[n];});b.e.add=eAdd;}
closeCuts(f,roofFaces,add);return result;});Y.Yannan268Details={id:ID};const width=3.55,back=.335,front=1.365,run=(front-back)/3,near=(a,b)=>Math.abs(a-b)<1e-6;
K.wrapRender(A,'render',f=>f.properties.id===ID&&f.properties.pickId===268,function (b,f,add,prev){let anchor,steps=0,slabs=0;return K.withProps([[b,
'heritageBox',oldH=>function (key,x,y,z,w,h,d,...args){if(key==='yannan268-door-reveal'){if(anchor||!near(w,1.49)||!near(h,2.68)||!near(d,.22))throw Error(
'Yannan268 stair door registration');anchor={point:this.world([0,0,0]),rotation:this.rotation};}
if(key==='yannan268-entry-step'){const i=steps++;if(!anchor||i>2||!near(w,1.87)||!near(d,.30)||!near(h,.15*(i+1)))throw Error('Yannan268 stair registration');w=
width;d=run;z=back+(2.5-i)*run;}
return oldH.call(this,key,x,y,z,w,h,d,...args);}],[b,'box',oldB=>function (x,y,z,w,h,d,...args){if(near(y,.35)&&near(h,.21)&&near(d,1.43)&&args[0]==='#b3b4a9'&&
args[1]===10&&near(args[2],.25)){if(++slabs!==1||!anchor||!near(this.rotation,anchor.rotation))throw Error('Yannan268 veranda registration');const dx=anchor.point[
0]-this.origin[0],dz=anchor.point[2]-this.origin[2],c=Math.cos(this.rotation),s=Math.sin(this.rotation),cx=dx*c-dz*s,cz=dx*s+dz*c;const left=x-w/2,right=x+w/2,
rear=z-d/2,a=cx-width/2,q=cx+width/2,notch=cz+back;if(!(left<a&&q<right&&rear<notch)||!near(z+d/2,cz+front))throw Error('Yannan268 veranda bounds');const pH=y+h/
2,pY=pH/2;oldB.call(this,(left+a)/2,pY,z,a-left,pH,d,...args);oldB.call(this,(q+right)/2,pY,z,right-q,pH,d,...args);return oldB.call(this,cx,pY,(rear+notch)/2,
width,pH,notch-rear,...args);}
return oldB.call(this,x,y,z,w,h,d,...args);}]],()=>{const result=prev.call(this,b,f,add);if(!anchor||steps!==3||slabs!==1)throw Error(
'Yannan268 incomplete stair registration');return result;});});Y.Yannan268Stairs201={id:ID,width,back,front,run};})();
// --- trees-v46 ---
(function treesV46(){const palette={broad:['#597b49','#68884e','#718d55'],spreading:['#587748','#63814a','#789057'],upright:['#647e42','#718a47','#7e9352'],pine:
['#486b4d','#527655','#5a7e59'],cypress:['#466a4f','#507455','#597b59'],willow:['#729454','#7f9c5e','#6a8a4e']};const seedOf=n=>Math.imul(n^0x31f90ad,0x45d9f3b)>>>0;
function geometry(type,variant,lod=0){const R=M.rng(460913+variant*179+type.length*131),wood=new G.Geometry(),light=new G.Geometry(),shade=new G.Geometry(),
lobes=[];const pine=type==='pine',cypress=type==='cypress',willow=type==='willow',upright=type==='upright',wide=type==='spreading';const crownWidth=cypress?.20:
upright?.30:wide?.43:willow?.43:.37;function stem(a,b,r0,r1,n=8){if(lod)n=lod===1?6:4;const dir=M.norm(M.sub(b,a)),side=M.norm(M.cross(dir,Math.abs(dir[1])>.95?
[1,0,0]:[0,1,0])),up=M.cross(dir,side);for(let j=0;j<n;j++){const a0=j*Math.PI*2/n,a1=(j+1)*Math.PI*2/n,rad=(ang,r)=>M.add(M.mul(side,Math.cos(ang)*r),M.mul(up,
Math.sin(ang)*r));wood.quad(M.add(a,rad(a0,r0)),M.add(a,rad(a1,r0)),M.add(b,rad(a1,r1)),M.add(b,rad(a0,r1)));}
for(let j=1;j<n-1;j++){const rad=i=>M.add(b,M.add(M.mul(side,Math.cos(i*Math.PI*2/n)*r1),M.mul(up,Math.sin(i*Math.PI*2/n)*r1)));wood.tri(rad(0),rad(j),rad(j+1));
}}
const lean=[(R()-.5)*.045,0,(R()-.5)*.045],trunk=[[0,0,0],[lean[0]*.2,.22,lean[2]*.2],[lean[0]*.7,.43,lean[2]*.7],[lean[0],.66,lean[2]],[lean[0]*1.2,.91,lean[2]*
1.2]];for(let i=0;i<4;i++)stem(trunk[i],trunk[i+1],[.027,.020,.014,.007][i],[.020,.014,.007,.0025][i],10);const roots=M.rng(460917+variant*179+type.length*131);
stem([0,0,0],M.lerp(trunk[0],trunk[1],.32),.034,.025,10);for(let j=0;j<5;j++){const a=j*Math.PI*2/5+variant*.49,reach=.048+roots()*.016;stem([0,.038,0],[Math.cos(
a)*reach,.008,Math.sin(a)*reach],.014,.0035,8);}
const trunkAt=y=>{let k=0;while(k<trunk.length-2&&y>trunk[k+1][1])k++;return M.lerp(trunk[k],trunk[k+1],(y-trunk[k][1])/(trunk[k+1][1]-trunk[k][1]));};const limbCount=
cypress?11:pine?9:7;for(let j=0;j<limbCount;j++){const ang=j*2.399+variant*.49+(R()-.5)*.43,level=cypress?.19+j*.058:pine?.33+j*.058:.43+j*.047;const radial=
crownWidth*(cypress?(1-(level-.15)*.83):pine?(1-(level-.30)*.62):(.75+R()*.22));const start=trunkAt(level),elbow=[Math.cos(ang)*radial*.56,level+(pine?.025:.10),
Math.sin(ang)*radial*.56],end=[Math.cos(ang)*radial,level+(willow?.10:pine?.03:.18+R()*.045),Math.sin(ang)*radial];const bBase=.0115*(1-j/(limbCount*1.5)),bElb=
bBase*.60;stem(start,elbow,bBase,bElb);stem(elbow,end,bElb,bElb*.40);const tips=[];for(const sign of [-1,1]){const a=ang+sign*(.38+R()*.25),tip=[end[0]*.83+Math.cos(
a)*radial*.29,end[1]+(willow?-.08:pine?.025:.055),end[2]*.83+Math.sin(a)*radial*.29];stem(M.lerp(elbow,end,.64),tip,bElb*.48,.0009);tips.push(tip);}
if(willow){const droop=[end[0]*1.03,end[1]-.24,end[2]*1.03];stem(end,droop,.0024,.0007);tips.push(M.lerp(end,droop,.6));}
lobes.push({center:M.lerp(elbow,end,.72),rx:radial*.39,ry:willow?.17:pine?.064:cypress?.093:.13,rz:radial*.39,tips});}
lobes.push({center:[lean[0],.91,lean[2]],rx:cypress?.10:upright?.15:.16,ry:.115,rz:cypress?.10:.15,tips:[]});const count=cypress?540:pine?540:willow?500:480,
innerCount=pine?72:cypress?96:willow?100:120;const ratio=lod===1?.60:lod===2?.32:1,stretch=1/Math.sqrt(ratio);const addSprays=(nSprays,outer)=>{for(let i=0;i<
nSprays;i++){const l=lobes[i%lobes.length],a=R()*Math.PI*2,u=R()*2-1,r=outer?Math.pow(R(),.45):Math.sqrt(R()),q=Math.sqrt(1-u*u);const baseC=outer?l.center:M.lerp(
trunkAt(l.center[1]),l.center,.58+R()*.18),scale=outer?1:.55,scaleY=outer?1:.72;const center=[baseC[0]+Math.cos(a)*q*l.rx*r*scale,baseC[1]+u*l.ry*r*scaleY,baseC[
2]+Math.sin(a)*q*l.rz*r*scale];const n=M.norm([R()-.5,.1+R()*.62,R()-.5]),side=M.norm(M.cross(n,Math.abs(n[1])>.95?[1,0,0]:[0,1,0])),up=M.cross(n,side);const size=
outer?((pine||cypress?.019:.026)+R()*(pine||cypress?.014:.018)):((pine||cypress?.018:.024)+R()*.012);const aspect=outer?(willow?1.3:1):(willow?1.65:pine?.48:
cypress?.72:upright?1.16:1);const g=(i%3===0)===outer?shade:light;if((i*37)%nSprays>=nSprays*ratio)continue;const pt=(x,y)=>M.add(center,M.add(M.mul(side,x*size*
stretch),M.mul(up,y*size*stretch*aspect)));g.quad(pt(-1,-1),pt(1,-1),pt(1,1),pt(-1,1),n);}};addSprays(count,true);addSprays(innerCount,false);let radius=0;for(
const g of [wood,light,shade])for(let i=0;i<g.v.length;i+=8)radius=Math.max(radius,Math.hypot(g.v[i],g.v[i+2]));if(!lod){const alts=[geometry(type,variant,1),
geometry(type,variant,2)];for(const name of ['wood','light','shade']){const orig={wood,light,shade}[name],lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-
Infinity,-Infinity];for(let i=0;i<orig.v.length;i+=8)for(let j=0;j<3;j++){lo[j]=Math.min(lo[j],orig.v[i+j]);hi[j]=Math.max(hi[j],orig.v[i+j]);}
orig.qualityRole='tree';orig.qualityLods=alts.map(a=>{const g=a[name];for(let i=0;i<g.v.length;i+=8)for(let j=0;j<3;j++)g.v[i+j]=Math.max(lo[j],Math.min(hi[j],g.v[
i+j]));return g;});}}
return {wood,light,shade,radius,leafCards:count+innerCount};}
function tree(x,z,h=12,type='broad',id,metadata={}){type=palette[type]?type:'broad';const old=[this.origin,this.rotation,this.id,this.anim],R=M.rng(seedOf(id)),
variant=id%6,key='tree46-'+type+'-'+variant;this.origin=[x,0,z];this.rotation=R()*Math.PI*2;this.id=id;this.anim=0;try{const bundle=this.cache[key]||(this.cache[
key]=geometry(type,variant)),evg=type==='pine'||type==='cypress';this.mesh(key+'-wood',bundle.wood,0,0,0,h,h,h,type==='pine'?'#766b59':'#766f60',6);this.anim=1;
this.mesh(key+'-shade',bundle.shade,0,0,0,h,h,h,palette[type][0],evg?46:45);this.mesh(key+'-light',bundle.light,0,0,0,h,h,h,palette[type][1+id%2],evg?46:45);
this.registry.set(id,{id,name:evg?'松柏类树冠 · 景观近似':type==='willow'?'垂枝树冠 · 景观近似':'阔叶树冠 · 景观近似',en:'Evidence-guided canopy, approximate individual tree',type:
'tree',zone:metadata.zoneLabel||'校园绿化',center:[x,0,z],h,radius:h*bundle.radius,level:'航片树群范围 · 单株近似',source:'visit',desc:
'按原生航片中的树带和空地关系配置，树种类型参考校方植物资料。树干落点、树高和单株树种未经普查；枝叶形态与季节变化为程序表达。',materials:'分叉树干、细枝、分层叶簇',detail:metadata.basis||'树群范围有据；不代表单株测绘。'});}finally{[this.origin,this.rotation,
this.id,this.anim]=old;}}
P.tree=tree;Y.Trees46={geometry,tree,seedOf};})();
// --- pond-terrain-profile & water244 / water866 / water280 / water358 ---
(function pondTerrainAndWaters(){function createTerrainProfile(sourceRing){const bb=[Math.min(...sourceRing.map(p=>p[0])),Math.min(...sourceRing.map(p=>p[1])),
Math.max(...sourceRing.map(p=>p[0])),Math.max(...sourceRing.map(p=>p[1]))];let terrain=[];const begin=()=>{terrain=[];};function observe(g){for(let i=0;i<g.v.length;
i+=24){const p=[0,8,16].map(k=>g.v.slice(i+k,i+k+3));if(Math.max(...p.map(v=>v[0]))<bb[0]||Math.min(...p.map(v=>v[0]))>bb[2]||Math.max(...p.map(v=>v[2]))<bb[1]||
Math.min(...p.map(v=>v[2]))>bb[3])continue;const a=p[0],b=p[1],c=p[2],den=(b[0]-a[0])*(c[2]-a[2])-(c[0]-a[0])*(b[2]-a[2]);if(Math.abs(den)>1e-10&&g.v[i+4]>0)terrain.push(
{p,den});}}
const yAt=(t,x,z)=>{const [a,b,c]=t.p,u=((x-a[0])*(c[2]-a[2])-(c[0]-a[0])*(z-a[2]))/t.den,v=((b[0]-a[0])*(z-a[2])-(x-a[0])*(b[2]-a[2]))/t.den;return a[1]+u*(b[1]-
a[1])+v*(c[1]-a[1]);};function segments(a,b){const spans=[],dx=b[0]-a[0],dz=b[1]-a[1];for(const t of terrain){let lo=0,hi=1;const s=Math.sign(t.den);for(let j=0;
j<3;j++){const p=t.p[j],q=t.p[(j+1)%3],v0=s*((q[0]-p[0])*(a[1]-p[2])-(q[2]-p[2])*(a[0]-p[0])),dv=s*((q[0]-p[0])*dz-(q[2]-p[2])*dx);if(Math.abs(dv)<1e-12){if(v0<
-1e-8){hi=-1;break;}}else if(dv>0)lo=Math.max(lo,-v0/dv);else hi=Math.min(hi,-v0/dv);}
if(hi-lo>1e-9){const y0=yAt(t,...a),dy=yAt(t,...b)-y0;spans.push({lo,hi,y0,dy});}}
const ts=[0,1];for(const s of spans)ts.push(Math.max(0,s.lo),Math.min(1,s.hi));for(let i=0;i<spans.length;i++)for(let j=i+1;j<spans.length;j++){const p=spans[i],
q=spans[j],d=p.dy-q.dy;if(Math.abs(d)>1e-10){const t=(q.y0-p.y0)/d;if(t>Math.max(p.lo,q.lo)+1e-9&&t<Math.min(p.hi,q.hi)-1e-9)ts.push(t);}}
const n=Math.ceil(Math.hypot(dx,dz)/.75);for(let j=1;j<n;j++)ts.push(j/n);const cuts=[...new Set(ts.map(t=>Math.round(t*1e10)/1e10))].sort((a,b)=>a-b),nodes=[];
for(let i=1;i<cuts.length;i++){const lo=cuts[i-1],hi=cuts[i],mid=(lo+hi)/2,cover=spans.filter(s=>mid>=s.lo-1e-9&&mid<=s.hi+1e-9);if(!cover.length)throw Error(
'Pond outer bank has no captured terrain support');const top=cover.reduce((a,b)=>a.y0+a.dy*mid>b.y0+b.dy*mid?a:b);nodes.push({t:lo,y:top.y0+top.dy*lo},{t:hi,y:
top.y0+top.dy*hi});}
const simp=[];for(const p of nodes){const last=simp.at(-1);if(last&&Math.abs(last.t-p.t)<1e-10&&Math.abs(last.y-p.y)<1e-9)continue;simp.push(p);while(simp.length>=
3){const [a,b,c]=simp.slice(-3),dt=c.t-a.t;if(b.t-a.t<=1e-10||c.t-b.t<=1e-10||Math.abs((b.y-a.y)*dt-(c.y-a.y)*(b.t-a.t))>1e-9*dt)break;simp.splice(simp.length-2,
1);}}
return simp;}
return {begin,observe,segments};}
Y.PondTerrainProfile={create:createTerrainProfile};const w244Id='way/679485580',w244Pick=244,w244F=Y.CAMPUS.features.find(f=>f.properties.id===w244Id&&f.properties.pickId===
w244Pick);const w244Ring=w244F.geometry.coordinates[0],w244Sign=Math.sign(F.area(w244Ring)),H244={bottom:-1.35,water:-.85,shoulder:.08,top:.16},w244W=.38;const w244Edges=
w244Ring.slice(1).map((b,i)=>{const a=w244Ring[i],dx=b[0]-a[0],dz=b[1]-a[1],l=Math.hypot(dx,dz);return {a,b,n:[-dz/l*w244Sign,dx/l*w244Sign]};});const w244Outer=
w244Edges.map((e,i)=>{const p=w244Edges[(i+w244Edges.length-1)%w244Edges.length],nx=e.n[0]+p.n[0],nz=e.n[1]+p.n[1],s=w244W/(1+e.n[0]*p.n[0]+e.n[1]*p.n[1]);
return [e.a[0]-nx*s,e.a[1]-nz*s];}).concat([null]).map((p,i,a)=>p||a[0]);function clipConvex(g,edges){const out=new G.Geometry();let changed=false;const bb=[
Math.min(...edges.map(e=>e.a[0])),Math.min(...edges.map(e=>e.a[1])),Math.max(...edges.map(e=>e.a[0])),Math.max(...edges.map(e=>e.a[1]))];const area=p=>{let sum=
0;for(let i=1;i+1<p.length;i++)sum+=Math.hypot(...M.cross(p[i].slice(0,3).map((v,j)=>v-p[0][j]),p[i+1].slice(0,3).map((v,j)=>v-p[0][j])))/2;return sum;};const half=
(poly,e,inside)=>K.polyClipFn(poly,p=>((p[0]-e.a[0])*e.n[0]+(p[2]-e.a[1])*e.n[1])*(inside?1:-1));const emit=p=>{for(let j=1;j+1<p.length;j++)if(area([p[0],p[j],
p[j+1]])>1e-10)out.v.push(...p[0],...p[j],...p[j+1]);};for(let i=0;i<g.v.length;i+=24){const tri=[g.v.slice(i,i+8),g.v.slice(i+8,i+16),g.v.slice(i+16,i+24)],xs=
tri.map(p=>p[0]),zs=tri.map(p=>p[2]);if(Math.min(...xs)>bb[2]||Math.max(...xs)<bb[0]||Math.min(...zs)>bb[3]||Math.max(...zs)<bb[1]){out.v.push(...g.v.slice(i,i+
24));continue;}
let inner=tri;for(const e of edges)inner=half(inner,e,true);if(inner.length<3||area(inner)<1e-10){out.v.push(...g.v.slice(i,i+24));continue;}
changed=true;let remain=tri;for(const e of edges){emit(half(remain,e,false));remain=half(remain,e,true);if(remain.length<3)break;}}
if(!changed)return g;if(g.detailWidth!==undefined)out.detailWidth=g.detailWidth;return out;}
function createClip(sourceRing){const s=Math.sign(F.area(sourceRing)),pts=sourceRing.slice(0,-1),cr=(a,b,c)=>(b[0]-a[0])*(c[1]-b[1])-(b[1]-a[1])*(c[0]-b[0]);
const convex=pts.every((p,i)=>cr(p,pts[(i+1)%pts.length],pts[(i+2)%pts.length])*s>=-1e-9);const pieces=convex?[sourceRing]:F.capTriangles([sourceRing]).map(t=>[
...t,t[0]]);const sets=pieces.map(r=>{const sgn=Math.sign(F.area(r));return r.slice(1).map((b,i)=>{const a=r[i],dx=b[0]-a[0],dz=b[1]-a[1],l=Math.hypot(dx,dz);
return {a,b,n:[-dz/l*sgn,dx/l*sgn]};});});const bb=[Math.min(...pts.map(p=>p[0])),Math.min(...pts.map(p=>p[1])),Math.max(...pts.map(p=>p[0])),Math.max(...pts.map(
p=>p[1]))];return function (g){let overlap=false;for(let i=0;i<g.v.length;i+=24){const xs=[g.v[i],g.v[i+8],g.v[i+16]],zs=[g.v[i+2],g.v[i+10],g.v[i+18]];if(Math.min(
...xs)<=bb[2]&&Math.max(...xs)>=bb[0]&&Math.min(...zs)<=bb[3]&&Math.max(...zs)>=bb[1]){overlap=true;break;}}
return overlap?sets.reduce((m,e)=>clipConvex(m,e),g):g;};}
const w244Clip=createClip(w244Ring),w244Prof=createTerrainProfile(w244Outer);let w244Active=false,w244Last=[];const w244Desc={id:w244Id,ring:w244Ring,clip:
w244Clip,observe:w244Prof.observe,begin(){w244Prof.begin();w244Active=false;w244Last=[];}};const groundKey=(k,p)=>(k==='box'&&p[1]===999999)||
/^(ground-plate-.*-(top|sides)|geographic-basemap|campus-land|mapped-green|lawn-\d+|footpaths|roads|road-plazas|route-\d+|xiaojing42-hill)$/.test(k);const withCuts=
(engine,descs,fn)=>{const prev=engine.add;let serial=0;for(const d of descs)d.begin?.();engine.add=function (k,g,m,c,p,uv){if(groundKey(k,p)){const id=m.every((
v,i)=>v===(i%5===0?1:0)),world=id?g:K.worldMesh(g,m);if(p[0]!==17&&!k.startsWith('route-'))for(const d of descs)d.observe?.(world);const cut=descs.reduce((mesh,
d)=>d.clip(mesh),world);if(cut!==world)return prev.call(this,k+'-pond-ground-cut-'+serial++,cut,M.identity(),c,p,uv);}
return prev.call(this,k,g,m,c,p,uv);};try{return fn();}finally{engine.add=prev;}};const w244Render=(f,add)=>{if(f.properties.id!==w244Id||f.properties.pickId!==
w244Pick)return false;w244Active=true;add('water-'+w244Pick,F.surface(f.geometry,H244.water),'#689a91',4,w244Pick);add('water244-floor',F.surface(f.geometry,
H244.bottom),'#757b67',10,w244Pick);return true;};function w244Finish(add){if(!w244Active)return;const walls=new G.Geometry(),tops=new G.Geometry(),inner=new G.Geometry(
),outside=new G.Geometry();w244Last=[];for(let i=0;i<w244Edges.length;i++){const e=w244Edges[i],a=w244Outer[i],b=w244Outer[i+1],nodes=w244Prof.segments(a,b);
w244Last.push({edge:i,nodes});const at=(n,out,y)=>{const p=out?a:e.a,q=out?b:e.b;return [p[0]+(q[0]-p[0])*n.t,y,p[1]+(q[1]-p[1])*n.t];};for(let j=1;j<nodes.length;
j++){const s=nodes[j-1],t=nodes[j],sy=Math.max(H244.top,s.y+.04),ty=Math.max(H244.top,t.y+.04);const sa=at(s,false,sy-.08),ta=at(t,false,ty-.08),st=at(s,false,
sy),tt=at(t,false,ty),so=at(s,true,sy),to=at(t,true,ty);if(t.t-s.t>1e-9){walls.quad(at(s,false,H244.bottom),at(t,false,H244.bottom),ta,sa,[e.n[0],0,e.n[1]]);
inner.quad(sa,ta,tt,st,[e.n[0],0,e.n[1]]);outside.quad(at(s,true,s.y-.02),so,to,at(t,true,t.y-.02));}
if(t.t-s.t>1e-9||Math.abs(sy-ty)>1e-9)tops.quad(st,tt,to,so);}}
add('water244-inner-stone',walls,'#959c8c',10,w244Pick);add('water244-coping-top',tops,'#afb5a3',10,w244Pick);add('water244-coping-inner',inner,'#9ba38f',10,
w244Pick);add('water244-outer-support',outside,'#959c8c',10,w244Pick);const meshes=[new G.Geometry(),new G.Geometry(),new G.Geometry()],course=.34,gap=.022,
relief=.009;for(let edge=0;edge<w244Edges.length;edge++){const e=w244Edges[edge],len=Math.hypot(e.b[0]-e.a[0],e.b[1]-e.a[1]),nodes=w244Last[edge].nodes,spans=[];
for(let i=1;i<nodes.length;i++){const a=nodes[i-1],b=nodes[i];if(b.t-a.t>1e-9)spans.push({lo:a.t*len,hi:b.t*len,ya:Math.max(H244.top,a.y+.04)-.08,yb:Math.max(
H244.top,b.y+.04)-.08});}
const top=Math.max(...spans.flatMap(s=>[s.ya,s.yb])),pt=(u,y)=>[e.a[0]+(e.b[0]-e.a[0])*u/len+e.n[0]*relief,y,e.a[1]+(e.b[1]-e.a[1])*u/len+e.n[1]*relief];for(let row=
0;H244.bottom+row*course<top;row++){const low=H244.bottom+row*course+gap/2,high=low+course-gap;let u=row%2?-.69:0,col=0;while(u<len){const width=[1.42,1.18,1.56,
1.30][(col+edge)%4],left=Math.max(gap/2,u+gap/2),right=Math.min(len-gap/2,u+width-gap/2),mesh=meshes[(col+row+edge)%3];if(right>left){const parts=spans.filter(s=>
s.hi>left&&s.lo<right),minH=Math.min(...parts.flatMap(s=>[s.ya,s.yb]));if(high<minH-gap/2)mesh.quad(pt(left,low),pt(right,low),pt(right,high),pt(left,high),[e.n[
0],0,e.n[1]]);else for(const s of parts){const a=Math.max(left,s.lo),b=Math.min(right,s.hi),ht=u=>s.ya+(s.yb-s.ya)*(u-s.lo)/(s.hi-s.lo)-gap/2;const out=K.polyClipFn(
[[a,low],[b,low],[b,high],[a,high]],p=>ht(p[0])-p[1]);for(let k=1;k+1<out.length;k++)mesh.tri(pt(...out[0]),pt(...out[k]),pt(...out[k+1]),undefined,[[e.n[0],0,e.n[
1]],[e.n[0],0,e.n[1]],[e.n[0],0,e.n[1]]]);}}
u+=width;col++;}}}
meshes.forEach((g,i)=>add('water244-dressed-stone-'+i,g,['#a7ac99','#9ea592','#b0b39f'][i],10,w244Pick));w244Active=false;}
Y.Water244={id:w244Id,pickId:w244Pick,ring:w244Ring,outer:w244Outer,heights:H244,clip:w244Clip,createClip,descriptor:w244Desc,render:w244Render,finish:
w244Finish,get profile(){return w244Last;},withCuts,withGroundCuts:(e,fn)=>withCuts(e,[w244Desc],fn),groundKey};const w866Id='way/1030346272',w866Pick=866,w866F=
Y.CAMPUS.features.find(f=>f.properties.id===w866Id&&f.properties.pickId===w866Pick);const w866Ring=w866F.geometry.coordinates[0],w866Sign=Math.sign(F.area(
w866Ring)),H866={shore:.08,water:-.12,bottom:-.18};const w866Clip=createClip(w866Ring),w866Prof=createTerrainProfile(w866Ring);let w866Active=false,w866Last=[];
Y.Water866={feature:w866F,ring:w866Ring,H:H866,get profile(){return w866Last;},withCuts(engine,fn){const prev=engine.add;w866Prof.begin();w866Active=false;
w866Last=[];engine.add=function (k,g,m,c,p,uv){if(p[0]===0&&(p[1]===850||p[1]===858)&&k.startsWith('lawn-')){const world=m.every((v,i)=>v===(i%5===0?1:0))?g:K.worldMesh(
g,m);w866Prof.observe(world);const cut=w866Clip(world);if(cut!==world)return prev.call(this,k+'-water866-cut',cut,M.identity(),c,p,uv);}
return prev.call(this,k,g,m,c,p,uv);};try{return fn();}finally{engine.add=prev;}},render(f,add){if(f.properties.id!==w866Id||f.properties.pickId!==w866Pick)return false;
w866Active=true;add('water-'+w866Pick,F.surface(f.geometry,H866.water),'#689a91',4,w866Pick);add('water866-bed',F.surface(f.geometry,H866.bottom),'#757b67',10,
w866Pick);return true;},finish(add){if(!w866Active)return;const g=new G.Geometry();w866Last=[];for(let i=1;i<w866Ring.length;i++){const a=w866Ring[i-1],b=
w866Ring[i],dx=b[0]-a[0],dz=b[1]-a[1],len=Math.hypot(dx,dz),n=[-dz/len*w866Sign,0,dx/len*w866Sign],nodes=w866Prof.segments(a,b);w866Last.push({a,b,nodes});const at=
(t,y)=>[a[0]+dx*t,y,a[1]+dz*t];for(let j=1;j<nodes.length;j++){const lo=nodes[j-1],hi=nodes[j];if(hi.t-lo.t<1e-9)continue;const pts=w866Sign>0?[at(lo.t,H866.bottom),
at(hi.t,H866.bottom),at(hi.t,hi.y),at(lo.t,lo.y)]:[at(hi.t,H866.bottom),at(lo.t,H866.bottom),at(lo.t,lo.y),at(hi.t,hi.y)];g.quad(...pts,n);}}
add('water866-ground-section',g,'#aeb4a4',10,w866Pick);w866Active=false;}};})();})(YY);
