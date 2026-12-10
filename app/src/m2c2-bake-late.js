/* Consolidated late Stage-1 bake details, road joins, bridges, gates, and landmark overrides (22 -> 1). */
(function (Y){'use strict';const G=Y.Geo,M=Y.M,F=Y.Footprints,K=Y.M2c2BakeKit,A=Y.Architecture30;const features=Y.CAMPUS.features;const byPick=id=>features.find(
f=>f.properties.pickId===id);const findFeat=(pick,id)=>features.find(f=>f.properties.pickId===pick&&f.properties.id===id);
// 1. studentcenter195-side-stairs
(function (){const ID='way/445016209',N=7.894,T=49.532,MID=(N+T)/2,top=.22,floor=-2.65;const spec={id:ID,top,floor,width:2.30,u:59.72,steps:18,tread:.31,landing:
1.60};const plans=[-1,1].map(side=>{const edge=MID+side*6.40,start=edge+side*spec.landing,end=start+side*spec.steps*spec.tread;return {side,edge,start,end,
opening:[Math.min(edge,start),Math.max(edge,start)]};});K.wrapRender(A,'render',f=>f.properties.id===ID&&f.properties.pickId===195,function (b,f,add,previous){
let walls=0,caps=0,guards=0;const result=K.withProp(b.e,'add',original=>function (k,g,m,c,p,uv){if(k==='studentcenter46-court-stone-walls-box'){const q=Y.StudentCenterSouth46.local(
[m[12],m[14]]);if(Math.abs(q[0]-61.07)<.001&&Math.abs(q[1]-MID)<.001){walls++;return;}
if(Math.abs(q[0]-61.16)<.001&&Math.abs(q[1]-MID)<.001){caps++;return;}}
if(k==='studentcenter46-court-railings-box'){guards++;return;}
return original.call(this,k,g,m,c,p,uv);},()=>previous.call(this,b,f,add));if(walls!==1||caps!==1||!guards)throw Error(
'Student center side stairs: court boundary registration changed');const o=Y.StudentCenterSouth46.world([0,0]),a=Y.StudentCenterSouth46.world([1,0]),rot=Math.atan2(
o[1]-a[1],a[0]-o[0]);const stone='#c8cdc6',steel='#7f8c87',cap='#d9dbd2';const group=(name,fn)=>K.withProp(b.e,'add',own=>function (k,...args){return own.call(
this,'studentcenter195-side-stairs-'+name+'-'+k,...args);},fn);b.local(o[0],0,o[1],rot,()=>{const spans=[],holes=plans.map(p=>p.opening).sort((a,b)=>a[0]-b[0]);
let cursor=N+.13;for(const [x,z]of holes){spans.push([cursor,x]);cursor=z;}spans.push([cursor,T-.13]);group('boundary',()=>{for(const [x,z]of spans){b.box(61.07,
(floor+top)/2,(x+z)/2,.24,top-floor,z-x,stone,24);b.box(61.16,.30,(x+z)/2,.40,.15,z-x,cap,24);}});group('street-guard',()=>{for(const p of plans){const x=p.side<
0?N+.05:p.start,z=p.side<0?p.start:T-.05,len=z-x;if(len<=0)continue;const count=Math.ceil(len/1.6);for(let j=0;j<=count;j++)b.box(61.15,.83,x+len*j/count,.065,1,
.065,steel,9);for(const y of [1.29,.85])b.box(61.15,y,(x+z)/2,.065,.065,len,steel,9);}});for(const p of plans)group(p.side<0?'north':'south',()=>{const rise=(
top-floor)/spec.steps,inside=spec.u-spec.width/2,outside=61.38;b.box((inside+outside)/2,top-.10,(p.edge+p.start)/2,outside-inside,.20,spec.landing,stone,24);for(
let i=0;i<spec.steps;i++){const y=top-rise*(i+1),v=p.start+p.side*(i+.5)*spec.tread;if(y>floor+1e-8)b.box(spec.u,(floor+y)/2,v,spec.width,y-floor,spec.tread,
stone,24);else b.box(spec.u,floor-.04,v,spec.width,.08,spec.tread,stone,24);}
b.box(spec.u,floor-.05,p.end+p.side*.45,spec.width,.10,.90,stone,24);const first=p.start+p.side*.5*spec.tread,last=p.end-p.side*.5*spec.tread,y0=top-rise+.93,y1=
floor+.93;for(const u of [spec.u-spec.width/2+.07,spec.u+spec.width/2-.07]){for(let i=0;i<spec.steps;i+=3){const y=top-rise*(i+1),v=p.start+p.side*(i+.5)*spec.tread;
b.box(u,y+.465,v,.065,.93,.065,steel,9);}
b.box(u,floor+.465,last,.065,.93,.065,steel,9);for(const offset of [0,-.43]){b.beam([u,y0+offset,first],[u,y1+offset,last],.055,steel,9);if(u<spec.u)b.beam([u,
top+.93+offset,p.edge],[u,top+.93+offset,p.start],.055,steel,9);b.beam([u,top+.93+offset,p.start],[u,y0+offset,first],.055,steel,9);b.beam([u,y1+offset,last],[u,
y1+offset,p.end+p.side*.80],.055,steel,9);}
b.box(u,top+.465,p.edge,.065,.93,.065,steel,9);}});});return result;});Y.StudentCenter195SideStairs={...spec,plans};})();
// 2. Road junctions: Road748Join, Road745159, Road511Join, Road717Join
for(const spec of [{exportName:'Road748Join',pick:748,id:'way/1192032415',roadPick:162,roadId:'way/272360502',nodePt:[-130.958,178.899],nodeIdx:3,coordsLen:2,
endIdx:0,edgeOffsets:[40,16],sideSign:1,nudge:-1,msg:'Road748 junction source changed; recheck boundary'},{exportName:'Road745159',pick:745,id:'way/1192032412',
roadPick:161,roadId:'way/272360501',nodePt:[-199.512,179.687],nodeIdx:3,coordsLen:2,endIdx:0,edgeOffsets:[0,8],sideSign:-1,nudge:1,msg:
'Road745 junction source changed; recheck boundary'},{exportName:'Road511Join',pick:511,id:'way/1149802302',roadPick:204,roadId:'way/595592769',nodePt:[361.634,
439.264],nodeIdx:2,coordsLen:4,endIdx:3,edgeOffsets:[40,16],sideSign:1,nudge:1,msg:'Road511 junction source changed; recheck boundary',clipReceiving:true}]){Y[
spec.exportName]={clip(f,g){if(f.properties.pickId!==spec.pick||f.properties.id!==spec.id)return g;const road=findFeat(spec.roadPick,spec.roadId);const points=
road?.geometry.coordinates,node=points?.findIndex(p=>p[0]===spec.nodePt[0]&&p[1]===spec.nodePt[1]);if(!road||node!==spec.nodeIdx||road.properties.width!==4||f.properties.width!==
2||f.geometry.coordinates.length!==spec.coordsLen||f.geometry.coordinates[spec.endIdx][0]!==spec.nodePt[0]||f.geometry.coordinates[spec.endIdx][1]!==spec.nodePt[
1])throw Error(spec.msg);const baseRoad=G.ribbon(points,road.properties.width,.12,false);const rv=new Float32Array((spec.clipReceiving?Y.StudentCenterSouth46.clipGroundRibbon(
Y.Landscape42.warp(baseRoad)):Y.Landscape42.warp(baseRoad)).v);if(spec.clipReceiving){const orig=new Float32Array(G.ribbon(points,road.properties.width,.12,
false).v);if(rv.length!==orig.length||rv.some((v,i)=>i%8<6&&v!==orig[i]))throw Error('Road511 receiving road topology or terrain changed; recheck boundary');}
const edge=i=>[Array.from(rv.slice(i*48+spec.edgeOffsets[0],i*48+spec.edgeOffsets[0]+3)),Array.from(rv.slice(i*48+spec.edgeOffsets[1],i*48+spec.edgeOffsets[1]+3))];
const edges=[edge(node-1),edge(node)],split=edges[0][1][2];const out=new G.Geometry(),raw=new Float32Array(g.v);const side=(p,a,b)=>spec.sideSign*((b[2]-a[2])*(
p[0]-a[0])-(b[0]-a[0])*(p[2]-a[2]));const start=spec.clipReceiving?raw.length-48:0;if(spec.clipReceiving){const expected=new Float32Array(G.ribbon(f.geometry.coordinates,
2,.12,false).v);if(raw.length!==144||expected.length!==raw.length||raw.some((v,i)=>i%8<6&&v!==expected[i]))throw Error(
'Road511 terminal topology or terrain changed; recheck boundary');out.v.push(...g.v.slice(0,start));}
for(let i=start;i<raw.length;i+=24){const tri=[0,8,16].map(k=>Array.from(raw.slice(i+k,i+k+8)));for(let j=0;j<2;j++){let poly=K.clipHalfF32(tri,p=>j?p[2]-split:
split-p[2],0);poly=K.clipHalfF32(poly,p=>side(p,...edges[j]),spec.nudge);for(let k=1;k+1<poly.length;k++)for(const p of [poly[0],poly[k],poly[k+1]])out.vertex(p.slice(
0,3),p.slice(3,6),p.slice(6,8));}}
if(g.detailWidth!==undefined)out.detailWidth=g.detailWidth;return out;}};}
Y.Road717Join={clip(f,g){if(f.properties.pickId!==717||f.properties.id!=='way/1175104559')return g;const east=findFeat(304,'way/970687433'),west=findFeat(38,
'way/33457409'),node=[453.289,133.297],same=p=>p&&p[0]===node[0]&&p[1]===node[1];if(!east||!west||east.properties.width!==4||west.properties.width!==5.5||f.properties.width!==
2||f.geometry.coordinates.length!==13||!same(f.geometry.coordinates.at(-1))||!same(east.geometry.coordinates[0])||!same(west.geometry.coordinates.at(-1)))throw Error(
'Road717 junction source changed; recheck boundary');const ring=(road,last)=>{const v=new Float32Array(Y.Landscape42.warp(G.ribbon(road.geometry.coordinates,
road.properties.width,.12,false)).v),s=last?v.length-48:0;return [0,8,16,40].map(k=>[v[s+k],v[s+k+2]]);};const rings=[ring(east,false),ring(west,true)],out=new G.Geometry(
),raw=new Float32Array(g.v),start=raw.length-48;const unwarped=G.ribbon(f.geometry.coordinates,2,.12,false).v.slice(-48),flat=new G.Geometry();for(let i=0;i<48;
i+=24)flat.tri(...[0,8,16].map(k=>unwarped.slice(i+k,i+k+3)));const expected=new Float32Array(flat.v);if(raw.length!==12*48||expected.length!==48||expected.some(
(v,i)=>v!==raw[start+i]))throw Error('Road717 terminal topology or ground transform changed');const cross=(a,b,p)=>(b[0]-a[0])*(p[2]-a[1])-(b[1]-a[1])*(p[0]-a[0]);
const area=p=>Math.abs(p.reduce((s,a,i)=>{const b=p[(i+1)%p.length];return s+a[0]*b[2]-a[2]*b[0];},0))/2;function subtract(poly,r){let remaining=poly,result=[];
const signed=r.reduce((s,a,i)=>{const b=r[(i+1)%r.length];return s+a[0]*b[1]-a[1]*b[0];},0),sign=Math.sign(signed);for(let i=0;i<r.length&&remaining.length>=3;i++){
const a=r[i],b=r[(i+1)%r.length],dist=p=>cross(a,b,p)*sign;const outside=K.polyClipFn(remaining,p=>-dist(p),0);if(outside.length>=3&&area(outside)>1e-10)result.push(
outside);remaining=K.polyClipFn(remaining,dist,0);}
return result;}
out.v.push(...raw.slice(0,start));for(let i=start;i<raw.length;i+=24){let polygons=[[0,8,16].map(k=>Array.from(raw.slice(i+k,i+k+8)))];for(const r of rings)polygons=
polygons.flatMap(p=>subtract(p,r));for(const p of polygons)for(let k=1;k+1<p.length;k++)for(const v of [p[0],p[k],p[k+1]])out.vertex(v.slice(0,3),v.slice(3,6),v.slice(
6,8));}
const next=(x,dir)=>{const a=new Float32Array([x]),u=new Uint32Array(a.buffer);if(x===0)return dir>0?1.401298464324817e-45:-1.401298464324817e-45;u[0]+=(x>0)===
(dir>0)?1:-1;return a[0];};for(let i=start;i<out.v.length;i+=8){let p=out.v.slice(i,i+8);p[0]=Math.fround(p[0]);p[2]=Math.fround(p[2]);for(let repeat=0;repeat<4;
repeat++)for(const r of rings){const sign=Math.sign(r.reduce((s,a,j)=>{const b=r[(j+1)%r.length];return s+a[0]*b[1]-a[1]*b[0];},0));const edges=r.map((a,j)=>{
const b=r[(j+1)%r.length],len=Math.hypot(b[0]-a[0],b[1]-a[1]);return {d:cross(a,b,p)*sign/len,dx:(b[1]-a[1])*sign,dz:-(b[0]-a[0])*sign};});if(edges.every(e=>e.d>
0)){const e=edges.sort((a,b)=>a.d-b.d)[0];if(Math.abs(e.dx)>=Math.abs(e.dz))p[0]=next(p[0],e.dx);else p[2]=next(p[2],e.dz);}}
out.v[i]=p[0];out.v[i+2]=p[2];}
if(g.detailWidth!==undefined)out.detailWidth=g.detailWidth;return out;}};
// 3. weili199-volume
(function (){const ID='way/568727714';K.wrapRender(A,'render',f=>f.properties.id===ID,(b,f,add)=>{const p=f.properties,g=f.geometry,id=p.pickId,fr=Y.ArchitectureAdapter.frame(
g),cs=Math.cos(fr.r),sn=Math.sin(fr.r),across=fr.w>=fr.d?1:0,width=Math.min(fr.w,fr.d),body=7.5;const ring=g.coordinates[0],ea=ring[2],eb=ring[3],el=Math.hypot(
eb[0]-ea[0],eb[1]-ea[1]),ux=(eb[0]-ea[0])/el,uz=(eb[1]-ea[1])/el,origin=[ea[0]+ux*12.2,ea[1]+uz*12.2],frontAngle=Math.atan2(-uz,ux)+Math.PI;const profile=q=>{
const v=[cs*(q[0]-fr.centre[0])-sn*(q[1]-fr.centre[1]),sn*(q[0]-fr.centre[0])+cs*(q[1]-fr.centre[1])][across],t=Math.max(0,1-Math.abs(v)/(width/2));return body+
2.85*Math.pow(t,1.42);};const mesh=F.walls(g,.55,body),wallOut=new G.Geometry();for(let i=0;i<mesh.v.length;i+=24)if(![0,8,16].every(j=>Math.abs((mesh.v[i+j]-ea[
0])*uz-(mesh.v[i+j+2]-ea[1])*ux)<.002))wallOut.v.push(...mesh.v.slice(i,i+24));const pt=(t,y)=>[ea[0]+ux*t,y,ea[1]+uz*t],quad=(a,b,lo,hi)=>wallOut.quad(pt(b,lo),
pt(a,lo),pt(a,hi),pt(b,hi));quad(0,11.02,.55,body);quad(13.38,el,.55,body);quad(11.02,13.38,.55,.82);quad(11.02,13.38,3.35,body);add('shouren43-plinth-'+id,F.walls(
g,.04,.55),'#989e92',10,id);add('shouren43-grey-brick-'+id,wallOut,'#969b91',18,id);add('shouren43-coiled-roof-'+id,F.profiledSurface(g,profile,.5),'#687068',25,
id);const ends=new G.Geometry(),tiles=new G.Geometry();b.id=id;const ptW=(u,v)=>across?[fr.centre[0]+cs*u+sn*v,fr.centre[1]-sn*u+cs*v]:[fr.centre[0]+cs*v+sn*u,
fr.centre[1]-sn*v+cs*u];const longLen=Math.max(fr.w,fr.d);for(let s=-longLen/2+.22;s<longLen/2-.18;s+=.30)for(let j=0;j<16;j++){const v0=-width/2+width*j/16,v1=
-width/2+width*(j+1)/16,p0=ptW(s-.025,v0),p1=ptW(s+.025,v0),p2=ptW(s+.025,v1),p3=ptW(s-.025,v1);tiles.quad([p0[0],profile(p0)+.03,p0[1]],[p1[0],profile(p1)+.03,
p1[1]],[p2[0],profile(p2)+.03,p2[1]],[p3[0],profile(p3)+.03,p3[1]]);}
tiles.detailWidth=.05;add('weili199-tile-ribs-'+id,tiles,'#81877d',25,id);{const rA=ptW(-longLen/2,0),rB=ptW(longLen/2,0);b.beam([rA[0],body+2.89,rA[1]],[rB[0],
body+2.89,rB[1]],.12,'#8d9388',25);}
for(const pg of F.polygons(g))for(const r of pg){const sign=F.area(r)>0?1:-1;for(let i=1;i<r.length;i++){const a=r[i-1],c=r[i],len=Math.hypot(c[0]-a[0],c[1]-a[1]),
rux=(c[0]-a[0])/len,ruz=(c[1]-a[1])/len,nx=ruz*sign,nz=-rux*sign,steps=Math.max(1,Math.ceil(len/.5));for(let j=0;j<steps;j++){const q=[a[0]+rux*len*j/steps,a[1]+
ruz*len*j/steps],s=[a[0]+rux*len*(j+1)/steps,a[1]+ruz*len*(j+1)/steps];ends.quad([q[0],body,q[1]],[s[0],body,s[1]],[s[0],profile(s),s[1]],[q[0],profile(q),q[1]]);
if(len<width*1.4)b.beam([q[0],profile(q)+.015,q[1]],[s[0],profile(s)+.015,s[1]],.06,'#bbc0b3',10);}
if(len>width*1.4){b.beam([a[0],body-.12,a[1]],[c[0],body-.12,c[1]],.20,'#565e53',10);b.beam([a[0],body-.38,a[1]],[c[0],body-.38,c[1]],.16,'#744837',6);b.beam([a[
0]+nx*.18,body-.02,a[1]+nz*.18],[c[0]+nx*.18,body-.02,c[1]+nz*.18],.09,'#565e53',25);for(let t=2;t<len-1;t+=3.4){const x=a[0]+rux*t+nx*.09,z=a[1]+ruz*t+nz*.09;
for(const y of [2.15,5.45])if(!(a===r[2]&&Math.abs(t-12.2)<.01&&y<3))b.v9Lattice(x,y,z,2.1,2.35,Math.atan2(nx,nz),false);}}}}
add('shouren43-hard-gable-'+id,ends,'#9a9d91',18,id);const box=(key,x,y,z,w,h,d,c,m)=>K.addBox(b,'weili199-'+key,x,y,z,w,h,d,c,m);b.local(origin[0],0,origin[1],
frontAngle,()=>{box('landing',0,.42,.25,3.0,.8,.9,'#a6aca0',10);for(let i=0;i<5;i++){const top=.02+.16*(5-i);box('step',0,(top+.01)/2,.86+i*.32,3.0,top-.01,.32,
'#adb2a6',10);}
box('paved-apron',0,.035,2.90,3.4,.05,1.2,'#b2b7ab',10);box('door-threshold',0,.79,-.10,2.36,.06,.4,'#a4aa9d',10);for(const x of [-.57,.57]){box('door-leaf',x,
2.03,-.18,1.10,2.42,.065,'#39453b',28);box('door-panel',x,1.17,-.13,1.02,.66,.075,'#743b2c',6);for(const d of [-.535,.535])box('door-stile',x+d,2.03,-.11,.06,
2.42,.075,'#793c2c',6);for(const y of [.87,1.53,3.22])box('door-rail',x,y,-.105,1.12,.065,.08,'#793c2c',6);}
for(const x of [-1.18,1.18])box('door-jamb',x,2.085,-.13,.09,2.53,.36,'#929a8d',10);box('door-meeting-stile',0,2.03,-.105,.035,2.42,.08,'#793c2c',6);box(
'door-upper-light',0,3.295,-.18,2.30,.11,.065,'#39453b',28);box('door-head',0,3.35,-.13,2.45,.10,.36,'#929a8d',10);box('canopy',0,3.71,.68,3.5,.20,1.65,
'#a8aea1',10);for(const x of [-1.22,1.22])K.withProp(b.e,'add',old=>function (k,...args){return old.call(this,'weili199-brace-'+k,...args);},()=>b.beam([x,3.05,
.06],[x,3.61,1.18],.10,'#949d8c',10));});return {strategy:'weili199-two-storey-volume',sourceOutline:true,floors:2,entranceRegistered:true};});const f=features.find(
q=>q.properties.id===ID);if(f){f.properties.height=10.35;f.properties.floors=2;f.properties.heightSource='具名外观照片两层比例拟合，非实测';f.properties.frontAngle46=
.06522232487687138;}
Y.Weili199Volume={id:ID,body:7.5,roofRise:2.85,windowRows:[2.15,5.45],entranceRegistered:true,doorOrigin:[32.876939907591336,-20.645851670175443],doorAngle:
0.06522232487687138};})();
// 4. perimeter336-east, perimeter337-qiu, perimeter337-vehicle-gates, perimeter337-southwest
(function (){const gateId='node/10729924621',official='https://bwb.pku.edu.cn/ywbl/xyjt/65951255933548b2b4586a196bc384d1.htm';const north=[[426.344,-342],[
438.967,-101.108],[443.9388,-20]],front=[[477.356,589.16],[477.219,615.231],[476.938,656.58],[457.09,697.73],[457.876,740.511]];function near(q,line){for(let i=
1;i<line.length;i++){const a=line[i-1],c=line[i],dx=c[0]-a[0],dz=c[1]-a[1],t=Math.max(0,Math.min(1,((q[0]-a[0])*dx+(q[1]-a[1])*dz)/(dx*dx+dz*dz)));if(Math.hypot(
q[0]-a[0]-t*dx,q[1]-a[1]-t*dz)<1.2)return true;}
return false;}
function style(q){if(q[1]>=-342&&q[1]<=-20&&near(q,north))return q[1]>=-232&&q[1]<-212?'building-frontage':'tiled-wall';if(q[1]>=589.16&&q[1]<=740.511&&near(q,
front))return 'building-frontage';return null;}
function coping(){const g=new G.Geometry(),W=2.4,half=.28,base=1.97,rise=.15;for(const side of [-1,1]){const z=side*half,slope=[[-W/2,base,z],[W/2,base,z],[W/2,
base+rise,0],[-W/2,base+rise,0]];g.quad(...(side>0?slope:slope.reverse()));for(let j=0;j<13;j++){const cx=-W/2+(j+.5)*W/13,r=.047;for(let k=0;k<8;k++){const a=k*
Math.PI/8,c=(k+1)*Math.PI/8,pt=(ang,t)=>[cx+r*Math.cos(ang),base+rise*(1-t)+r*Math.sin(ang),side*(half*t+.012)];const p=pt(a,0),q=pt(c,0),s=pt(c,1),t=pt(a,1);if(
side>0)g.quad(q,s,t,p);else g.quad(p,t,s,q);const end=[cx,base,side*(half+.012)];if(side>0)g.tri(end,t,s);else g.tri(end,s,t);}}}
return g;}
function tiledWall(b,len){b.box(0,.14,0,len,.28,.44,'#92978f',10);b.box(0,1.10,0,len,1.80,.36,'#b7b8b0',24);b.box(0,1.94,0,len,.11,.46,'#92978f',10);const key=
'perimeter336-east-tile-coping';b.mesh(key,b.geo(key,coping),0,0,0,len/2.4,1,1,'#626c65',18);}
function leaf(){const g=new G.Geometry(),v=Y.Gate767Details.leaf().v;for(let i=0;i<v.length;i+=24)for(const j of [16,8,0])g.vertex([3.4-v[i+j],v[i+j+1],v[i+j+2]],
[-v[i+j+3],v[i+j+4],v[i+j+5]],v.slice(i+j+6,i+j+8));return g;}
function blueCanopy(b){const key='perimeter336-east-pedestrian-canopy',w=2.7,d=3.2,base=2.46,rise=.42,curve=x=>base+rise*Math.sqrt(Math.max(0,1-(x/(w/2))**2));
const g=b.geo(key,()=>{const a=new G.Geometry();for(let j=0;j<28;j++){const x=-w/2+j*w/28,c=-w/2+(j+1)*w/28;a.quad([x,curve(x),-d/2],[x,curve(x),d/2],[c,curve(c),
d/2],[c,curve(c),-d/2]);a.quad([c,curve(c),-d/2],[c,curve(c),d/2],[x,curve(x),d/2],[x,curve(x),-d/2]);}
return a;});b.mesh(key,g,0,0,0,1,1,1,'#358a9b',28);for(const side of [-1,1])for(const z of [-d/2,d/2])b.box(side*w/2,base/2,z,.075,base,.075,'#a9b9b1',29);for(
const z of [-d/2,d/2])for(let j=0;j<20;j++){const x=-w/2+j*w/20,c=-w/2+(j+1)*w/20;b.beam([x,curve(x)+.01,z],[c,curve(c)+.01,z],.028,'#b4c3bb',29);}
const bw=2.28,bd=2.75,frame='#849c98';b.box(0,.38,0,bw,.66,bd,'#45554c',29);for(const x of [-bw/2,bw/2])for(const z of [-bd/2,bd/2])b.box(x,1.23,z,.085,2.46,
.085,frame,29);for(const z of [-bd/2,bd/2]){b.box(0,1.53,z,bw-.13,1.55,.026,'#3e6265',28);for(const x of [-.42,.42])b.box(x,1.54,z,.045,1.63,.055,frame,29);for(
const y of [.75,2.32])b.box(0,y,z,bw,.065,.07,frame,29);}
for(const x of [-bw/2,bw/2]){b.box(x,1.53,0,.026,1.55,bd-.13,'#3e6265',28);for(const y of [.75,2.32])b.box(x,y,0,.07,.065,bd,frame,29);}
b.box(.65,1.62,bd/2+.028,.76,1.23,.035,'#d6d8cc',24);}
function guardBooth(b){const x=1.2,z=-6.3,w=2.35,d=2.4,h=2.65,frame='#7d9695';b.box(x,.10,z,w+.12,.20,d+.12,'#77857e',10);b.box(x,.43,z,w,.66,d,'#536b69',29);
for(const dx of [-w/2,w/2])for(const dz of [-d/2,d/2])b.box(x+dx,h/2,z+dz,.075,h,.075,frame,29);for(const dz of [-d/2,d/2]){b.box(x,1.65,z+dz,w-.10,1.72,.025,
'#527374',28);for(const dx of [-.4,.4])b.box(x+dx,1.65,z+dz,.04,1.76,.06,frame,29);for(const y of [.79,2.52])b.box(x,y,z+dz,w,.06,.07,frame,29);}
for(const dx of [-w/2,w/2]){b.box(x+dx,1.65,z,.025,1.72,d-.10,'#527374',28);b.box(x+dx,1.65,z,.06,1.76,.04,frame,29);for(const y of [.79,2.52])b.box(x+dx,y,z,
.07,.06,d,frame,29);}
const key='perimeter336-east-guard-roof',g=b.geo(key,()=>{const a=[-1.32,0,-1.35],c=[1.32,0,-1.35],d2=[1.32,0,1.35],e=[-1.32,0,1.35],u=[-.28,.34,0],v=[.28,.34,0],
out=new G.Geometry();out.quad(a,u,v,c);out.tri(c,v,d2);out.quad(d2,v,u,e);out.tri(e,u,a);out.quad(e,d2,c,a);return out;});b.box(x,h-.04,z,w+.26,.08,d+.26,
'#23677e',29);b.mesh(key,g,x,h,z,1,1,1,'#287f9f',29);}
K.wrapRender(Y.Gates33,'render',f=>f.properties.id===gateId,(b,f)=>{const old=[b.origin,b.rotation,b.id,b.anim],q=f.geometry.coordinates;b.origin=[q[0],.12,q[1]];
b.rotation=Math.PI/2;b.id=f.properties.pickId;b.anim=0;try{const key='perimeter336-east-yanyuan-leaf',g=b.geo(key,leaf),angle=.34*Math.PI;for(const [x,r]of [[-
3.58,-angle],[3.58,Math.PI+angle]]){b.box(x,1.57,0,.15,3.14,.18,'#4e6250',29);b.mesh(key,g,x,0,0,1,1,1,'#4e6250',29,0,r);for(const y of [.46,1.42,2.35])b.cyl(x,
y,0,.07,.18,'#4e6250',12,1,29);}
b.local(-5.30,0,-1.35,0,()=>blueCanopy(b));guardBooth(b);for(const side of [-1,1]){const x=side*3.35,z=-1.7,tip=x-side*2.65;b.box(x,.57,z,.30,1.14,.34,'#c1c7bf',
29);b.beam([x,1.04,z],[tip,2.56,z],.065,'#d1d9d2',29);for(let j=1;j<8;j++){const t=j/8,xx=x+(tip-x)*t,y=1.04+1.52*t;b.beam([xx,y,z],[xx,y-.31,z],.018,'#7eb1bf',
29);}}}finally{[b.origin,b.rotation,b.id,b.anim]=old;}
return {profile:'yanyuan-building-gate-official2024',currentAccessVerified:false};});const gate=features.find(f=>f.properties.id===gateId);if(gate){const p=gate.properties;
p.aliases=[...new Set([...(p.aliases||[]),p.name,p.label,'邱门'].filter(Boolean))];p.name=p.label='燕园大厦门';p.height=3.4;p.heightSource='保卫部2024年入口照片比例拟合，非实测';const [
x,z]=gate.geometry.coordinates;p.frontObservation46={target:[x-1,1.8,z],bounds:[x-9,.10,z-7,x+4,3.65,z+6.8],yaw:Math.PI/2,elevation:.19};p.references=[{title:
'燕园大厦门入校访客停车引导 · 北京大学保卫部 · 2024-12-02',url:official},...(p.references||[])];p.architecture={...p.architecture,summary:
'燕园大厦与体育馆间的门控入口，保留尖饰与下部细栏的弧顶双门朝街侧展开，南侧带围护蓝弧顶亭、后置蓝顶值守亭和低车行道闸。',limits:'闭门形状保留2023定向街景细节，2024官方图用于开向及两座蓝顶设施的关系；坐标沿用地图，尺寸、开启角和不可见背面为显示拟合。'};p.scopeNote=
'校方示意图及门前照片确认名称；原始地图旧名邱门保留为别名。校园门与王克桢楼前短通道分开。模型开启姿态不表示当前开放状态。';}
Y.Perimeter336East={style,tiledWall};const qiuId='node/380742837',fit={south:[471.4224,460.4978],north:[471.771,444.715],source:[470.028,452.521]};const qa=fit.source[
1]-fit.south[1],qc=fit.source[1]-fit.north[1],qn=32,qstep=(qc-qa)/qn;const depth=x=>fit.south[0]-fit.source[0]+(x-qa)/(qc-qa)*(fit.north[0]-fit.south[0]);const qiuGeo=
wheels=>K.mergeBuilder(b=>{for(let i=0;i<=qn;i++){const x=qa+i*qstep,d=depth(x);if(wheels){if(i%2===0)for(const z of [-.18,.18])b.beam([x,.095+(Math.abs(x-.09)<
2?.10:0),d+z-.035],[x,.095+(Math.abs(x-.09)<2?.10:0),d+z+.035],.095,'#303733',29);continue;}
for(const z of [-.18,.18]){b.box(x,.98,d+z,.033,1.58,.036,'#aeb8b8',29);for(const y of [.67,1.28])b.beam([x,y,d+z-.024],[x,y,d+z+.024],.043,'#aeb8b8',29);if(i<
qn)for(const [lo,hi]of [[.24,1.10],[.86,1.72]]){b.beam([x,lo,d+z],[x+qstep,hi,depth(x+qstep)+z],.017,'#aeb8b8',29);b.beam([x,hi,d+z],[x+qstep,lo,depth(x+qstep)+
z],.017,'#aeb8b8',29);}}
b.beam([x,.23,d-.18],[x,.23,d+.18],.018,'#aeb8b8',29);}});K.wrapRender(Y.Gates33,'render',f=>f.properties.id===qiuId&&f.properties.pickId===761,(b,f)=>{const old=
[b.origin,b.rotation,b.id,b.anim],q=f.geometry.coordinates;b.origin=[q[0],.02,q[1]];b.rotation=Math.PI/2;b.id=761;b.anim=0;try{for(const wheels of [false,true]){
const key='perimeter337-qiu-'+(wheels?'wheels':'scissors');b.mesh(key,b.geo(key,()=>qiuGeo(wheels)),0,0,0,1,1,1,wheels?'#303733':'#aeb8b8',29);}}finally{[b.origin,
b.rotation,b.id,b.anim]=old;}
return {profile:'north-qiu-silver-scissor-extended-photo2023',evidenceEpoch:2023,currentAccessVerified:false,fullWidthVerified:false,pose:
'extended-photo2023-display-fit',widthSource:'existing-fence-opening-fit'};});const qf=findFeat(761,qiuId);if(qf){const p=qf.properties;p.height=1.79;p.heightSource=
'2023 年历史街景形态拟合，非实测';p.architecture={...p.architecture,summary:'银灰交叉剪式伸缩门按历史照片展开显示，横跨现有围栏开口。'};p.scopeNote=
'源地图点位保留；按2023年照片作展开显示。跨度拟合现有模型围栏开口，并非三角配准实测门宽；高度为显示拟合，不表示当前关闭或通行状态。机头位置和两端回墙未确认。';p.references=[...(p.references||[]),{title:'北邱门银灰伸缩门 · 注册街景 · 2023-01',url:
'https://mapsv0.bdimg.com/?qt=pr3d&fovy=85&quality=100&width=1024&height=768&panoid=0900220012230110133626981AP&heading=292.6149367025832&pitch=0'}];}
Y.Perimeter337Qiu={geometry:qiuGeo,fit};const seKey='perimeter337-se-silver',silver=()=>K.mergeBuilder(q=>{const a=-4.95,c=-1.95,n=10,step=(c-a)/n,col='#aeb8b5';
for(const z of [-.16,.16]){for(let i=0;i<=n;i++)q.box(a+i*step,.66,z,.034,1.06,.042,col,29);for(let i=0;i<n;i++){const x=a+i*step;for(const rev of [false,true])q.beam(
[x,rev?.98:.24,z],[x+step,rev?.24:.98,z],.019,col,29);}}
for(let i=0;i<=n;i++)q.box(a+i*step,1.20,0,.05,.04,.37,col,29);});K.wrapRender(Y.Gates33,'render',f=>f.properties.pickId===766&&f.properties.id===
'node/6018578781',function (b,f,_a,previous){const result=previous.call(this,b,f),old=[b.origin,b.rotation,b.id,b.anim],p=f.geometry.coordinates;b.origin=[p[0],
.12,p[1]];b.rotation=Math.PI/2;b.id=766;b.anim=0;try{b.mesh(seKey,b.geo(seKey,silver),0,0,2.25,1,1,1,'#aeb8b5',29);b.box(-1.84,.68,2.25,.22,1.24,.43,'#303936',
29);b.box(-1.84,1.16,2.473,.19,.075,.024,'#a33e39',29);const wheel=b.geo('perimeter337-se-wheel',()=>{const g=G.cylinder(12,1);for(let i=0;i<g.v.length;i+=8){
const y=g.v[i+1],ny=g.v[i+4];g.v[i+1]=-g.v[i+2];g.v[i+2]=y;g.v[i+4]=-g.v[i+5];g.v[i+5]=ny;}return g;});for(const x of [-4.91,-1.96])for(const z of [2.06,2.44])b.mesh(
'perimeter337-se-wheel',wheel,x,.12,z-.035,.085,.11,.07,'#303936',29);}finally{[b.origin,b.rotation,b.id,b.anim]=old;}
return {...result,vehicleControl:'visible-south-retractable-photo2023',currentAccessVerified:false};});Y.Perimeter337VehicleGates={silver};const vg=findFeat(766,
'node/6018578781');if(vg){const p=vg.properties;p.architecture={...p.architecture,summary:'南北两组蓝色弧形雨棚及南侧可辨的银灰伸缩车行门控。',limits:
'双棚沿用既有细部；南侧伸缩门按2023街景作局部收拢显示，尺寸及间距为拟合；北半遮挡门段与2026新增快递柜未复原。'};p.scopeNote='公开地图点位保留；注册2023街景同时可见南北两组棚，每组三条通道沿用既有反馈。门控显示姿态不表示当前通行状态，2026年南侧应急通道新增快递柜及货架的精确位置待核。';
}
const P=Y.Perimeter335,prevConn=P.renderConnections;function plan(D,runs){const g=D.features.find(f=>f.properties.id==='node/2485149510');if(!g)return [];const p=
g.geometry.coordinates,r=Y.Gate763Details.frame(g),at=(x,z)=>[p[0]+x*Math.cos(r)+z*Math.sin(r),p[1]-x*Math.sin(r)+z*Math.cos(r)];const ends=runs.filter(s=>s.campus).flatMap(
s=>[s.a,s.c]);const nearest=(q,acc)=>ends.filter(acc).sort((a,b)=>Math.hypot(a[0]-q[0],a[1]-q[1])-Math.hypot(b[0]-q[0],b[1]-q[1]))[0];const west=nearest([-386,
611],q=>q[0]<-383&&q[1]<611.1&&q[1]>605),east=nearest([-377.6,622.8],q=>q[0]>-378&&q[0]<-370&&q[1]>620&&q[1]<624);if(!west||!east)return [];const paths=[[
'southwest-street-return',[west,[-387.10,615.75],[-386.45,620.90],[-384.65,621.50],at(-1.63,1.92)]],['southwest-east-return',[east,[-380.05,622.80],at(1.64,
2.325)]]];return paths.flatMap(([name,pts])=>pts.slice(1).map((c,i)=>({name:name+'-'+i,a:pts[i],c,style:'rubble'})));}
P.renderConnections=function (b,D,runs){prevConn.call(this,b,D,runs);const old=[b.origin,b.rotation,b.id,b.anim];b.origin=[0,0,0];b.rotation=0;b.id=0;b.anim=0;
try{for(const s of plan(D,runs)){const dx=s.c[0]-s.a[0],dz=s.c[1]-s.a[1],len=Math.hypot(dx,dz),r=Math.atan2(-dz,dx),n=Math.ceil(len/2.4);for(let i=0;i<n;i++){
const a=[s.a[0]+dx*i/n,s.a[1]+dz*i/n],c=[s.a[0]+dx*(i+1)/n,s.a[1]+dz*(i+1)/n];b.local((a[0]+c[0])/2,.16,(a[1]+c[1])/2,r,()=>P.rubble(b,len/n,{...s,a,c}));}}}finally{
[b.origin,b.rotation,b.id,b.anim]=old;}};Y.Perimeter337Southwest={plan};})();
// 5. West Gate chain: westgate-body327 -> west-door-normal186-private -> westgate-proportion326
(function (){const wgMatch=f=>f.properties.pickId===54&&f.properties.id==='way/226703926';const Q=.68,anchorY=.31,H=4.31,D=(Q-1)*(H-anchorY),TAG=
'westgateBody327';K.wrapRender(A,'render',wgMatch,function (b,f,...args){const prev=args.pop(),ed=Object.getOwnPropertyDescriptor(b.e,'add'),emit=b.e.add,hd=
Object.getOwnPropertyDescriptor(b,'historicWestGate'),historic=b.historicWestGate;b.e.add=function (key,g,m,...rest){const t=g[TAG];if(t){const copy={...g};
delete copy[TAG];g=copy;const next=new Float32Array(m);next[1]*=t.q;next[5]*=t.q;next[9]*=t.q;const sy=Math.hypot(m[1],m[5],m[9])/t.sourceYNorm;if(!Number.isFinite(
sy)||!(sy>0))throw Error('West Gate327 invalid source Y axis');next[13]=m[13]+sy*((t.q-1)*t.sourceCentreY+t.shift);m=next;}
return emit.call(this,key,g,m,...rest);};b.historicWestGate=function (...params){const descriptors=[],wrap=(name,fn)=>{const d=Object.getOwnPropertyDescriptor(
this,name),old=this[name];descriptors.push([name,d]);this[name]=fn(old);};let scope='body';for(const name of ['westGateLion','westGateDoor','v9Roof','v9Bracket',
'v9PaintedBeam'])wrap(name,old=>function (...a){const saved=scope;scope=name==='westGateLion'||(name==='v9Roof'&&a[0]!==0)?'fixed':name==='westGateDoor'?'door':
'upper';try{return old.apply(this,a);}finally{scope=saved;}});const owner=this.e,desc=Object.getOwnPropertyDescriptor(owner,'add'),send=owner.add;owner.add=
function (key,g,m,c,p,uv){let kind=scope;if(key.startsWith('westgate-plaque164-'))kind='upper';const xs=m[12],cy=m[13];if(kind==='body'&&(Math.abs(xs)>13||(p[0]===
10&&cy<1.4&&Math.abs(xs)<8.2)||Math.abs(cy-.16)<1e-5))kind='fixed';if(scope==='body'&&Math.abs(xs)>8.2&&Math.abs(xs)<12.6&&m[14]>3.9&&cy>1.1)kind='window';if(
kind==='body'&&key==='box'&&Math.abs(cy-4.74)<1e-5)kind='upper';if(kind!=='fixed'){let lo=Infinity,hi=-Infinity;for(let i=0;i<g.v.length;i+=8){const y=m[1]*g.v[
i]+m[5]*g.v[i+1]+m[9]*g.v[i+2]+m[13];lo=Math.min(lo,y);hi=Math.max(hi,y);}
let q=1,shift=D;if(kind!=='upper'){const fy=y=>y<=H?anchorY+Q*(y-anchorY):y+D;if(kind==='window'||(kind==='door'&&p[0]!==9)){q=Q;shift=anchorY*(1-Q);}else if(
kind==='door'){q=1;shift=(Q-1)*(cy-anchorY);}else {const low=lo<.4?lo:fy(lo),high=fy(hi);q=hi-lo>1e-9?(high-low)/(hi-lo):Q;shift=low-q*lo;}}
g={...g,[TAG]:{q,shift,sourceCentreY:cy,sourceYNorm:Math.hypot(m[1],m[5],m[9])}};}
return send.call(this,key,g,m,c,p,uv);};try{return historic.apply(this,params);}finally{K.restoreDesc(owner,'add',desc);for(const [k,d]of descriptors.reverse())K.restoreDesc(
this,k,d);}};try{return prev.call(this,b,f,...args);}finally{K.restoreDesc(b,'historicWestGate',hd);K.restoreDesc(b.e,'add',ed);}});Y.WestgateBody327={lowerY:Q,
anchorY,junctionY:H,sourceUpperDelta:D,measured:false};if(Y.Engine?.normalProjectionFormat54!==1)throw Error(
'West door normal projection format54 version 1 required');const DTAG='west-door-normal186-source',dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0);const cross=(a,b)=>[
a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],projection=n=>Math.abs(n[1])>.55?0:Math.abs(n[2])>Math.abs(n[0])?1:2;K.wrapRender(A,'render',f=>f.properties.pickId===
54,function (b,f,add,prior){const e=b.e,emit=e.add,door=b.westGateDoor,ownAdd=Object.hasOwn(e,'add'),ownDoor=Object.hasOwn(b,'westGateDoor');let calls=0,records=
0;b.westGateDoor=function (...args){if(++calls>6)throw Error('West door186 source count changed');const owner=this.e,send=owner.add,own=Object.hasOwn(owner,
'add');let count=0;owner.add=function (k,g,m,c,p,uv){count++;return send.call(this,DTAG+'-'+k,g,m,c,p,uv);};let result;try{result=door.apply(this,args);}finally{
if(own)owner.add=send;else delete owner.add;}
if(count!==48)throw Error('West door186 leaf incomplete');return result;};e.add=function (k,g,m,c,p,uv){if(!k.startsWith('v30-'+DTAG+'-')){if(p[1]===54&&(p[0]===
9||p[0]===20))for(let i=0;i<g.v.length;i+=8)if(Math.hypot(g.v[i+3],g.v[i+4],g.v[i+5])>32)throw Error('West door186 non-target encoding collision');return emit.call(
this,k,g,m,c,p,uv);}
if(++records>288||![9,20].includes(p[0])||p[1]!==54||p[2]!==0)throw Error('West door186 final registration changed');const a=[Array.from(m.slice(0,3)),Array.from(
m.slice(4,7)),Array.from(m.slice(8,11))],co=[cross(a[1],a[2]),cross(a[2],a[0]),cross(a[0],a[1])],det=dot(a[0],co[0]),d=a.map(x=>dot(x,x));if(!Number.isFinite(
det)||Math.abs(det)<1e-12)throw Error('West door186 singular matrix');const v=new Float32Array(g.v);for(let i=0;i<v.length;i+=8){const n=Array.from(v.slice(i+3,
i+6)),target=[0,1,2].map(k=>co.reduce((s,c,j)=>s+c[k]*n[j],0)/det),q=co.map((c,j)=>d[j]*dot(c,target)/det),len=Math.hypot(...q),unit=q.map(x=>x/len),scale=[64,
128,256][projection(n)],fixed=unit.map(x=>Math.fround(x*scale));if(!fixed.every(Number.isFinite)||Math.abs(Math.hypot(...fixed)-scale)>.001)throw Error(
'West door186 projection changed');v.set(fixed,i+3);}
return emit.call(this,'west-door-normal186-'+k.slice(('v30-'+DTAG+'-').length)+'-'+a.flat().map(x=>Object.is(x,-0)?'-0':String(x)).join('_'),{...g,v},m,c,p,uv);
};let result;try{result=prior.call(this,b,f,add);}finally{if(ownAdd)e.add=emit;else delete e.add;if(ownDoor)b.westGateDoor=door;else delete b.westGateDoor;}
if(calls!==6||records!==288)throw Error('West door186 incomplete assembly');return result;});const pCache=new WeakMap(),pKeys=new Set(['board','gold-frame',...[
16,32,48,64,80,96,112,128,143,159,175,191,207,223,239,255].map(a=>'glyph-'+a)].map(k=>'v30-westgate-plaque164-'+k));function fitted(g,h,v,c,s){let vars=pCache.get(
g);if(!vars){vars=new Map();pCache.set(g,vars);}
const token=[h,v,c,s].join('|');if(vars.has(token))return vars.get(token);const out=new G.Geometry();for(let i=0;i<g.v.length;i+=8){const q=g.v,x=q[i],y=c*q[i+1]+
s*q[i+2],z=-s*q[i+1]+c*q[i+2],nx=q[i+3]/h,ny=(c*q[i+4]+s*q[i+5])/v,nz=-s*q[i+4]+c*q[i+5];out.vertex([h*x,c*v*y-s*z,s*v*y+c*z],M.norm([nx,c*ny-s*nz,s*ny+c*nz]),q.slice(
i+6,i+8));}
if(g.detailWidth!=null)out.detailWidth=g.detailWidth;vars.set(token,out);return out;}
K.wrapRender(A,'render',wgMatch,function (b,f,...args){const prev=args.pop();return K.withProp(b.e,'add',emit=>function (key,g,m,...rest){if(pKeys.has(key)){
const a=Y.WestgatePlaque164.leanDegrees*Math.PI/180,c=Math.cos(a),s=Math.sin(a),u=Math.hypot(m[0],m[1],m[2]),v=Math.hypot(c*m[4]+s*m[8],c*m[5]+s*m[9],c*m[6]+s*m[
10]),h=3.30/4.44;g=fitted(g,h,h*u/v,c,s);}
return emit.call(this,key,g,m,...rest);},()=>prev.call(this,b,f,...args));});Y.WestgateProportion326={sourceEquivalentWidth:3.30,nativeBoardWidth:4.44,
nativeBoardHeight:1.4,measured:false,fit:'frontal photo proportion; preserve native glyph aspect and current world tilt'};})();
// 6. water3-bridges309 & weiming-bridges310 & water392-road316
const clipEps=(poly,dist)=>K.polyClipFn(poly,dist,1e-10);function intersectTri(a,b){let out=a;const sign=Math.sign((b[1][0]-b[0][0])*(b[2][2]-b[0][2])-(b[1][2]-
b[0][2])*(b[2][0]-b[0][0]));for(let i=0;i<3&&out.length;i++){const p=b[i],q=b[(i+1)%3];out=clipEps(out,v=>sign*((q[0]-p[0])*(v[2]-p[2])-(q[2]-p[2])*(v[0]-p[0])));
}
return out;}
function subtractPolys(g,mask,eps){const out=new G.Geometry();for(const t of K.trisOf(g)){let polys=[t];for(const b of K.trisOf(mask)){const sign=Math.sign((b[1][
0]-b[0][0])*(b[2][2]-b[0][2])-(b[1][2]-b[0][2])*(b[2][0]-b[0][0]));if(!sign)continue;const next=[];for(const poly of polys){let inside=poly;for(let i=0;i<3&&
inside.length;i++){const p=b[i],q=b[(i+1)%3],d=v=>sign*((q[0]-p[0])*(v[2]-p[2])-(q[2]-p[2])*(v[0]-p[0]));const outside=clipEps(inside,v=>-d(v));if(outside.length>=
3)next.push(outside);inside=clipEps(inside,d);}}
polys=next;if(!polys.length)break;}
for(const p of polys)for(let i=1;i+1<p.length;i++){const q=[p[0],p[i],p[i+1]],n=M.cross(M.sub(q[1].slice(0,3),q[0].slice(0,3)),M.sub(q[2].slice(0,3),q[0].slice(
0,3)));if(Math.hypot(...n)>eps)out.tri(...q.map(v=>v.slice(0,3)),q.map(v=>v.slice(6,8)));}}
return out;}
(function (){const plans=new Map(),H=.62,T=.08,wg=F.surface(byPick(3).geometry,.5);const frame=f=>{const a=f.geometry.coordinates[0],b=f.geometry.coordinates.at(
-1),L=Math.hypot(b[0]-a[0],b[1]-a[1]),u=[(b[0]-a[0])/L,(b[1]-a[1])/L],n=[-u[1],u[0]],w=f.properties.width;return {f,a,b,L,u,n,w,to:p=>[(p[0]-a[0])*u[0]+(p[2]-a[
1])*u[1],p[1],(p[0]-a[0])*n[0]+(p[2]-a[1])*n[1]],at:(t,v,y)=>[a[0]+u[0]*t+n[0]*v,y,a[1]+u[1]*t+n[1]*v]};};const cutAxis=(poly,axis,limit,keepHigh)=>clipEps(poly,
v=>keepHigh?v[axis]-limit:limit-v[axis]);function clippedBounds(p,geo){const ts=[];for(const t of K.trisOf(geo)){let q=t.map(v=>p.to(v.slice(0,3)));for(const [a,
l,h]of [[0,0,true],[0,p.L,false],[2,-p.w/2,true],[2,p.w/2,false]])q=cutAxis(q,a,l,h);ts.push(...q.map(v=>v[0]));}return ts.length?[Math.min(...ts),Math.max(...
ts)]:null;}
for(const id of [710,527,472]){const p=frame(byPick(id));p.water=clippedBounds(p,wg);p.knots=id===527?[0,p.L]:[0,Math.max(0,p.water[0]-.25),Math.min(p.L,p.water[
1]+.25),p.L];p.heights=id===527?[H,H]:[.12,H,H,.12];plans.set(id,p);}
for(const id of [528,529]){const p=frame(byPick(id)),join=byPick(527).geometry.coordinates,atStart=join.some(q=>Math.hypot(q[0]-p.a[0],q[1]-p.a[1])<1e-6);p.water=
clippedBounds(p,wg);const flat=Math.max(.4,p.water?(atStart?p.water[1]:p.L-p.water[0])+.25:0),ramp=Math.min(Math.max(3.4,flat+2.5),p.L-.1);p.knots=atStart?[0,
flat,ramp,p.L]:[0,p.L-ramp,p.L-flat,p.L];p.heights=atStart?[H,H,.12,.12]:[.12,.12,H,H];plans.set(id,p);}
for(const id of [710,472]){const p=plans.get(id);let start=.02,end=.02;for(const f of features){if(f.properties.kind!=='road'||f.geometry.type!=='LineString'||f.properties.pickId===
id)continue;const atStart=f.geometry.coordinates.some(q=>Math.hypot(q[0]-p.a[0],q[1]-p.a[1])<1e-6),atEnd=f.geometry.coordinates.some(q=>Math.hypot(q[0]-p.b[0],q[
1]-p.b[1])<1e-6);if(!atStart&&!atEnd)continue;const range=clippedBounds(p,G.ribbon(f.geometry.coordinates,f.properties.width,.12));if(range){if(atStart)start=
Math.max(start,range[1]+.02);if(atEnd)end=Math.max(end,p.L-range[0]+.02);}}
const lo=p.water[0]-.25,hi=p.water[1]+.25;if(start>=lo||p.L-end<=hi)throw Error('Bridge approach needs independent reference');p.knots=[0,start,lo,hi,p.L-end,p.L];
p.heights=[.12,.12,H,H,.12,.12];p.aprons=[start,end];}
for(const p of plans.values()){const k=[p.knots[0]],h=[p.heights[0]];for(let i=1;i<p.knots.length;i++){const count=p.heights[i]===p.heights[i-1]?1:8;for(let j=1;
j<=count;j++){const t=j/count;k.push(p.knots[i-1]+(p.knots[i]-p.knots[i-1])*t);h.push(p.heights[i-1]+(p.heights[i]-p.heights[i-1])*t*t*(3-2*t));}}p.knots=k;p.heights=
h;}
function height(p,t){for(let i=1;i<p.knots.length;i++)if(t<=p.knots[i]+1e-8){const d=p.knots[i]-p.knots[i-1],s=d?(t-p.knots[i-1])/d:0;return p.heights[i-1]+M.clamp(
s,0,1)*(p.heights[i]-p.heights[i-1]);}return p.heights.at(-1);}
function renderRoad(f,add){const p=plans.get(f.properties.pickId);if(!p||p.f.properties.id!==f.properties.id)return false;const top=new G.Geometry(),shell=new G.Geometry(
),half=p.w/2;for(let i=1;i<p.knots.length;i++){const lo=p.knots[i-1],hi=p.knots[i];if(hi-lo<1e-8)continue;const a=p.at(lo,-half,height(p,lo)),b=p.at(hi,-half,
height(p,hi)),c=p.at(hi,half,height(p,hi)),d=p.at(lo,half,height(p,lo));top.quad(d,c,b,a);const low=q=>[q[0],q[1]-T,q[2]],A2=low(a),B2=low(b),C2=low(c),D2=low(d);
shell.quad(A2,B2,C2,D2);shell.quad(a,b,B2,A2);shell.quad(c,d,D2,C2);if(i===1)shell.quad(d,a,A2,D2);if(i===p.knots.length-1)shell.quad(b,c,C2,B2);}
const walk=['footway','path','steps'].includes(f.properties.tags.highway),color=walk?'#cbc7b7':'#9a9f96',mat=walk?7:15;add('water3-bridge309-top-'+f.properties.pickId,
top,color,mat,f.properties.pickId);add('water3-bridge309-shell-'+f.properties.pickId,shell,color,mat,f.properties.pickId);if(f.properties.pickId===527)for(const [
other,end]of [[528,0],[529,1]]){const q=plans.get(other),t=end?p.L:0,node=p.at(t,0,H),qt=other===528?q.L:0;for(const side of [-1,1]){const a=p.at(t,side*half,H),
b=q.at(qt,side*q.w/2,H),center=node.map((v,i)=>(v+a[i]+b[i])/3),contains=r=>{const v=r.to(center);return v[0]>=-1e-8&&v[0]<=r.L+1e-8&&Math.abs(v[2])<=r.w/2+1e-8;
};if(contains(p)||contains(q))continue;let tri=[node,a,b];if(M.cross(M.sub(a,node),M.sub(b,node))[1]<0)tri.reverse();const g=new G.Geometry(),low=tri.map(v=>[v[
0],v[1]-T,v[2]]);g.tri(...tri);g.tri(low[2],low[1],low[0]);for(let i=0;i<3;i++){const j=(i+1)%3;g.quad(tri[i],low[i],low[j],tri[j]);}
add('water3-bridge309-joint-'+other+'-'+side,g,color,mat,527);}}
return true;}
function route(g,edge){const selected=[...plans.values()].filter(p=>p.f.properties.id===edge?.source);if(!selected.length)return g;let changed=false,polys=K.trisOf(
g);for(const p of selected){const next=[];for(const poly of polys){const loc=poly.map(v=>[...p.to(v),...v.slice(3)]),ts=loc.map(v=>v[0]),vs=loc.map(v=>v[2]);if(
Math.max(...ts)<=0||Math.min(...ts)>=p.L||Math.max(...vs)<=-p.w/2||Math.min(...vs)>=p.w/2){next.push(poly);continue;}
let inside=loc,rem=[];for(const [axis,lim,high]of [[0,0,true],[0,p.L,false],[2,-p.w/2,true],[2,p.w/2,false]]){const outside=cutAxis(inside,axis,lim,!high);if(
outside.length>=3)rem.push(outside);inside=cutAxis(inside,axis,lim,high);if(!inside.length)break;}
const back=q=>q.map(v=>[...p.at(v[0],v[2],v[1]),...v.slice(3)]);next.push(...rem.map(back));if(inside.length<3)continue;changed=true;for(let i=1;i<p.knots.length;
i++){const seg=cutAxis(cutAxis(inside,0,p.knots[i-1],true),0,p.knots[i],false);if(seg.length<3)continue;for(const v of seg)v[1]=.32+height(p,v[0])-.12;next.push(
back(seg));}}
polys=next;}
if(!changed)return g;const out=new G.Geometry();for(const q of polys)for(let i=1;i<q.length-1;i++){const v=[q[0],q[i],q[i+1]];if(Math.hypot(...M.cross(M.sub(v[1].slice(
0,3),v[0].slice(0,3)),M.sub(v[2].slice(0,3),v[0].slice(0,3))))<1e-9)continue;out.tri(...v.map(p=>p.slice(0,3)),v.map(p=>p.slice(6,8)));}
return out;}
Y.Water3Bridges309={renderRoad,route,plans,height,H,T};})();(function (){const H=.62,T=.08,bridges=new Map(),approaches=new Map(),water=F.surface(byPick(252).geometry,
.5);const frame=(a,b)=>{const L=Math.hypot(b[0]-a[0],b[1]-a[1]),u=[(b[0]-a[0])/L,(b[1]-a[1])/L];return {a,b,L,t:p=>(p[0]-a[0])*u[0]+(p[2]-a[1])*u[1]};};const raw=
f=>G.ribbon(f.geometry.coordinates,f.properties.width,.12,false),wet=K.trisOf(water),nodes=[];for(const id of [146,276,440]){const f=byPick(id),p={...frame(f.geometry.coordinates[
0],f.geometry.coordinates.at(-1)),f,raw:raw(f)};bridges.set(id,p);for(const [end,node]of f.geometry.coordinates.entries())nodes.push({bridge:id,end,node,faces:K.trisOf(
p.raw),caps:(end?[1,2]:[0,5]).map(i=>p.raw.v.slice(i*8,i*8+3)),plans:[]});}
const allowed={146:[145,176,687,147],276:[103],440:[441,442]};for(const node of nodes)for(const id of allowed[node.bridge]){const f=byPick(id),coords=f.geometry.coordinates,
index=coords.findIndex(q=>Math.hypot(q[0]-node.node[0],q[1]-node.node[1])<1e-6);if(index<0)continue;const geo=raw(f);for(const j of [index-1,index+1]){if(!coords[
j])continue;const seg=Math.min(index,j),v=geo.v.slice(seg*48,seg*48+48),p={...frame(node.node,coords[j]),f,segment:seg,raw:{v},node};p.farLimit=Math.min(...(
index<j?[1,2]:[0,5]).map(i=>p.t(v.slice(i*8,i*8+3))))-.02;node.plans.push(p);node.caps.push(...(index<j?[0,5]:[1,2]).map(i=>v.slice(i*8,i*8+3)));node.faces.push(
...K.trisOf(p.raw));if(!approaches.has(id))approaches.set(id,[]);approaches.get(id).push(p);}}
for(const plans of approaches.values())for(const p of plans){const own=K.trisOf(p.raw),limit=Math.min(6,p.farLimit);let flat=.4,waterEnd=null,overlapEnd=0;for(
const t of own)for(const q of wet)for(const v of clipEps(clipEps(intersectTri(t,q),v=>p.t(v)),v=>limit-p.t(v)))waterEnd=Math.max(waterEnd??0,p.t(v));if(waterEnd!==
null)flat=Math.max(flat,waterEnd+.25);for(const t of own)for(const other of p.node.faces){if(own.some(q=>q.every((v,i)=>v[0]===other[i][0]&&v[2]===other[i][2])))continue;
for(const v of clipEps(clipEps(intersectTri(t,other),v=>p.t(v)),v=>limit-p.t(v)))overlapEnd=Math.max(overlapEnd,p.t(v));}
for(const other of p.node.plans){if(other===p)continue;const cap=G.ribbon([other.a,other.b],1.8,.32).v.slice(0,48);for(const t of own)for(const q of K.trisOf({v:
cap}))for(const v of clipEps(clipEps(intersectTri(t,q),v=>p.t(v)),v=>limit-p.t(v)))flat=Math.max(flat,p.t(v)+.02);}
flat=Math.max(flat,overlapEnd+.02);const end=Math.min(flat+3,p.farLimit);if(end-flat<1.5)throw Error('Weiming bridge approach requires wider scoped evidence');
const min=Math.min(...p.raw.v.filter((_,i)=>i%8===0).map((_,i)=>p.t(p.raw.v.slice(i*8,i*8+3))));p.knots=[min,flat];p.heights=[H,H];for(let j=1;j<=8;j++){const s=
j/8;p.knots.push(flat+(end-flat)*s);p.heights.push(H-(H-.12)*s*s*(3-2*s));}
p.end=end;p.flat=flat;p.waterEnd=waterEnd;p.overlapEnd=overlapEnd;}
function height(p,t){if(t<=p.knots[0])return H;for(let i=1;i<p.knots.length;i++)if(t<=p.knots[i]){const d=p.knots[i]-p.knots[i-1],s=d?(t-p.knots[i-1])/d:0;
return p.heights[i-1]+(p.heights[i]-p.heights[i-1])*s;}return .12;}
function emit(g,poly,map){for(let i=1;i+1<poly.length;i++){const q=[poly[0],poly[i],poly[i+1]].map(v=>{const p=v.slice();if(map)p[1]=map(p);return p;}),n=M.cross(
M.sub(q[1].slice(0,3),q[0].slice(0,3)),M.sub(q[2].slice(0,3),q[0].slice(0,3)));if(Math.hypot(...n)>=1e-9)g.tri(...q.map(v=>v.slice(0,3)),q.map(v=>v.slice(6,8)));
}}
function split(g,p,offset=0){const top=new G.Geometry(),rest=new G.Geometry();for(const t of K.trisOf(g)){if(Math.min(...t.map(p.t))>=p.end-1e-10){rest.v.push(
...t.flat());continue;}
emit(rest,clipEps(t,v=>p.t(v)-p.end));for(let i=1;i<p.knots.length;i++)emit(top,clipEps(clipEps(t,v=>p.t(v)-p.knots[i-1]),v=>p.knots[i]-p.t(v)),v=>height(p,p.t(
v))+offset);}
return {top,rest};}
function shell(top){const out=new G.Geometry(),edges=new Map(),key=p=>p.map(x=>Math.fround(x)).join(',');for(const t of K.trisOf(top)){const q=t.map(v=>v.slice(
0,3)),lo=q.map(v=>[v[0],v[1]-T,v[2]]);out.tri(lo[2],lo[1],lo[0]);for(let i=0;i<3;i++){const a=q[i],b=q[(i+1)%3],k=[key(a),key(b)].sort().join('|');if(edges.has(
k))edges.delete (k);else edges.set(k,[a,b]);}}
for(const [a,b]of edges.values())out.quad(a,[a[0],a[1]-T,a[2]],[b[0],b[1]-T,b[2]],b);return out;}
function junction(node){const center=[node.node[0],H,node.node[1]],seen=new Set(),ring=node.caps.filter(v=>{const k=v[0].toFixed(9)+','+v[2].toFixed(9);if(seen.has(
k))return false;seen.add(k);return true;}).map(v=>[v[0],H,v[2]]).sort((a,b)=>Math.atan2(a[2]-center[2],a[0]-center[0])-Math.atan2(b[2]-center[2],b[0]-center[0])),
g=new G.Geometry();const inside=(p,t)=>{const cross=(a,b,c)=>(b[0]-a[0])*(c[2]-a[2])-(b[2]-a[2])*(c[0]-a[0]),sign=Math.sign(cross(...t));return t.every((a,i)=>
cross(a,t[(i+1)%3],p)*sign>=-1e-10);};for(let i=0;i<ring.length;i++){const a=ring[i],b=ring[(i+1)%ring.length],m=center.map((v,k)=>(v+a[k]+b[k])/3);if(node.faces.some(
t=>inside(m,t)))continue;const t=[center,a,b];if(M.cross(M.sub(a,center),M.sub(b,center))[1]<0)t.reverse();emit(g,t.map(v=>[...v,0,1,0,0,0]));}
return g;}
const finishRaw=(f,g)=>Y.Road717Join.clip(f,Y.Road511Join.clip(f,Y.Road745159.clip(f,Y.Road748Join.clip(f,Y.StudentCenterSouth46.clipGroundRibbon(Y.Landscape42.warp(
g))))));function renderRoad(f,add,merged){const id=f.properties.pickId,p=bridges.get(id),plans=approaches.get(id);if(!p&&!plans)return false;const mat=7,color=
'#cbc7b7',submit=(key,g)=>{if(g.v.length)add(key,g,color,mat,id);};if(p){const top=new G.Geometry();for(const t of K.trisOf(p.raw))emit(top,t,()=>H);submit(
'weiming310-deck-'+id,top);submit('weiming310-shell-'+id,shell(top));for(const node of nodes.filter(n=>n.bridge===id)){const j=junction(node);submit(
'weiming310-joint-'+id+'-'+node.end,j);submit('weiming310-joint-shell-'+id+'-'+node.end,shell(j));}}else {const g=raw(f),rest=new G.Geometry();for(let j=0;j<g.v.length/
48;j++){const v=g.v.slice(j*48,j*48+48),plan=plans.find(p=>p.segment===j);if(!plan){rest.v.push(...v);continue;}const q=split({v},plan);rest.v.push(...q.rest.v);
submit('weiming310-approach-'+id+'-'+j,q.top);submit('weiming310-approach-shell-'+id+'-'+j,shell(q.top));}
if(rest.v.length)merged('footpaths',finishRaw(f,rest),color,mat);}
return true;}
function routeWeiming(g,edge){const f=features.find(f=>f.properties.id===edge.source),bridge=f&&bridges.get(f.properties.pickId),plans=f&&approaches.get(f.properties.pickId);
if(!bridge&&!plans)return g;if(bridge){const out=new G.Geometry();for(const t of K.trisOf(g))emit(out,t,()=>H+.20);return out;}
const p=plans.find(p=>edge.points.every(q=>{const v=[q[0],0,q[1]],t=p.t(v),cross=(q[0]-p.a[0])*(p.b[1]-p.a[1])-(q[1]-p.a[1])*(p.b[0]-p.a[0]);return Math.abs(
cross)<1e-5&&t>=-1e-5&&t<=p.L+1e-5;}));if(!p||Math.min(...K.trisOf(g).flat().map(p.t))>=p.end)return g;const q=split(g,p,.20);q.top.v.push(...q.rest.v);return q.top;
}
function route(g,edge){const old=Y.Water3Bridges309,p=old&&old.plans.get(527);if(!p||edge.source!==p.f.properties.id)return routeWeiming(g,edge);const out=new G.Geometry(
);out.v.push(...g.v);for(const [other,end]of [[528,0],[529,1]]){const q=old.plans.get(other),t=end?p.L:0,qt=other===528?q.L:0,node=p.at(t,0,.82);if(!edge.points.some(
v=>Math.hypot(v[0]-node[0],v[1]-node[2])<1e-6))continue;const tri=[node,p.at(t,.9,.82),q.at(qt,.9,.82)];if(M.cross(M.sub(tri[1],node),M.sub(tri[2],node))[1]<0)tri.reverse(
);out.tri(...tri);}
return out;}
Y.WeimingBridges310={renderRoad,route,bridges,approaches,nodes,height,H,T,split,shell};})();
// 7. yannan-identity316 & yannan-vegetation316
(function (){const clone=x=>JSON.parse(JSON.stringify(x));const old61=clone(byPick(267)),old62=clone(byPick(266)),old63=clone(byPick(804));const roof62=[[-130.1,
466.0],[-101.0,465.3],[-100.6,477.6],[-106.9,477.8],[-107.0,474.9],[-122.3,475.3],[-122.2,478.4],[-129.8,478.6],[-130.1,466.0]];function set(id,geo,sourceId,
basis){const f=byPick(id),p=f.properties;f.geometry=clone(geo);const pts=geo.coordinates[0],xs=pts.map(v=>v[0]),zs=pts.map(v=>v[1]);p.bounds=[Math.min(...xs),
Math.min(...zs),Math.max(...xs),Math.max(...zs)];p.centre=[(p.bounds[0]+p.bounds[2])/2,(p.bounds[1]+p.bounds[3])/2];p.envelopeMetres=[p.bounds[2]-p.bounds[0],p.bounds[
3]-p.bounds[1]];p.previousSourceId=p.id;p.id=sourceId;p.url=sourceId.startsWith('way/')?'https://www.openstreetmap.org/'+sourceId:
'http://pku-viewer.yuancj.com/ds/clo5g34uw0048wlew3px8g0q7';p.source='PKU public digital museum named points and textured scene';p.confidence=
'image-registered-candidate';p.scopeNote=basis;p.registration316={previousGeometry:clone(id===267?old61.geometry:id===266?old62.geometry:old63.geometry),
reference:'http://pku-viewer.yuancj.com/ds/clo5g34uw0048wlew3px8g0q7',boundaryIsSurvey:false};if(p.recovery32){p.recovery32.ids=[sourceId];p.recovery32.note=
basis;}}
if(!byPick(267).properties.registration316){set(267,old62.geometry,'way/866277604','官方61点及红瓦窄长屋匹配此原OSM轮廓；旧61门棚细节保留，门向为原模型继承待独审。');set(804,old61.geometry,
'way/866277605','官方63点及中式工字屋匹配此原OSM轮廓；撤原manual63重复位置，屋体细节待完整新足迹审核。');set(266,{type:'Polygon',coordinates:[roof62]},'manual/yannan-62-registered316',
'官方62点和定向纹理模型识别的南侧凹形屋面；东檐树遮小段为拟合，轮廓是屋顶包络非地面墙脚测绘。');}
const prior=A.render;A.render=function (b,f,add){if(f.properties.pickId===266){const id=b.id;b.id=266;try{b.local(0,0,0,0,()=>{b.heritageSmallHouse(-115.45,
470.30,27.95,8.95,2.30,1,{bays:4,rise:1.14,detailed:true});b.heritageSmallHouse(-126.0,472.10,7.15,11.95,2.30,1,{door:false,bays:2,rise:1.14,detailed:true,
roofTurn:true});b.heritageSmallHouse(-103.8,471.45,5.55,11.25,2.30,1,{door:false,bays:2,rise:1.14,detailed:true,roofTurn:true});b.box(-114.7,.35,474.92,14.1,.21,
1.43,'#b3b4a9',10,.25);b.box(-114.7,.1225,474.92,14.1,.245,1.43,'#b3b4a9',10,.25);for(let i=0;i<5;i++)b.box(-121.4+i*3.35,1.72,475.35,.11,2.72,.11,'#596253',20,
1.05);b.box(-114.7,3.08,475.35,14.1,.12,.16,'#596253',20,1.05);b.heritagePlaque('62',-100.57,2.5,470.6,.44,.44,Math.PI/2,true);});}finally{b.id=id;}
return {id:f.properties.id,source:862,strategy:'registered-three-wing62',registration316:true};}
if(f.properties.pickId!==804)return prior.call(this,b,f,add);const main=clone(f),south=[[-161.2,440.7],[-144.4,440.7],[-144.4,448.75],[-161.2,448.75],[-161.2,
440.7]];main.geometry={type:'Polygon',coordinates:[south]};main.properties.bounds=[-161.2,440.7,-144.4,448.75];main.properties.centre=[-152.8,444.725];const result=
prior.call(this,b,main,add),id=b.id;b.id=804;try{b.local(0,0,0,0,()=>{b.box(-153.54,1.33,427.45,15.49,2.60,9.90,'#a4a49b',18,.6);b.box(-157.16,1.33,436.875,8.24,
2.60,9.15,'#a4a49b',18,.6);b.heritageRoof(-153.54,2.63,427.45,16.19,10.60,1.27,'hip','#666c64',true);b.local(-157.16,0,436.875,Math.PI/2,()=>b.heritageRoof(0,
2.63,0,9.85,8.94,1.27,'hip','#666c64',true));});}finally{b.id=id;}
return {...result,registration316:true,additionalVisibleWings:2};};Y.YannanIdentity316={targetIds:[266,267,804],status:'private-candidate-unreviewed',roof62};
const historical=[{type:'Feature',properties:{id:'way/866277604',name:'62号楼',kind:'building',tags:{building:'yes',name:'62号楼','name:zh':'62号楼','name:zh-Hans':
'62号楼','name:zh-Hant':'62號樓',operator:'北京大学',smoking:'no',wheelchair:'yes'},source:'OpenStreetMap',updated:'2022-12-28',url:
'https://www.openstreetmap.org/way/866277604',confidence:'coordinate-reference-not-survey',scopeNote:'具名地图要素与既有资料核对；保持当前多边形。 高度与未见细部仍为参考拟合。',centre:[-120.2145,
438.342],bounds:[-126.372,427.594,-114.057,449.09],envelopeMetres:[12.2,21.4],label:'燕南园62号 · 历史建筑',pickId:266,height:3.9,heightSource:'既有逐楼资料模型参数，未实测',floors:1,
category:'园林',width:3,widthSource:'显示宽度估计，道路中心线保留',roofTreatment:'flat',architecture:{summary:null,strategy:'villa',style:'heritage',roofObservation:
'树冠或阴影遮挡，未据此推定屋顶细节',atlasNumber:138,description:'编号属于50—66号历史建筑群。未据此推断现住户或当前内部用途。 v22按上传编号详图重排所在街块，门牌保留；图示位置和庭院轮廓不等同于实测。',detail:
'单层中式凹字形院落。模型尺寸、窗数及不可见侧背立面为近似；图上位置沿用示意框架，未完成实测配准。',limits:'保留当前底图占地；高度、屋面坡度、未见立面及细部仍为参照拟合。',legacyIds:[862]},aliases:['62号院','历史建筑','燕南62','燕南园62',
'燕南园62号 · 历史建筑'],recovery32:{legacyId:862,ids:['way/866277604'],label:'燕南园62号 · 历史建筑',strategy:'villa',note:'具名地图要素与既有资料核对；保持当前多边形。',url:
'https://www.openstreetmap.org/way/866277604'},displayName:'燕南园62号 · 历史建筑',legacyId:862,legacyType:'historicVilla'},geometry:{type:'Polygon',coordinates:[[[-
126.372,427.683],[-126.227,449.09],[-114.057,449.001],[-114.211,427.594],[-126.372,427.683]]]}},{type:'Feature',properties:{id:'way/866277605',name:'61号楼',kind:
'building',tags:{building:'yes',name:'61号楼','name:zh':'61号楼','name:zh-Hans':'61号楼','name:zh-Hant':'61號樓',operator:'北京大学',smoking:'no',wheelchair:'yes'},source:
'OpenStreetMap',updated:'2022-12-28',url:'https://www.openstreetmap.org/way/866277605',confidence:'coordinate-reference-not-survey',scopeNote:
'具名地图要素与既有资料核对；保持当前多边形。 高度与未见细部仍为参考拟合。',centre:[-152.8345,435.627],bounds:[-161.302,422.497,-144.367,448.757],envelopeMetres:[16.9,26.2],label:'燕南园61号 · 砖石小楼',
pickId:267,height:7.8,heightSource:'既有逐楼资料模型参数，未实测',floors:2,category:'园林',width:3,widthSource:'显示宽度估计，道路中心线保留',roofTreatment:'flat',architecture:{summary:null,
strategy:'villa',style:'heritage',roofObservation:'树冠或阴影遮挡，未据此推定屋顶细节',atlasNumber:139,description:'园内西侧的历史居所。 v22按上传编号详图重排所在街块，门牌保留；图示位置和庭院轮廓不等同于实测。',detail:
'两层砖石小楼；实拍可见坡屋顶与退入式阳台。模型尺寸、窗数及不可见侧背立面为近似；图上位置沿用示意框架，未完成实测配准。',limits:'保留当前底图占地；高度、屋面坡度、未见立面及细部仍为参照拟合。',legacyIds:[861]},aliases:['61号院','侯仁之故居','燕南61','燕南园61',
'燕南园61号 · 砖石小楼'],recovery32:{legacyId:861,ids:['way/866277605'],label:'燕南园61号 · 砖石小楼',strategy:'villa',note:'具名地图要素与既有资料核对；保持当前多边形。',url:
'https://www.openstreetmap.org/way/866277605'},displayName:'燕南园61号 · 砖石小楼',legacyId:861,legacyType:'historicVilla'},geometry:{type:'Polygon',coordinates:[[[-
161.285,422.497],[-145.793,422.508],[-145.793,432.413],[-153.035,432.413],[-153.035,440.663],[-144.367,440.663],[-144.367,448.757],[-161.302,448.746],[-161.285,
422.497]]]}},{type:'Feature',properties:{id:'manual/yannan-63',name:'燕南园63号 · 马寅初故居',label:'燕南园63号 · 马寅初故居',displayName:'燕南园63号 · 马寅初故居',kind:'building',tags:{
building:'yes'},source:'manual roof candidate / archived satellite',url:'https://fdcb.pku.edu.cn/yyww/wwxx/6b647accaf9a47c789793d785785200c.htm',reviewed:false,
confidence:'image-registered-candidate',scopeNote:
'楼号按已归档编号校图及相邻 50、51、61 号定位，轮廓按当前卫星屋顶补绘。树冠遮挡较重，63 号为约 ±8 米位置候选，需地面复核。 不是旧版示意坐标搬迁，也不是实测边界。 V34 另核对北大新闻网所引《燕东园和燕南园话旧》：63号位于燕南园东南部、正门朝南；文字不提供测量坐标，不据此缩小位置误差。 高度与未见细部仍为参考拟合。',
centre:[-175.4,427.4],bounds:[-183,420.8,-167.8,434],envelopeMetres:[15.2,13.2],pickId:804,height:3.9,heightSource:'既有逐楼资料模型参数，未实测',floors:1,category:'园林',width:
3,legacyId:863,aliases:['63号院','燕南63','燕南园63','燕南园63号 · 马寅初故居','马寅初故居'],legacyType:'historicVilla',roofTreatment:'pier',candidate32:true,recovery32:{legacyId:
863,ids:['manual/yannan-63'],label:'燕南园63号 · 马寅初故居',strategy:'villa',note:
'楼号按已归档编号校图及相邻 50、51、61 号定位，轮廓按当前卫星屋顶补绘。树冠遮挡较重，63 号为约 ±8 米位置候选，需地面复核。 不是旧版示意坐标搬迁，也不是实测边界。 V34 另核对北大新闻网所引《燕东园和燕南园话旧》：63号位于燕南园东南部、正门朝南；文字不提供测量坐标，不据此缩小位置误差。',url:
'https://fdcb.pku.edu.cn/yyww/wwxx/6b647accaf9a47c789793d785785200c.htm'},architecture:{summary:null,strategy:'villa',style:'heritage',roofObservation:
'影像可辨屋顶类型；未量测屋脊与坡度',atlasNumber:null,description:'南入口附近，注意与院外道路、矮墙的关系。 v22按上传编号详图重排所在街块，门牌保留；图示位置和庭院轮廓不等同于实测。',detail:
'五开间中式院落、庑殿式屋顶。模型尺寸、窗数及不可见侧背立面为近似；图上位置沿用示意框架，未完成实测配准。',limits:'保留当前底图占地；高度、屋面坡度、未见立面及细部仍为参照拟合。',legacyIds:[863]},frontObservation46:{target:[-175,1.5,430],
bounds:[-176.2,0,428.8,-173.8,3.4,431.2],yaw:.07,elevation:.2}},geometry:{type:'Polygon',coordinates:[[[-183,422],[-169,420.8],[-167.8,433],[-182,434],[-183,422]]]}}
];const histByPick=new Map(historical.map(f=>[f.properties.pickId,f])),generate=Y.Vegetation33.generate;Y.Vegetation33.generate=D=>generate({...D,features:D.features.map(
f=>histByPick.get(f.properties.pickId)||f)});})();
// 8. water392-road316
(function (){const paths={west243:[[-256.715,-408.94],[-254.6,-407],[-252.8,-403],[-251.3,-398],[-250.2,-394],[-249.3,-390],[-249.6,-386],[-250.1,-382],[-249.6,
-378],[-248.7,-374],[-248.3,-370],[-248.4,-366],[-249.4,-362],[-250.3,-358],[-250.9,-354],[-251.5,-350],[-252.2,-346],[-252.5,-342],[-251.8,-338],[-250.908,-
335.979]],branch481:[[-250.2,-394],[-247.1,-393.4],[-244.2,-393],[-242.5,-391.3],[-242.1,-388.5],[-242.8,-385],[-244,-382],[-243.8,-380],[-241.6,-378],[-240.4,-
376],[-241.1,-373],[-242.4,-370],[-242.8,-367],[-241.8,-364],[-241.2,-361.5],[-241.6,-359],[-243.2,-356],[-246,-353.8],[-248.7,-352],[-251.5,-350]],status:
'visual scan fit, not surveyed; south joint adjusted below by -.7m'};const source=new Map([[243,'way/679485578'],[481,'way/1101010420']]);const lengths=p=>{
const a=[0];for(let i=1;i<p.length;i++)a.push(a.at(-1)+Math.hypot(p[i][0]-p[i-1][0],p[i][1]-p[i-1][1]));return a;};function part(p,lo,hi){const d=lengths(p),L=d.at(
-1),at=t=>{t=Math.max(0,Math.min(L,t));let i=1;while(i+1<d.length&&d[i]<t)i++;const s=(t-d[i-1])/(d[i]-d[i-1]||1);return p[i-1].map((v,k)=>v+(p[i][k]-v)*s);};
const out=[at(lo)];for(let i=1;i+1<p.length;i++)if(d[i]>lo+1e-8&&d[i]<hi-1e-8)out.push(p[i]);out.push(at(hi));return out;}
paths.west243.at(-1)[0]-=.7;paths.branch481[paths.branch481.length-1]=paths.west243[15];const west=paths.west243,branch=paths.branch481,westParts=[west.slice(0,
5),west.slice(4,8),west.slice(7,14),west.slice(13,16),west.slice(15)];const bd=lengths(branch),branchCuts=[0,.16,.28,.47,.64,.80,1].map(t=>t*bd.at(-1));const eastParts=
[westParts[0],...branchCuts.slice(1).map((t,i)=>part(branch,branchCuts[i],t)),westParts[4]];const parts=new Map([[source.get(243),westParts],[source.get(481),
eastParts]]),nav=new Map(),routeJoins=new Map(),aliases=new Map(),neighborRoads=new Map(),joinPlans=new Map();const joinOld=[-250.908,-335.979],joinNew=west.at(
-1);for(const id of [215,216]){const f=byPick(id),p=f.geometry.coordinates,atStart=Math.hypot(p[0][0]-joinOld[0],p[0][1]-joinOld[1])<1e-6,k=atStart?0:p.length-1,
j=atStart?1:k-1,dist=Math.hypot(p[j][0]-p[k][0],p[j][1]-p[k][1]),t=Math.min(3/dist,1),cutPt=p[k].map((v,a)=>v+(p[j][a]-v)*t);const newParts=p.slice(1).map((v,i)=>
[p[i].slice(),v.slice()]);newParts[atStart?0:newParts.length-1]=atStart?[joinNew,cutPt,p[j]]:[p[j],cutPt,joinNew];parts.set(f.properties.id,newParts);source.set(
id,f.properties.id);joinPlans.set(id,{atStart,a:p[k],b:p[j],dist});neighborRoads.set(id,newParts.flatMap((a,i)=>i?a.slice(1):a));}
const emitPoly=(g,p)=>{for(let i=1;i+1<p.length;i++){const q=[p[0],p[i],p[i+1]],n=M.cross(M.sub(q[1].slice(0,3),q[0].slice(0,3)),M.sub(q[2].slice(0,3),q[0].slice(
0,3)));if(Math.hypot(...n)>1e-8)g.tri(...q.map(v=>v.slice(0,3)),q.map(v=>v.slice(6,8)));}};const subtract=(g,mask)=>subtractPolys(g,mask,1e-8);const roadInputs=
{west:west.map(p=>p.slice()),branch:branch.map(p=>p.slice()),westWidth:byPick(243).properties.width,branchWidth:byPick(481).properties.width},roadRibbon=G.ribbon;
let roadMeshes;const ensureRoadMeshes=()=>roadMeshes||(roadMeshes=(()=>{const westRoad=roadRibbon.call(G,roadInputs.west,roadInputs.westWidth,.12,false),
eastRoad=subtract(roadRibbon.call(G,roadInputs.branch,roadInputs.branchWidth,.12,false),westRoad);return {westRoad,eastRoad};})());function warpJoin(g,id){const plan=
joinPlans.get(id),u=plan.b.map((v,k)=>(v-plan.a[k])/plan.dist),t=v=>(v[0]-plan.a[0])*u[0]+(v[2]-plan.a[1])*u[1],out=new G.Geometry();for(const q of K.trisOf(g)){
if(q.every(v=>t(v)>=3-1e-9)){out.v.push(...q.flat());continue;}emitPoly(out,clipEps(q,v=>t(v)-3));emitPoly(out,clipEps(q,v=>3-t(v)).map(v=>{const p=v.slice();p[
0]-=.7*(1-M.clamp(t(v)/3,0,1));return p;}));}return out;}
function warpJoinRoad(g,id){const at=joinPlans.get(id).atStart?0:g.v.length-48,out=new G.Geometry();out.v.push(...g.v.slice(0,at),...warpJoin({v:g.v.slice(at,at+
48)},id).v,...g.v.slice(at+48));return out;}
function roadGeometry(f){const id=f.properties.pickId;if(id===243||id===481){const meshes=ensureRoadMeshes();return id===243?meshes.westRoad:meshes.eastRoad;}return Y.Road717Join.clip(
f,Y.Road511Join.clip(f,Y.Road745159.clip(f,Y.Road748Join.clip(f,Y.StudentCenterSouth46.clipGroundRibbon(Y.Landscape42.warp(warpJoinRoad(G.ribbon(f.geometry.coordinates,
f.properties.width,.12,false),id)))))));}
function renderRoad(f,add,merged){const id=f.properties.pickId;if(source.get(id)!==f.properties.id)return false;merged('footpaths',roadGeometry(f),'#cbc7b7',7);
return true;}
function rebuildRouteJoins(edgeBySource){const {westRoad,eastRoad}=ensureRoadMeshes();routeJoins.clear();const we=edgeBySource.get(source.get(243)),ee=
edgeBySource.get(source.get(481)),pairs=[...we.slice(1).map((e,i)=>[we[i],e]),[we[0],ee[1]],[ee[ee.length-2],we[we.length-1]]],paving=new G.Geometry();paving.v.push(
...westRoad.v,...eastRoad.v);const width=e=>e.source===source.get(243)?1.6:1.8,mesh=e=>G.ribbon(e.points,width(e),.32,false),tri=(p,a,b)=>{const g=new G.Geometry(
),area=(a[0]-p[0])*(b[2]-p[2])-(a[2]-p[2])*(b[0]-p[0]);if(Math.abs(area)>1e-12){if(area>0)g.tri(p,b,a);else g.tri(p,a,b);}return g;};for(const [a,b]of pairs){
let ai=-1,bi=-1;for(const i of [0,a.points.length-1])for(const j of [0,b.points.length-1])if(Math.hypot(a.points[i][0]-b.points[j][0],a.points[i][1]-b.points[j][
1])<1e-8){ai=i;bi=j;}
if(ai<0)throw Error('392 navigation join lost shared endpoint');const p=a.points[ai],ap=a.points[ai===0?1:ai-1],bp=b.points[bi===0?1:bi-1],ad=M.norm([p[0]-ap[0],
p[1]-ap[1]]),bd=M.norm([bp[0]-p[0],bp[1]-p[1]]),node=[p[0],.32,p[1]],mask=new G.Geometry();mask.v.push(...mesh(a).v,...mesh(b).v);for(const sign of [-1,1]){
const ac=[p[0]-ad[1]*width(a)*.5*sign,.32,p[1]+ad[0]*width(a)*.5*sign],bc=[p[0]-bd[1]*width(b)*.5*sign,.32,p[1]+bd[0]*width(b)*.5*sign],mid=ac.map((v,i)=>(v+bc[
i])*.5);for(const [e,q]of [[a,tri(node,ac,mid)],[b,tri(node,mid,bc)]]){const gap=subtract(q,mask),inside=subtract(gap,subtract(gap,paving));if(!inside.v.length)continue;
let g=routeJoins.get(e.id);if(!g){g=new G.Geometry();routeJoins.set(e.id,g);}g.v.push(...inside.v);}}}}
const build=Y.Network.build,route=Y.Network.route,routeEdges=Y.Network.routeEdges;Y.Network.build=function (roads){const g=build.call(this,roads);nav.clear();
aliases.clear();const edgeBySource=new Map([...source.values()].map(s=>[s,g.edges.filter(e=>e.source===s)]));if([...edgeBySource].some(([s,e])=>e.length!==parts.get(
s).length))throw Error('392 path graph changed: inspect before applying fit');for(const [s,edges]of edgeBySource)for(let i=0;i<edges.length;i++){const e=edges[i],
p=parts.get(s)[i].map(v=>v.slice());if(JSON.stringify(p)===JSON.stringify(e.points))continue;const originalPoints=e.points.map(v=>v.slice());e.points=p;e.length=
lengths(p).at(-1);g.nodes[e.a].p=p[0].slice();g.nodes[e.b].p=p.at(-1).slice();for(const n of [g.nodes[e.a],g.nodes[e.b]])for(const l of n.links)if(l.edge===e.id)l.cost=
e.length;nav.set(e.id,{source:s,index:i,p,originalPoints});}
const we=edgeBySource.get(source.get(243)),ee=edgeBySource.get(source.get(481));aliases.set(ee[0].id,we[0].id);aliases.set(ee.at(-1).id,we.at(-1).id);
rebuildRouteJoins(edgeBySource);return g;};Y.Network.route=function (g,a,b){const r=route.call(this,g,a,b);if(!r)return r;const ids=routeEdges(g,r);if(!ids.some(
id=>parts.has(g.edges[id].source)))return r;const points=[];for(let i=0;i<ids.length;i++){const e=g.edges[ids[i]],p=e.a===r.nodeIds[i]?e.points:e.points.slice().reverse(
);for(let j=points.length?1:0;j<p.length;j++)points.push(p[j].slice());}return {...r,points};};Y.Network.routeEdges=function (g,r){const ids=routeEdges.call(
this,g,r),we=g.edges.filter(e=>e.source===source.get(243)),ee=g.edges.filter(e=>e.source===source.get(481));if(!we.length||!ee.length)return ids;const map=new Map(
[[ee[0].id,we[0].id],[ee.at(-1).id,we.at(-1).id]]);return [...new Set(ids.concat(ids.filter(id=>map.has(id)).map(id=>map.get(id))))];};function routeMesh(g,e){
const p=nav.get(e.id);if(!p)return g;if(aliases.has(e.id))return new G.Geometry();const id=[...source].find(([,s])=>s===p.source)[0];if(joinPlans.has(id))return warpJoin(
G.ribbon(p.originalPoints,1.8,.32,false),id);const out=G.ribbon(e.points,id===243?1.6:1.8,.32,false),join=routeJoins.get(e.id);if(join)out.v.push(...join.v);
return out;}
Y.Water392Road316={renderRoad,route:routeMesh,paths,parts,subtract,source,roadGeometry,neighborRoads};})();
// 9. yannan267-ground316 & shaoyuan119-landing326
K.wrapRender(A,'render',f=>f.properties.pickId===267&&f.properties.id==='way/866277604',function (b,f,add,previous){const rows=[];const result=K.withProp(b.e,
'add',()=>(k,g,m,c,p,uv)=>{rows.push({k,g,m,c,p,uv});},()=>previous.call(this,b,f,add));const sills=rows.filter(r=>r.k==='v30-box'&&r.c==='#b3b4a9'&&r.p[0]===10&&
r.p[1]===267&&r.p[3]===.2),approaches=rows.filter(r=>r.k==='v30-clipped-267-villa-#b0aa99|21|0'&&r.p[0]===21&&r.p[1]===267);if(sills.length!==1||approaches.length!==
1)throw Error('Yannan61 inherited sill/center-axis approach changed');const sill=sills[0],m=new Float32Array(sill.m);if(m[1]!==0||m[9]!==0||m[4]!==0||m[6]!==0||
m[5]<=0)throw Error('Yannan61 sill vertical basis changed');const top=m[13]+m[5]/2,bottom=.035;m[5]=top-bottom;m[13]=(top+bottom)/2;for(const r of rows){if(r===
approaches[0])continue;b.e.add.call(b.e,r.k,r.g,r===sill?m:r.m,r.c,r.p,r.uv);}
return result;});K.wrapRender(A,'render',f=>f.properties.pickId===119&&f.properties.id==='way/240832231',function (b,f,...args){const previous=args.pop();let backing=
null,changed=0;const result=K.withProp(b.e,'add',emit=>function (k,g,m,c,p,uv){if(k==='v30-box'&&c==='#263331'&&p[1]===119)backing=Array.from(m);if(k===
'v30-box'&&c==='#bcbeba'&&p[1]===119&&Math.abs(m[13]+m[5]/2-.45040219)<1e-5){if(!backing||uv)throw Error('Entry datum changed');const depth=Math.hypot(m[8],m[9],
m[10]),n=[m[8]/depth,m[9]/depth,m[10]/depth],bd=Math.hypot(backing[8],backing[9],backing[10]);if(Math.abs((backing[13]-backing[5]/2)-(m[13]+m[5]/2))>1e-5)throw Error(
'Entry and tread heights no longer coincide');const dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0),oldInner=dot(Array.from(m).slice(12,15),n)-depth/2,target=dot(
backing.slice(12,15),n)+bd/2-.001,gap=oldInner-target;if(!(gap>.3&&gap<.5))throw Error('Unexpected entry gap');const next=new Float32Array(m),top=m[13]+m[5]/2,
base=.045;next[5]=top-base;next[13]=(top+base)/2;for(let i=0;i<3;i++){next[8+i]*=(depth+gap)/depth;next[12+i]-=n[i]*gap/2;}
for(const x of [-.5,.5])for(const z of [-.5,.5]){const q=M.apply(next,[x,0,z,1]);if(!F.inside([q[0],q[2]],f.geometry))throw Error(
'Landing leaves existing footprint');}
Y.Shaoyuan119Landing326={gap,depth,newDepth:depth+gap,base,top:m[13]+m[5]/2,backingBottom:backing[13]-backing[5]/2};m=next;changed++;}
return emit.call(this,k,g,m,c,p,uv);},()=>previous.call(this,b,f,...args));if(changed!==1)throw Error('Expected one existing top tread');return result;});
// 10. union338 & resource-hotel338
if(!Y.Union338){const ID='manual/union-white-building338',PICK=1339,feature=features.find(f=>f.properties.id===ID);if(!feature||feature.properties.pickId!==PICK||
features.filter(f=>f.properties.pickId===PICK).length!==1)throw Error('Union338 source feature missing or identity collision');const bounds=[-169.05,474.44,-
139.27,488.36],centre=[-154.16,481.40];const references=[{title:'校工会：小白楼新址鸟瞰定位图（2024-03-06）',url:'https://gh.pku.edu.cn/info/1018/14612.htm',note:
'正文明确校工会新址；已查看带箭头鸟瞰图，与家园东北、31楼西北的白色矩形屋面对应。'},{title:'校工会：迎新春校园定向健步走（2024-01-12）',url:'https://gh.pku.edu.cn/info/1078/14539.htm',note:
'正文明确小白楼新址与北侧广场；院落照片仅显示局部白墙、灰砖附房。'},{title:'校工会：工会后小院画展（2024-06-04）',url:'https://gh.pku.edu.cn/info/1030/15719.htm',note:'地点为家园食堂北、燕南园南侧入口；已查看官方院落照片。'},{title:
'北大新闻网：工会小白楼会议（2026-04-01）',url:'https://news.pku.edu.cn/xwzh/cf6ca481c3794df998e0566d83befa0d.htm',note:'2026年3月30日会议地点为工会小白楼一层，支持持续用途。'},{title:
'北大基建工程部：小白楼工会用房装修（2023-06-19）',url:'https://jjgcb.pku.edu.cn/zbtb/zbgg/1059jjgcb151034.htm',note:'装修面积766.67平方米不作为建筑占地面积。'},{title:'Esri World Imagery：屋顶包络',
url:'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer',note:'该处元数据为2026-01-11、Vantor WV02、0.5米分辨率、8.47米绝对精度；人工屋顶描边另含视差，不是测绘。'}];K.wrapRender(
A,'render',f=>f.properties.id===ID&&f.properties.pickId===PICK,b=>{const oldId=b.id;b.id=PICK;try{b.local(centre[0],0,centre[1],0,()=>{const W=29.18,D=13.32,
WALL_TOP=6.62,PARAPET=6.88;b.box(0,.23,0,29.42,.52,13.56,'#9ea39a',10);b.box(0,.49,0,29.52,.07,13.66,'#b8bbb0',24);b.box(0,3.55,0,W,WALL_TOP-.48,D,'#e5e5dc',24);
b.box(0,3.55,0,29.26,.14,13.40,'#d3d5cb',24);b.box(0,6.55,0,29.36,.15,13.50,'#d8dad0',24);b.box(0,WALL_TOP+.01,0,28.90,.06,13.04,'#7d8580',22);for(const z of [-
D/2+.13,D/2-.13])b.box(0,(WALL_TOP+PARAPET)/2,z,W,PARAPET-WALL_TOP,.26,'#e5e5dc',24);for(const x of [-W/2+.13,W/2-.13])b.box(x,(WALL_TOP+PARAPET)/2,0,.26,
PARAPET-WALL_TOP,D,'#e5e5dc',24);b.box(0,6.93,0,29.78,.14,13.92,'#c7cac0',19);const glass=new G.Geometry(),frames=new G.Geometry(),sills=new G.Geometry(),
unitBox=G.box();const pushBox=(g,cx,cy,cz,w,h,d,rot=0)=>{const co=Math.cos(rot),si=Math.sin(rot);for(let i=0;i<unitBox.v.length;i+=8){const lx=unitBox.v[i]*w,ly=
unitBox.v[i+1]*h,lz=unitBox.v[i+2]*d,nx=unitBox.v[i+3],ny=unitBox.v[i+4],nz=unitBox.v[i+5];g.vertex([cx+lx*co+lz*si,cy+ly,cz-lx*si+lz*co],[nx*co+nz*si,ny,-nx*si+
nz*co],unitBox.v.slice(i+6,i+8));}};const win=(cx,cy,cz,ww,wh,rot)=>{pushBox(glass,cx,cy,cz,ww-.08,wh-.08,.04,rot);for(const s of [-1,1]){const off=s*(ww/2-.035);
pushBox(frames,cx+off*Math.cos(rot),cy,cz-off*Math.sin(rot),.07,wh,.11,rot);pushBox(frames,cx,cy+s*(wh/2-.035),cz,ww,.07,.11,rot);}
pushBox(frames,cx,cy,cz,.05,wh-.08,.09,rot);pushBox(frames,cx,cy+wh*.16,cz,ww-.08,.045,.09,rot);pushBox(sills,cx,cy-wh/2-.07,cz,ww+.16,.09,.22,rot);};for(let fl=
0;fl<2;fl++){const y=fl===0?2.02:5.08;for(let i=0;i<7;i++){const x=(i-3)*3.85;if(!(fl===0&&i===3))win(x,y,-D/2-.03,1.88,1.58,Math.PI);win(x,y,D/2+.03,1.88,1.58,
0);}
for(let i=0;i<3;i++){const z=(i-1)*3.95;if(!(fl===0&&i===1))win(-W/2-.03,y,z,1.88,1.58,-Math.PI/2);win(W/2+.03,y,z,1.88,1.58,Math.PI/2);}}
b.mesh('union338-window-glass',glass,0,0,0,1,1,1,'#4a6467',28);b.mesh('union338-window-frames',frames,0,0,0,1,1,1,'#3c4647',29);b.mesh('union338-window-sills',
sills,0,0,0,1,1,1,'#d0d2c7',24);b.box(0,1.72,-D/2-.04,2.40,2.46,.08,'#394e50',28);for(const x of [-1.24,0,1.24])b.box(x,1.72,-D/2-.07,.08,2.48,.12,'#3c4647',29);
b.box(0,2.97,-D/2-.07,2.56,.09,.12,'#3c4647',29);b.box(0,3.22,-D/2-.56,3.40,.16,1.12,'#cfd2c8',24);b.box(0,3.26,-D/2-.56,3.44,.08,1.16,'#475253',29);b.box(0,.12,
-D/2-.38,3.20,.24,.72,'#afb3a9',10);b.box(-W/2-.04,1.66,0,.08,2.32,1.60,'#394e50',28);for(const z of [-.84,0,.84])b.box(-W/2-.07,1.66,z,.12,2.34,.08,'#3c4647',
29);b.box(-W/2-.07,2.84,0,.12,.09,1.76,'#3c4647',29);b.box(-W/2-.45,3.12,0,.90,.14,2.20,'#cfd2c8',24);b.box(-W/2-.45,3.16,0,.94,.07,2.24,'#475253',29);b.box(-W/
2-.32,.11,0,.64,.22,2.00,'#afb3a9',10);});}finally{b.id=oldId;}
return {strategy:'union338-white-building',identityVerified:true,roofEnvelopeMeasured:false,entranceVerified:false,facadeVerified:true,heightMeasured:false};});
Y.Union338={id:ID,pickId:PICK,feature,bounds,centre,references};}
(function (){const ID='way/240825484',PICK=1338;const ring=[[-373.86,644.10],[-366.60,741.04],[-305.22,736.49],[-306.80,715.37],[-341.29,717.93],[-346.96,642.11],
[-373.86,644.10]];const O=ring[0],R=Math.atan2(7.26,96.94),CO=Math.cos(R),SI=Math.sin(R),world=(x,z)=>[O[0]+x*CO+z*SI,O[1]-x*SI+z*CO];const references=[
'https://www.openstreetmap.org/way/240825484','https://isdplus.pku.edu.cn/ORIENTATION/zwb/lhqdzb1/zsap.htm',
'https://jjgcb.pku.edu.cn/zbtb/zbgg/1059jjgcb152055.htm','https://www.iinhotel.com/45593','https://pavo.elongstatic.com/i/tHotel800_600/nw_000dhe3d.jpg',
'https://services.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer'];const feature=features.find(f=>f.properties.id===ID);if(!feature||feature.properties.pickId!==
PICK||features.filter(f=>f.properties.pickId===PICK).length!==1)throw Error('Resource Hotel338 source feature missing or identity collision');const C={wall:
'#d6d3c7',red:'#a35f53',stone:'#bcbcaf',glass:'#637b7d',frame:'#d0d3cb',roof:'#555e67',flat:'#92968b'};function render(b,f){b.id=f.properties.pickId;return K.withProp(
b.e,'add',oldAdd=>function (k,...args){return oldAdd.call(this,'resource-hotel338-'+k,...args);},()=>{function face(width,bottom,top,holes,color=C.wall,
redStrips=[]){const levels=[bottom,top,...holes.flatMap(h=>[h.lo,h.hi])].sort((a,c)=>a-c);const wall=(a,c,lo,hi)=>{const cuts=[a,c,...redStrips.flat().filter(x=>
x>a&&x<c)].sort((a,c)=>a-c);for(let k=1;k<cuts.length;k++){const l=cuts[k-1],r=cuts[k];if(r<=l)continue;const middle=(l+r)/2,col=redStrips.some(q=>middle>=q[0]&&
middle<=q[1])?C.red:color;b.box(middle,(lo+hi)/2,.17,r-l,hi-lo,.34,col,24);}};for(let j=1;j<levels.length;j++){const lo=levels[j-1],hi=levels[j];if(hi<=lo)continue;
let cursor=0;for(const h of holes.filter(h=>h.lo<=lo&&h.hi>=hi).sort((a,c)=>a.x-c.x)){wall(cursor,h.x-h.w/2,lo,hi);cursor=h.x+h.w/2;}wall(cursor,width,lo,hi);}
for(const h of holes){b.box(h.x,(h.lo+h.hi)/2,.20,h.w-.05,h.hi-h.lo-.05,.055,C.glass,5);for(const xx of [h.x-h.w/2,h.x,h.x+h.w/2])b.box(xx,(h.lo+h.hi)/2,.28,.06,
h.hi-h.lo,.12,C.frame,29);for(const yy of [h.lo,h.hi])b.box(h.x,yy,.28,h.w,.08,.14,C.frame,29);}}
for(let i=0;i<ring.length-1;i++){const a=ring[i],q=ring[i+1],len=Math.hypot(q[0]-a[0],q[1]-a[1]),n=Math.max(3,Math.round(len/4.25));b.local(a[0],0,a[1],-Math.atan2(
q[1]-a[1],q[0]-a[0]),()=>{const holes=[];for(let fl=0;fl<6;fl++)for(let j=0;j<n;j++){const x=(j+.5)*len/n,w=len/n*.65;if(i===0&&fl===0&&x+w/2>66.45&&x-w/2<70.55)continue;
holes.push({x,w,lo:.85+fl*3.35,hi:2.70+fl*3.35});}
if(i===0)holes.push({x:68.5,w:4.1,lo:.28,hi:3.20,door:true});face(len,0,20.65,holes,C.wall,i===0?[10.5,32,49].map(z=>[z-3.4,z+3.4]):[]);for(const y of [.30,3.35,
20.6]){if(i===0&&y===.30){for(const [x,c]of [[0,66.45],[70.55,len]])b.box((x+c)/2,y,0,c-x,.16,.42,C.stone,24);}else b.box(len/2,y,0,len,.16,.42,C.stone,24);}});
}
function tower(cx,cz,w,d,bottom,top,rows,small=false){const pts=[[cx-w/2,cz-d/2],[cx-w/2,cz+d/2],[cx+w/2,cz+d/2],[cx+w/2,cz-d/2]];for(let i=0;i<4;i++){const a=
pts[i],q=pts[(i+1)%4],width=Math.hypot(q[0]-a[0],q[1]-a[1]);b.local(a[0],0,a[1],-Math.atan2(q[1]-a[1],q[0]-a[0]),()=>{const holes=small?(i===0?[{x:width/2,w:
1.05,lo:21.55,hi:22.75}]:[]):rows.map(y=>({x:width/2,w:width-1.5,lo:y-.9,hi:y+.9}));face(width,bottom,top,holes,C.red);if(!small&&(i===0||i===1||i===3))for(
const y of rows)for(const j of [-3,-2,-1,1,2,3])b.box(width/2+j*1.2,y,.28,.065,1.9,.08,C.frame,29);});}}
b.mesh('flat-roof',G.polygon(ring.slice(0,-1),20.65),0,0,0,1,1,1,C.flat,7);b.local(O[0],0,O[1],R,()=>{b.roof(4.7,20.65,48.5,96.8,10.4,2.1,C.roof,Math.PI/2,.94);
for(const z of [10.5,32.0,49.0]){tower(5.1,z,7.6,6.8,19.85,23.25,[],true);b.roof(5.1,23.25,z,8.7,7.8,2.4,C.roof,0,.02);}
tower(7,84.8,10,11,20.65,26.95,[22.1,25.0]);for(const y of [22.1,25.0])b.roof(7,y+1.15,84.8,12.0,13.0,1.35,C.roof,0,.72);b.roof(7,27.0,84.8,11.8,12.7,4.2,C.roof,
0,.70);for(const [x,z,w,d]of [[43.8,76.5,34.5,.25],[61.6,86.7,.25,21],[43.8,97.1,35.3,.25]])b.box(x,21.0,z,w,.7,d,C.stone,24);b.box(-1.2,3.4,68.5,2.9,.22,5.2,C.stone,
24);b.box(-1.3,.14,68.5,3.2,.28,5.0,C.stone,24);});return {strategy:'resource-hotel338',sourceOutlinePreserved:true,historicalExterior:true,heightMeasured:false,
wholeFacadeVerified:false};});}
K.wrapRender(A,'render',f=>f.properties.id===ID,render);Y.ResourceHotel338={id:ID,pickId:PICK,feature,ring,world,render,references};})();
// --- water280 & water358 ---
(function (){const createClip=Y.Water244.createClip,createTerrainProfile=Y.PondTerrainProfile.create;const w280Ids=new Map([[35,'way/33457282'],[280,
'way/876428132']]),w280Feats=[...w280Ids].map(([pick,id])=>Y.CAMPUS.features.find(f=>f.properties.pickId===pick&&f.properties.id===id)),w280Bridge=Y.CAMPUS.features.find(
f=>f.properties.pickId===298&&f.properties.id==='way/970687416');const H280={water:-.55,bottom:-1.05,deck:.12,slab:.24},samePt=(a,b)=>a[0]===b[0]&&a[1]===b[1],
w280Edges=[];for(const f of w280Feats){const r=f.geometry.coordinates[0],s=Math.sign(F.area(r));for(let i=1;i<r.length;i++){const a=r[i-1],b=r[i],l=Math.hypot(b[
0]-a[0],b[1]-a[1]);w280Edges.push({a,b,pick:f.properties.pickId,sign:s,n:[-(b[1]-a[1])/l*s,(b[0]-a[0])/l*s]});}}
const w280Boundary=w280Edges.filter(e=>!w280Edges.some(q=>q!==e&&((samePt(e.a,q.b)&&samePt(e.b,q.a))||(samePt(e.a,q.a)&&samePt(e.b,q.b))))),w280Prof=
createTerrainProfile(w280Feats.flatMap(f=>f.geometry.coordinates[0]));let w280Active=false,w280BridgeActive=false,w280Last=[];const w280Descs=w280Feats.map((f,i)=>
({id:f.properties.id,ring:f.geometry.coordinates[0],clip:createClip(f.geometry.coordinates[0]),...(i?{}:{observe:w280Prof.observe,begin(){w280Prof.begin();
w280Active=false;w280BridgeActive=false;w280Last=[];}})}));Y.Water280={ids:w280Ids,features:w280Feats,bridge:w280Bridge,H:H280,boundary:w280Boundary,descriptors:
w280Descs,get profile(){return w280Last;},render(f,add){if(w280Ids.get(f.properties.pickId)!==f.properties.id)return false;w280Active=true;const pick=f.properties.pickId;
add('water-'+pick,F.surface(f.geometry,H280.water),'#689a91',4,pick);add('water280-bed-'+pick,F.surface(f.geometry,H280.bottom),'#757b67',10,pick);return true;},
renderRoad(f){if(f.properties.pickId!==298||f.properties.id!==w280Bridge.properties.id)return false;w280BridgeActive=true;return true;},finish(add){if(!w280Active)return;
w280Last=[];for(const pick of w280Ids.keys()){const g=new G.Geometry();for(const e of w280Boundary.filter(e=>e.pick===pick)){const nodes=w280Prof.segments(e.a,e.b);
w280Last.push({pick,a:e.a,b:e.b,nodes});const at=(t,y)=>[e.a[0]+(e.b[0]-e.a[0])*t,y,e.a[1]+(e.b[1]-e.a[1])*t];for(let j=1;j<nodes.length;j++){const a=nodes[j-1],
b=nodes[j];if(b.t-a.t>1e-9)g.quad(...(e.sign>0?[at(a.t,H280.bottom),at(b.t,H280.bottom),at(b.t,b.y),at(a.t,a.y)]:[at(b.t,H280.bottom),at(a.t,H280.bottom),at(a.t,
a.y),at(b.t,b.y)]),[e.n[0],0,e.n[1]]);}}
add('water280-ground-section-'+pick,g,pick===35?'#959c8c':'#858c80',10,pick);}
if(w280BridgeActive){const [a,b]=w280Bridge.geometry.coordinates,dx=b[0]-a[0],dz=b[1]-a[1],len=Math.hypot(dx,dz),nx=-dz/len*w280Bridge.properties.width/2,nz=dx/
len*w280Bridge.properties.width/2;const ring=[[a[0]+nx,a[1]+nz],[b[0]+nx,b[1]+nz],[b[0]-nx,b[1]-nz],[a[0]-nx,a[1]-nz]];ring.push(ring[0]);const poly={type:
'Polygon',coordinates:[ring]},top=H280.deck,bottom=top-H280.slab;add('water280-flat-bridge-top',F.surface(poly,top),'#b7b9ad',10,298);add(
'water280-flat-bridge-sides',F.walls(poly,bottom,top),'#a2a79a',10,298);const under=F.surface(poly,bottom);for(let i=0;i<under.v.length;i+=24){const p=under.v.slice(
i,i+8),q=under.v.slice(i+16,i+24);for(let k=0;k<8;k++){under.v[i+k]=q[k];under.v[i+16+k]=p[k];}for(let j=0;j<24;j+=8)for(let k=3;k<6;k++)under.v[i+j+k]*=-1;}
add('water280-flat-bridge-under',under,'#959b8e',10,298);}
w280Active=false;w280BridgeActive=false;}};const w358Id='way/1009052020',w358Pick=358,w358Road='way/1101010416',w358F=Y.CAMPUS.features.find(f=>f.properties.id===
w358Id&&f.properties.pickId===w358Pick);const w358Ring=w358F.geometry.coordinates[0],w358Sign=Math.sign(F.area(w358Ring)),H358={water:-.45,bottom:-.95,slab:.24},
w358Terrain=createTerrainProfile(w358Ring);let w358Active=false,w358Deck=null,w358Last=[];const w358Desc={id:w358Id,ring:w358Ring,clip:createClip(w358Ring),
observe:w358Terrain.observe,begin(){w358Terrain.begin();w358Active=false;w358Deck=null;w358Last=[];}};Y.Water358={id:w358Id,pickId:w358Pick,feature:w358F,ring:
w358Ring,H:H358,descriptor:w358Desc,get profile(){return w358Last;},render(f,add){if(f.properties.id!==w358Id||f.properties.pickId!==w358Pick)return false;
w358Active=true;add('water-'+w358Pick,F.surface(f.geometry,H358.water),'#689a91',4,w358Pick);add('water358-bed',F.surface(f.geometry,H358.bottom),'#757b67',10,
w358Pick);return true;},renderRoad(f,add,merged){if(f.properties.id!==w358Road||f.properties.pickId!==477)return false;const points=f.geometry.coordinates,idx=
points.findIndex((a,i)=>a[0]===67.554&&a[1]===-369.356&&points[i+1]?.[0]===67.315&&points[i+1]?.[1]===-356.476);if(idx<0)throw Error(
'Water358 crossing source segment changed; recheck mapped overlap');const raw=Y.StudentCenterSouth46.clipGroundRibbon(Y.Landscape42.warp(G.ribbon(points,f.properties.width,
.12,false))),start=idx*48;w358Deck=new G.Geometry();w358Deck.v.push(...raw.v.slice(start,start+48));const rest=new G.Geometry();rest.v.push(...raw.v.slice(0,
start),...raw.v.slice(start+48));merged('roads',rest,'#9a9f96',15);w358Terrain.observe(w358Deck);add('water358-crossing-top',w358Deck,'#9a9f96',15,477);return true;
},finish(add){if(!w358Active)return;w358Last=[];const walls=new G.Geometry();for(let i=1;i<w358Ring.length;i++){const a=w358Ring[i-1],b=w358Ring[i],dx=b[0]-a[0],
dz=b[1]-a[1],len=Math.hypot(dx,dz),n=[-dz/len*w358Sign,0,dx/len*w358Sign],nodes=w358Terrain.segments(a,b);w358Last.push({edge:i-1,nodes});const at=(p,y)=>[a[0]+
dx*p.t,y,a[1]+dz*p.t];for(let j=1;j<nodes.length;j++){const p=nodes[j-1],q=nodes[j];if(q.t-p.t<=1e-9)continue;const ps=[at(p,H358.bottom),at(q,H358.bottom),at(q,
q.y),at(p,p.y)];walls.quad(...(w358Sign>0?ps:ps.slice().reverse()),n);}}
add('water358-ground-section',walls,'#858c80',10,w358Pick);if(w358Deck){const lower=new G.Geometry();for(let i=0;i<w358Deck.v.length;i+=24)for(const off of [0,
16,8]){const v=w358Deck.v.slice(i+off,i+off+8);v[1]-=H358.slab;for(let j=3;j<6;j++)v[j]*=-1;lower.v.push(...v);}
const sides=new G.Geometry(),top=[0,8,16,40].map(i=>w358Deck.v.slice(i,i+3));for(let i=0;i<4;i++){const a=top[i],b=top[(i+1)%4],ua=[a[0],a[1]-H358.slab,a[2]],ub=
[b[0],b[1]-H358.slab,b[2]];sides.quad(a,ua,ub,b);}
add('water358-crossing-under',lower,'#959b90',15,477);add('water358-crossing-sides',sides,'#9a9f96',15,477);}
w358Active=false;w358Deck=null;}};})();})(YY);
