/* Consolidated runtime-only (offline/bake) east campus builders and polish hooks (M2c2). */
(function (Y){'use strict';const M=Y.M,G=Y.Geo,K=Y.M2c2RuntimeKit;function appendTreeRow(rows,spatial,geometry,x,y,z,scale,id,nonUniform){const row=new Float32Array(
rows.subarray(0,28));const yaw=M.rng(Y.Trees46.seedOf(id))()*Math.PI*2;row.set(M.transform([x,y,z],scale,yaw));row[21]=id;if(nonUniform)row[19]=7;return K.appendRow(
rows,spatial,geometry,row);}
// 1. WeixiuResidenceFloors
{const source='https://dorm.pku.edu.cn/docs/20230630172600054900.pdf';const bars=new Map([[863,'way/876533982'],[864,'way/876533983']]);for(const f of Y.CAMPUS.features){
const p=f.properties;if(bars.get(p.pickId)!==p.id)continue;p.floors=5;p.mainBarFloors={label:'主楼长条五层，房源表另列一单元六层。',source};}
function draw(b,f,add){const engine=b.e,original=engine.add,piers=new Set();engine.add=function (key,g,m,colour,params,uv){if(key==='box'&&colour==='#e4e3d8'&&
params[1]===f.properties.pickId&&m[5]===f.properties.height){const signature=m.join(',');if(piers.has(signature))return;piers.add(signature);}
return original.call(this,key,g,m,colour,params,uv);};try{return Y.Architecture30.footprint(b,f,add);}finally{engine.add=original;}}
const architecture=Y.Architecture30,previous=architecture.render;architecture.render=function (b,f,add){return bars.get(f.properties.pickId)===f.properties.id?
draw(b,f,add):previous.call(this,b,f,add);};Y.WeixiuResidenceFloors={bars,draw};}
// 2. ZhaiCourtyardTrees
{const profiles=[{id:850218,type:'cypress',variant:2,radius:.2633188877511313},{id:850219,type:'pine',variant:3,radius:.48957276970281655}];const byId=new Map(
profiles.map(p=>[p.id,p])),parts=new Map();for(const part of ['wood','shade','light']){parts.set('tree46-spreading-4-'+part,null);for(const p of profiles)parts.set(
'tree46-'+p.type+'-'+p.variant+'-'+part,p);}
let roots=new Map();function configure(trees){roots=new Map(trees.filter(t=>byId.has(t.id)).map(t=>[t.id,t]));}
function describe(tree){const p=byId.get(tree.id);if(!p)return tree;return {...tree,type:p.type,crownRadius:tree.height*p.radius,basis:
'校方记载四斋间有松柏，备斋门前亦有落叶古槐。冬季影像中均斋与备斋间的两处常绿冠群沿用原有树位与高度，单株树种为形态拟合。'};}
function fit(key,rows,spatial,geometry){if(!parts.has(key)||!roots.size)return null;const profile=parts.get(key);if(!profile){const rm=[];for(let i=0;i<rows.length;
i+=28)if(roots.has(rows[i+21]))rm.push(i/28);return K.filterRows(rows,spatial,rm);}
const tree=roots.get(profile.id);if(!tree||!rows.length)return null;for(let i=0;i<rows.length;i+=28)if(rows[i+21]===tree.id)return null;const [x,z]=tree.point,h=
tree.height;return appendTreeRow(rows,spatial,geometry,x,Y.Landscape42.elevation(x,z),z,[h,h,h],tree.id,false);}
Y.ZhaiCourtyardTrees={configure,fit,describe};}
// 3. YingjiePlazaTrees
{const id=839273,x=307.5,z=342.5,height=8,radius=6,prefix='tree46-broad-5-',parts=new Set(['wood','shade','light'].map(p=>prefix+p));const vertical=height/
1.0421567,radial=radius/.4828318;function records(){return [{id,point:[x,z],height,type:'broad',crownRadius:radius,trunkRadius:.027*radial,zone:
'yingjie-south-court',zoneLabel:'英杰交流中心南广场西南树池',species:null,rootUncertaintyM:2,basis:'两期航片均见独立阔叶树冠。2019 年冠高图在树池内达到 8 米，冠幅约 12 米；根位按树冠与树池拟合，单株树种未调查。'}];}
function fit(key,rows,spatial,geometry){if(!parts.has(key)||!rows.length)return null;for(let i=21;i<rows.length;i+=28)if(rows[i]===id)return null;return appendTreeRow(
rows,spatial,geometry,x,Y.Landscape42.elevation(x,z),z,[radial,vertical,radial],id,!key.endsWith('-wood'));}
Y.YingjiePlazaTrees={records,fit};}
// 4. QiudebaLawnTree
{const id=839283,x=424.6,z=422,height=6,radius=2.8,prefix='tree46-broad-3-',parts=new Set(['wood','shade','light'].map(p=>prefix+p));const vertical=height/
1.04251777,radial=radius/.48418317;const rotation=()=>M.rng(Y.Trees46.seedOf(id))()*Math.PI*2;function records(){return [{id,point:[x,z],height,type:'broad',
crownRadius:radius,trunkRadius:.027*radial,zone:'qiu-visitor-lawn',zoneLabel:'邱德拔北广场西侧草坪',species:null,rootUncertaintyM:2,basis:
'2013 年两处街景可见采光棚南侧草坪上的低分枝阔叶树，根位在视线交会点以西约 1.3 米，树根落在保留步道旁的草面。树高约 6 米，冠幅约 5.6 米。2019 年冠高图与 2023 年航片支持此处的冠群，树种未定。'}];}
function fit(key,rows,spatial,geometry){if(!parts.has(key)||!rows.length)return null;for(let i=21;i<rows.length;i+=28)if(rows[i]===id)return null;return appendTreeRow(
rows,spatial,geometry,x,Y.Landscape42.elevation(x,z),z,[radial,vertical,radial],id,key!==prefix+'wood');}
function emit(engine){const g=new G.Geometry();for(const [dx,y,dz]of [[.03011945,.53,.19056238],[-.15155151,.577,-.12885262]]){const tx=dx*radial,tz=dz*radial,
top=y*vertical;const sections=[[tx*.045,.12,tz*.045,.065],[tx*.20,.81,tz*.20,.062],[tx*.59,top*.60,tz*.59,.052],[tx,top,tz,.030]];const rings=sections.map(([cx,
cy,cz,r])=>Array.from({length:8},(_,i)=>{const a=i*Math.PI/4;return [cx+r*Math.cos(a),cy,cz+r*Math.sin(a)];}));for(let i=1;i<rings.length;i++)for(let j=0;j<8;j++){
const k=(j+1)%8;g.quad(rings[i-1][k],rings[i-1][j],rings[i][j],rings[i][k]);}}
engine.add('qiu-visitor-lawn-low-forks',g,M.transform([x,Y.Landscape42.elevation(x,z),z],[1,1,1],rotation()),'#766f60',[6,id,0,0]);}
Y.QiudebaLawnTree={records,fit,emit};}
// 5. ScienceTwoLawnTrees
{const profiles=[{id:839260,type:'cypress',variant:4,point:[431.85,293.9],height:7.25,radial:6.55,unitRadius:.26397189104340735,zone:'way/240832260'},{id:839264,
type:'cypress',variant:2,point:[433.05,287.1],height:7.45,radial:6.95,unitRadius:.2633188877511313,zone:'way/240832260'},{id:839262,type:'pine',variant:0,point:
[422.3,328],height:15.5,radial:9.7,unitRadius:.4648240705902864,zone:'way/988601884'}];const buckets=new Map();for(const t of profiles)for(const p of ['wood',
'shade','light'])buckets.set('tree46-'+t.type+'-'+t.variant+'-'+p,t);function records(){return profiles.map(t=>({id:t.id,point:t.point.slice(),height:t.height,
type:t.type,crownRadius:t.radial*t.unitRadius,trunkRadius:t.radial*(t.type==='cypress'?.68:1)*.027,zone:t.zone,species:null,rootUncertaintyM:2,zoneLabel:t.type===
'pine'?'理科二号楼 · 停车区南侧草地':'理科二号楼 · 东侧草坪',basis:'2013 年多机位地面影像和 2017、2025、2026 年航片可辨此处树冠。根位、树高与冠幅依影像拟合；单株树种未经调查。'}));}
function fit(key,rows,spatial,geometry){const t=buckets.get(key);if(!t||!rows.length||t.type==='cypress'&&!key.endsWith('-wood'))return null;for(let i=21;i<rows.length;
i+=28)if(rows[i]===t.id)return null;const [x,z]=t.point,b=t.type==='cypress'?.68:1,l=t.type==='cypress'?.84:1;return appendTreeRow(rows,spatial,geometry,x,Y.Landscape42.elevation(
x,z)+.035,z,[t.radial*b,t.height*l,t.radial*b],t.id,t.radial!==t.height&&!key.endsWith('-wood'));}
const envelope=[[0,.54],[.045,.69],[.12,.88],[.26,1],[.40,.96],[.54,.82],[.69,.63],[.83,.39],[.93,.19],[1,0]];function spread(y,a){const i=envelope.findIndex(p=>
p[0]>=y),p=envelope[Math.max(0,i-1)],q=envelope[i];const r=p===q?p[1]:p[1]+(q[1]-p[1])*(y-p[0])/(q[0]-p[0]);return r*(1+.055*Math.sin(5*a-2*y)+.037*Math.cos(9*a+
6*y)+.034*Math.sin(3*a+24*y));}
const pos=(a,y,r)=>[Math.cos(a)*r+.075*y*y,y,Math.sin(a)*r-.05*y*y];function crownGeometry(level){const inner=new G.Geometry(),outer=new G.Geometry(),rings=[26,
19,13][level],sides=[44,32,24][level];function corePoint(k,j){const y=.024+.94*k/rings,a=2*Math.PI*j/sides;return {v:pos(a,y,spread(y,a)*(.69+.047*Math.sin(11*a+
22*y)+.04*Math.cos(17*a-28*y))),n:M.norm([Math.cos(a),.22+.16*Math.sin(y*13+a*3),Math.sin(a)])};}
for(let k=0;k<rings;k++)for(let j=0;j<sides;j++){const a=corePoint(k,j),b=corePoint(k+1,j),c=corePoint(k+1,j+1),d=corePoint(k,j+1);inner.tri(a.v,b.v,c.v,
undefined,[a.n,b.n,c.n]);inner.tri(a.v,c.v,d.v,undefined,[a.n,c.n,d.n]);}
const R=M.rng(260913),count=1850,ratio=[1,.58,.30][level];for(let i=0;i<count;i++){const y=.025+.947*R(),a=i*2.399963+.21*(R()-.5),cs=Math.cos(a),sn=Math.sin(a);
const reach=.86+R()*.17,twist=(R()-.5)*1.2,shine=.9+R()*.2,len=(.038+R()*.045)*(1-.39*y),wid=(.052+R()*.065)*(1-.58*y);if(i*37%count>=ratio*count)continue;const scale=
1/Math.sqrt(ratio),r=spread(y,a),flute=.55*Math.sin(21*a+13*y)+.45*Math.cos(13*a-18*y);const reachAt=reach+.067*flute,base=pos(a,y,r*reachAt),h=Math.min(.993-y,
len*scale);for(const side of [-1,1]){const off=side*.038*r,tilt=twist+side*.45,ww=wid*scale,end=pos(a,Math.min(.997,y+h),spread(Math.min(.997,y+h),a)*(reachAt+
.025));const root=[base[0]-sn*off,base[1],base[2]+cs*off],tip=[end[0]-sn*(off+tilt*ww*.7),end[1],end[2]+cs*(off+tilt*ww*.7)];const wx=-sn*ww,wz=cs*ww,left=[root[
0]-wx,root[1]-.01,root[2]-wz],right=[root[0]+wx,root[1]-.01,root[2]+wz];const topR=[tip[0]+.52*wx,tip[1],tip[2]+.52*wz],topL=[tip[0]-.52*wx,tip[1],tip[2]-.52*wz];
const curl=.43*side+.56*flute+.24*twist,n=M.norm([cs-sn*curl,.26+.53*shine*flute,sn+cs*curl]);outer.tri(left,topL,topR,[[0,0],[0,1],[1,1]],[n,n,n]);outer.tri(
left,topR,right,[[0,0],[1,1],[1,0]],[n,n,n]);}}
return {inner,outer};}
function emit(engine){const g=crownGeometry(0),lods=[crownGeometry(1),crownGeometry(2)];for(const part of ['inner','outer']){g[part].qualityRole='tree';g[part].qualityLods=
lods.map(l=>l[part]);}
for(const t of profiles.filter(t=>t.type==='cypress')){const [x,z]=t.point,r=t.radial*t.unitRadius,yaw=M.rng(Y.Trees46.seedOf(t.id))()*Math.PI*2;const m=M.transform(
[x,Y.Landscape42.elevation(x,z)+.035,z],[r,t.height,r],yaw);engine.add('science2-lawn-evergreen-inner',g.inner,m,'#485a40',[33,t.id,1,0]);engine.add(
'science2-lawn-evergreen-outer',g.outer,m,'#657b53',[46,t.id,1,0],[10,0,1,1]);}}
Y.ScienceTwoLawnTrees={records,fit,emit};}
// 6. WestPathBroadleaf
{const owner=850242,template=800434,original='tree46-spreading-4-',fitted='tree46-spreading-6-';const parts=[['wood','#766f60',6,0],['shade','#587748',45,1],[
'light','#63814a',45,1]];const yaw=()=>M.rng(Y.Trees46.seedOf(template))()*Math.PI*2;function fit(key,rows,spatial){if(!parts.some(([p])=>key===original+p))return null;
let at=-1;for(let i=0;i<rows.length;i+=28)if(rows[i+21]===owner){if(at!==-1)throw Error('Duplicate western footpath tree');at=i;}
if(at<0)return null;return K.filterRows(rows,spatial,[at/28]);}
const smooth=v=>{const t=M.clamp(v,0,1);return t*t*(3-2*t);};const localAxis=(x,z,a)=>{const c=Math.cos(a),s=Math.sin(a);return [c*x-s*z,s*x+c*z];};function shape(
pt,near,right){const [x,y,z]=pt;if(y<=.065)return pt;const lower=.14*smooth((y-.065)/.365)*(1-smooth((y-.43)/.49));const reach=.088*smooth(((x*near[0]+z*near[1])-
.035)/.28)*smooth((y-.31)/.26);const leader=.052*smooth((y-.43)/.32)*(1-smooth((y-.88)/.14))*(1-smooth(Math.hypot(x,z)/.27));return [x+near[0]*reach+right[0]*
leader,y-lower,z+near[1]*reach+right[1]*leader];}
function warp(geometry,near,right){const v=geometry.v,step=.00005;for(let i=0;i<v.length;i+=8){const p=v.slice(i,i+3);if(p[1]<=.065)continue;const pos=shape(p,
near,right),n=v.slice(i+3,i+6);const basis=[0,1,2].map(ax=>{const hi=p.slice(),lo=p.slice();hi[ax]+=step;lo[ax]-=step;return M.mul(M.sub(shape(hi,near,right),
shape(lo,near,right)),.5/step);});const normal=M.norm(M.add(M.add(M.mul(M.cross(basis[1],basis[2]),n[0]),M.mul(M.cross(basis[2],basis[0]),n[1])),M.mul(M.cross(
basis[0],basis[1]),n[2])));for(let k=0;k<3;k++){v[i+k]=pos[k];v[i+k+3]=normal[k];}}}
const lowerJoints=[[0,.134,0],[.018,.165,.002],[.049,.192,.010],[.073,.216,.015],[.083,.242,.014],[.104,.265,.008],[.096,.222,.028],[.133,.237,.032],[.061,.235,
.020],[.057,.252,.038]];const twigTips=[5,7,9],lowerPoint=(i,right,near)=>{const [r,h,a]=lowerJoints[i];return [right[0]*r+near[0]*a,h,right[1]*r+near[1]*a];};
function sideBranch(g,lod,right,near){const sides=[8,6,4][lod];function tube(ids,radii){const centres=ids.map(i=>lowerPoint(i,right,near));const rings=centres.map(
(p,i)=>{const tangent=M.norm(M.sub(centres[Math.min(i+1,centres.length-1)],centres[Math.max(0,i-1)]));const s=M.norm(M.cross(tangent,[0,1,0])),u=M.cross(tangent,
s);return Array.from({length:sides},(_,j)=>{const a=j*2*Math.PI/sides,n=M.add(M.mul(s,Math.cos(a)),M.mul(u,Math.sin(a)));return {p:M.add(p,M.mul(n,radii[i])),n};
});});for(let i=1;i<rings.length;i++)for(let j=0;j<sides;j++){const n=(j+1)%sides,a=rings[i-1][j],b=rings[i-1][n],c=rings[i][n],d=rings[i][j];g.tri(a.p,b.p,c.p,
undefined,[a.n,b.n,c.n]);g.tri(a.p,c.p,d.p,undefined,[a.n,c.n,d.n]);}
const t=rings[rings.length-1];for(let j=1;j<sides-1;j++)g.tri(t[0].p,t[j].p,t[j+1].p);}
tube([0,1,2,3,4,5],[.0125,.011,.009,.0065,.0035,.00085]);tube([3,6,7],[.0047,.0028,.00065]);tube([3,8,9],[.0041,.0022,.00065]);}
function lowerSprays(g,part,lod,right,near){const v=g.v,donors=[];for(let i=0;i<v.length;i+=48){const center=[0,1,2].map(k=>(v[i+k]+v[i+16+k])*.5);if(center[1]<
.52||center[1]>.84)continue;donors.push({i,center,score:Math.abs(center[0]*right[0]+center[2]*right[1]-.19)+Math.abs(center[1]-.65)*.55});}
donors.sort((a,b)=>a.score-b.score);const count=(part==='light'?[15,9,6]:[9,6,3])[lod],random=M.rng(part==='light'?19614:16687);for(let j=0;j<count;j++){const {
i,center}=donors[j],tip=lowerPoint(twigTips[j%3],right,near);const side=(random()-.5)*.049,depth=(random()-.5)*.039,up=(random()-.44)*.045;const to=[tip[0]+side*
right[0]+depth*near[0],tip[1]+up,tip[2]+side*right[1]+depth*near[1]];for(let vert=i;vert<i+48;vert+=8)for(let k=0;k<3;k++)v[vert+k]=to[k]+(v[vert+k]-center[k])*
.65;}}
function geometry(){const a=yaw(),near=localAxis(-.80,.60,a),right=localAxis(Math.cos(61*Math.PI/180),Math.sin(61*Math.PI/180),a);const bundle=Y.Trees46.geometry(
'spreading',4);for(const [part]of parts){const high=bundle[part];[high,...high.qualityLods].forEach((g,lod)=>{warp(g,near,right);if(part==='wood')sideBranch(g,
lod,right,near);else lowerSprays(g,part,lod,right,near);});}
return bundle;}
function emit(engine,trees){const tree=trees.find(t=>t.id===owner);if(!tree)return;const [x,z]=tree.point,h=tree.height,base=trees.find(t=>t.id===template).height;
const matrix=M.transform([x,Y.Landscape42.elevation(x,z),z],[base,base,base],yaw());for(let i=0;i<12;i++)matrix[i]*=h/base;const bundle=geometry();for(const [
part,colour,material,wind]of parts)engine.add(fitted+part,bundle[part],matrix,colour,[material,owner,wind,0]);}
Y.WestPathBroadleaf={fit,emit};}
// 7. XueyiEastFlowers
{const centre=[-143.7,642.2],owner=179,base=.02,tau=Math.PI*2,golden=Math.PI*(3-Math.sqrt(5));function grassMesh(random){const g=new G.Geometry();for(let i=0;i<
49;i++){const a=i*golden+.37*random(),dx=Math.cos(a),dz=Math.sin(a),h=.27+.25*random(),spread=.14+.21*random(),w=.0022+.0038*random();const start=.035+.105*
random(),curl=.055*random(),droop=.11+.20*random();const point=(t,side)=>{const r=start+spread*(.12*t+.88*t*t),twist=curl*t+w*(1-t*t)*side;return [dx*r-dz*twist,
h*(1.8*t-.8*t*t)-droop*t**4,dz*r+dx*twist];};for(let j=0;j<3;j++){const t=j/3,k=(j+1)/3,left=point(t,-1),right=point(t,1),uv=[[t,-4],[t,-4],[k,-4]];g.tri(left,
right,point(k,1),uv);if(j<2)g.tri(left,point(k,1),point(k,-1),[[t,-4],[k,-4],[k,-4]]);}}
return g;}
function stalk(){const g=new G.Geometry(),pt=(a,y,r)=>[r*Math.cos(a)+.016*y,y,r*Math.sin(a)];for(let i=0;i<6;i++){const a=tau*i/6,b=tau*(i+1)/6;g.quad(pt(a,0,
.008),pt(a,.71,.005),pt(b,.71,.005),pt(b,0,.008));}
return g;}
function bloom(){const g=new G.Geometry(),center=[.011,.72,0],radius=.084,seg=20,bands=12;const vertex=(i,j)=>{const a=i*tau/seg,h=(j/bands-.5)*Math.PI,n=[Math.cos(
a)*Math.cos(h),Math.sin(h),Math.sin(a)*Math.cos(h)];return {n,p:n.map((v,k)=>center[k]+radius*.975*v),uv:[i/seg,-8-j/bands]};};const face=(a,b,c)=>g.tri(a.p,b.p,
c.p,[a.uv,b.uv,c.uv],[a.n,b.n,c.n]);for(let i=0;i<seg;i++)for(let j=0;j<bands;j++){const a=vertex(i,j),b=vertex(i,j+1),c=vertex(i+1,j+1),d=vertex(i+1,j);if(j<
bands-1)face(a,b,c);if(j>0)face(a,c,d);}
for(let i=0;i<100;i++){const y=1-2*(i+.5)/100,ring=Math.sqrt(1-y*y),a=i*golden,normal=[ring*Math.cos(a),y,ring*Math.sin(a)],u=[-Math.sin(a),0,Math.cos(a)],v=M.cross(
normal,u);const petal=(r,ph,sp)=>normal.map((n,k)=>center[k]+r*n+sp*(Math.cos(ph)*u[k]+Math.sin(ph)*v[k])),mid=petal(radius*.974,0,0);for(let j=0;j<5;j++){const ang=
tau*j/5+a;g.tri(mid,petal(radius,ang-.38,.0048),petal(radius*1.009,ang,.008),[[0,-12],[.5,-12],[1,-12]]);}}
return g;}
function emit(engine){const random=M.rng(1790526),grass=grassMesh(random),stem=stalk(),head=bloom();for(let j=-9;j<=9;j++)for(let i=-4;i<=4;i++){const u=(i+(j%2)*
.25+(random()-.5)*.47)*.35,v=(j+(random()-.5)*.55)*.37;if((u/1.53)**2+(v/3.55)**2>1)continue;const x=centre[0]+u+.048*v,z=centre[1]+v,size=.80+random()*.36,yaw=
tau*random();engine.add('xueyi-east-flower-grass',grass,M.transform([x,base,z],[size,size,size],yaw),['#91a45d','#a0ae6a','#879e58'][Math.floor(random()*3)],[3,
owner,0,0]);if(random()>.27)continue;const h=.76+.40*random(),width=.8+.35*random(),m=M.transform([x+.06,base,z],[width,h,width],yaw);engine.add(
'xueyi-east-flower-stems',stem,m,'#648147',[3,owner,0,0]);engine.add('xueyi-east-flower-heads',head,m,['#806296','#79538e','#9073a3'][Math.floor(random()*3)],[3,
owner,0,0]);}}
Y.XueyiEastFlowers={emit};}
// 8. ScienceTwoUpperEaves
{const origin=[412.714,306.477],c=.998837535,s=.048203398;const plan=(u,v)=>[origin[0]-c*u+s*v,origin[1]+s*u+c*v];const southEnd=6.35,eastEnd=-7.55,southLip=
1.95,eastLip=-3.35;const runs=[[26,'south',plan(44.49,southLip),plan(southEnd,southLip),26.35,8.12,4.18,11],[26,'east',plan(eastLip,eastEnd),plan(eastLip,-53),
26.35,8.12,3.98,13]];const depth=label=>label==='south'?southLip-eastEnd:southEnd-eastLip;function build(parts,label,at,length,eave,rise,run,bays){const back=
depth(label),ridge=eave+rise,base=eave-.28,quad=(m,...q)=>parts[m].quad(...q.map(p=>at(...p)));function plank(m,l,r,b,t,near,far,u=m){quad(u,[l,b,far],[r,b,far],
[r,b,near],[l,b,near]);quad(m,[l,b,near],[r,b,near],[r,t,near],[l,t,near]);quad(m,[r,b,near],[r,b,far],[r,t,far],[r,t,near]);quad(m,[r,b,far],[l,b,far],[l,t,far],
[r,t,far]);quad(m,[l,b,far],[l,b,near],[l,t,near],[l,t,far]);}
if(!parts.lining)parts.lining=new G.Geometry();plank('soffit',0,length,base,eave,0,back,'lining');const step=length/bays,wall=label==='south'?southLip+.97:-
eastLip;for(let i=1;i<2*bays;i++){const x=i*step/2;plank('soffit',x-.095,x+.095,base-.31,base,.18,wall+.22);}
for(const [l,r]of [[0,.32],[length-.32,length]]){const profile=[[-.12,base-.07],[-.12,eave+1.08],[.20,eave+1.11],[.32,eave+.67],[run-.22,ridge+.48],[run,ridge+
.90],[run+.24,ridge+.90],[back,ridge+.15],[back,base-.07]];for(const [x,rev]of [[l,false],[r,true]])for(let j=2;j<profile.length-1;j++){const [a,ya]=profile[j-1],
[b,yb]=profile[j],q=[[x,base-.07,a],[x,ya,a],[x,yb,b],[x,base-.07,b]];quad('cheeks',...(rev?q.reverse():q));}
for(let j=1;j<profile.length;j++){const [a,ya]=profile[j-1],[b,yb]=profile[j];quad('cheeks',[l,ya,a],[r,ya,a],[r,yb,b],[l,yb,b]);}
quad('cheeks',[l,base-.07,back],[r,base-.07,back],[r,base-.07,-.12],[l,base-.07,-.12]);}
if(label==='south'){const lo=22.31;plank('cheeks',0,length,lo,base,wall,back);for(let i=0;i<bays;i++){const x=(i+.5)*step,l=x-step*.365,r=x+step*.365,v=wall-
.022;quad('glass',[l,lo+.40,v],[r,lo+.40,v],[r,base-.17,v],[l,base-.17,v]);quad('sashes',[l,base-.72,v-.015],[r,base-.72,v-.015],[r,base-.66,v-.015],[l,base-.66,
v-.015]);for(const t of [l,x,r])quad('sashes',[t-.027,lo+.39,v-.015],[t+.027,lo+.39,v-.015],[t+.027,base-.16,v-.015],[t-.027,base-.16,v-.015]);}}else {const l=
.8,r=step*5.2,v=run+1.10,far=back-.30,top=ridge+1.35;plank('cheeks',l,r,ridge,top,v,far);for(let i=0;i<5;i++){const x=l+(r-l)*i/5+.24,w=(r-l)/5-.48;quad('glass',
[x,ridge+.26,v-.018],[x+w,ridge+.26,v-.018],[x+w,top-.20,v-.018],[x,top-.20,v-.018]);}
const lip=.16;plank('soffit',l-lip,r+lip,top,top+.18,v-lip,far+lip);quad('soffit',[l-lip,top+.18,v-lip],[r+lip,top+.18,v-lip],[r+lip,top+.18,far+lip],[l-lip,top+
.18,far+lip]);}}
Y.ScienceTwoUpperEaves={runs,depth,build};}
// 9. ScienceTwoEastPassage
{const portal=[412.714,306.477],yaw=Math.atan2(.048203398,.998837535),c=Math.cos(yaw),s=Math.sin(yaw);const halfWidth=3.05,depth=17.57,floorY=.145,height=3.05,
head=floorY+height;const point=(u,v)=>[portal[0]-c*u+s*v,portal[1]+s*u+c*v];const local=(x,z)=>[-c*(x-portal[0])+s*(z-portal[1]),s*(x-portal[0])+c*(z-portal[1])];
const floorRing=[[-.50,-halfWidth],[depth,-halfWidth],[depth,-.40],[18.15,-.40],[18.15,halfWidth],[-.50,halfWidth]].map(([u,v])=>point(u,v));const shell=
'science2-continuous-step-body';const boxes=new Set(['v19-pale-tile-body','v19-ground-plinth','v19-facade-glass','v19-facade-frame','v19-window-sill',
'v19-ac-body','v19-ac-grille','v19-ac-slat','v19-tile-course','v19-tile-joint','v19-rainpipe','science2-side-mullion']);const handles=k=>k===shell||boxes.has(k),
lower=-.10;function cutShell(data,geometry){const out=[],src=geometry.v;const coords=p=>[...local(data[0]*p[0]+data[4]*p[1]+data[8]*p[2]+data[12],data[2]*p[0]+
data[6]*p[1]+data[10]*p[2]+data[14]),data[5]*p[1]+data[13]];const planes=[[1,-halfWidth-.02,1],[1,halfWidth+.02,-1],[2,head+.035,-1]];for(let i=0;i<src.length;i+=
24){const original=[0,8,16].map(k=>Array.from(src.slice(i+k,i+k+8)));if(planes.some(([k,n,sign])=>original.every(p=>(coords(p)[k]-n)*sign<=0))){out.push(...
original.flat());continue;}
let inside=original;for(const [ax,bound,sign]of planes){if(!inside.length)break;const next=[],keep=[];let a=inside.at(-1),da=(coords(a)[ax]-bound)*sign;for(
const b of inside){const db=(coords(b)[ax]-bound)*sign;if(da*db<0){const q=a.map((n,j)=>n+(b[j]-n)*da/(da-db));next.push(q);keep.push(q);}
if(db>=0)next.push(b);if(db<=0)keep.push(b);a=b;da=db;}
for(let k=2;k<keep.length;k++)out.push(...keep[0],...keep[k-1],...keep[k]);inside=next;}}
const mesh={...geometry,v:new Float32Array(out)};return {geometry:mesh,data,spatial:Y.Visibility.prepare(data,mesh),count:1};}
function carve(row,cut){const [u,v]=local(row[12],row[14]),us=[-c*row[0]+s*row[2],-c*row[8]+s*row[10]],vs=[s*row[0]+c*row[2],s*row[8]+c*row[10]];const iu=Math.abs(
us[0])>Math.abs(us[1])?0:1,iv=1-iu;return K.carveRow(row,[[iu*8,u,us[iu]],[iv*8,v,vs[iv]],[4,row[13],row[5]]],cut,[2,0,1]);}
const solidCut=[[-.35,depth],[-halfWidth-.02,halfWidth+.02],[lower,head+.035]];const detailCut=[[-.50,depth+.60],[-halfWidth-.02,halfWidth+.02],[lower,head+.08]];
const ventCut=[[-.5,.15],[halfWidth,9.65],[lower,3.35]];function fit(key,data,spatial,geometry){if(key===shell){if(data.length!==28||data[21]!==26)throw Error(
'Review Science Two stepped-wing registration');return cutShell(data,geometry);}
if(!boxes.has(key))return null;const solid=key==='v19-pale-tile-body'||key==='v19-ground-plinth',revised=new Map();for(let i=0;i<data.length;i+=28){if(data[i+21]!==
26)continue;const row=data.subarray(i,i+28);let parts=carve(row,solid?solidCut:detailCut);if(!solid){const rep=(parts||[row]).flatMap(r=>carve(r,ventCut)||[r]);
if(parts||rep.length!==1||rep[0]!==row)parts=rep;}
if(parts)revised.set(i,parts);}
return revised.size?K.spliceRows(data,spatial,geometry,revised,true):null;}
function emit(engine){const add=(n,g,col,mat)=>engine.add('science2-east-passage-'+n,g,M.identity(),col,[mat,26,0,.5]);const p=(u,v,h)=>{const [x,z]=point(u,v);
return [x,h,z];};const floor=new G.Geometry(),walls=new G.Geometry(),soffit=new G.Geometry(),piers=new G.Geometry();const deck=(m,a,b,l,r,h,up)=>{const q=[p(a,l,
h),p(b,l,h),p(b,r,h),p(a,r,h)];m.quad(...(up?q:q.reverse()));};const terrain=engine.terrain||Y.CampusTerrain;const ground=(u,v,off)=>{const q=point(u,v);return terrain?.ready?
terrain.height(...q)+off-terrain.objectHeight(26,...q):off;};const front=(u,v)=>p(u,v,ground(u,v,u<0?.12:.122)),back=(u,v)=>p(u,v,ground(u,v,.02)),shoulder=(u,v)=>
p(u,v,ground(u,v,.02)+.003);floor.quad(front(-.5,-halfWidth),front(0,-halfWidth),front(0,halfWidth),front(-.5,halfWidth));floor.quad(front(0,-halfWidth),back(
depth,-halfWidth),back(depth,-.40),front(0,-.40));floor.quad(front(0,-.40),back(depth,-.40),shoulder(depth,halfWidth),front(0,halfWidth));floor.quad(shoulder(
depth,halfWidth),back(depth,-.40),back(18.15,-.40),back(18.15,halfWidth));deck(soffit,-.08,depth+.08,-halfWidth-.18,halfWidth+.18,head,false);const end=(m,u,l,r,
lo,hi,east)=>{const q=[p(u,l,lo),p(u,r,lo),p(u,r,hi),p(u,l,hi)];m.quad(...(east?q.reverse():q));};for(const side of [-1,1]){const v=side*halfWidth,q=[p(-.08,v,
ground(-.08,v,.12)-.02),p(depth+.08,v,ground(depth+.08,v,.02)-.02),p(depth+.08,v,head),p(-.08,v,head)];walls.quad(...(side>0?q:q.reverse()));}
for(const [u,east]of [[-.08,true],[depth+.08,false]]){const jamb=east?.81:.24;end(piers,u,-halfWidth-jamb,halfWidth+jamb,head,head+.28,east);for(const side of [
-1,1]){const l=side<0?-halfWidth-jamb:halfWidth;end(piers,u,l,l+jamb,ground(u,l,east?.12:.02)-.02,head,east);}}
const north=-halfWidth-.81;deck(piers,-.08,1.79,north,-.97,head+.28,true);piers.quad(p(-.08,north,head+.28),p(1.79,north,head+.28),p(1.79,north,ground(1.79,
north,.12)-.03),p(-.08,north,ground(-.08,north,.12)-.03));add('floor',floor,'#9e9b90',10);add('walls',walls,'#aca99b',24);add('soffit',soffit,'#c3c0b3',24);add(
'piers',piers,'#e5e5dc',24);const vents=new G.Geometry(),plaques=new G.Geometry();for(const [v,w,mid,h]of [[-3.44,.51,2.27,.66],[-3.44,.51,1.46,.35],[3.42,.55,
2.96,.32],[3.42,.55,2.25,.61]])end(plaques,-.092,v-w/2,v+w/2,mid-h/2,mid+h/2,true);for(const v of [4.64,6.15])end(vents,-.05,v-.48,v+.48,1.61,2.22,true);add(
'plaques',plaques,'#8d7551',29);add('vents',vents,'#55534a',29);}
Y.ScienceTwoEastPassage={portal,point,local,floorRing,halfWidth,depth,height,floorY,handles,fit,emit};}
// 10. ScienceTwoEastFacade
{const P=Y.ScienceTwoEastPassage,owner=26,c=.998837535,s=.048203398,front=-.26,northReturn=-44.6;const stem='science2-east-elevation-',originalEnds=[9.57,7.45,
5.33,3.21,1.09],ends=[9.55,5.10,1.60,-1.90,-5.40];const oldTops=[4.55,7.95,11.35,14.75,18.15],tops=[8.35,11.95,15.55,19.15,22.75],gallerySouth=-8.9,galleryNorth=
-53.0,ceiling=26.07;const signs=[{v:-4.84,y:18.25,width:2.11},{v:-1.33,y:14.64,width:2.14},{v:2.19,y:11.02,width:2.17}];const shell=
'science2-continuous-step-body',deck='science2-east-deck';const boxes=new Set(['v19-pale-tile-body','v19-ground-plinth','v19-facade-glass','v19-facade-frame',
'v19-window-sill','science2-side-mullion','v19-ac-body','v19-ac-grille','v19-ac-slat','v19-tile-joint','v19-tile-course','v19-rainpipe',deck]);const fenestration=
new Set(['v19-facade-glass','v19-facade-frame','v19-window-sill','science2-side-mullion']);const handles=key=>boxes.has(key)||key===shell||key==='cyl8_1'||key.startsWith(
'science2-step-');const p=(u,v,y)=>{const [x,z]=P.point(u,v);return [x,y,z];};const shift=(row,dv,dy)=>{const r=new Float32Array(row);r[12]+=s*dv;r[13]+=dy;r[14]+=
c*dv;return r;};function terraceV(v){let i=0;while(i<3&&v<originalEnds[i+1])i++;return ends[i]+(v-originalEnds[i])*(ends[i+1]-ends[i])/(originalEnds[i+1]-
originalEnds[i]);}
const terraceY=y=>y<=4.10?y:y<4.55?4.10+(y-4.10)*(tops[0]-4.10)/.45:tops[0]+(y-4.55)*3.60/3.40;function steppedShell(rows,g){const m=rows,mesh=new G.Geometry();
for(let j=0;j<g.v.length;j+=24){const tri=[0,8,16].map(k=>{const q=Array.from(g.v.slice(j+k,j+k+8)),w=M.apply(m,[...q.slice(0,3),1]),[u,v]=P.local(w[0],w[2]);
return [u,v,w[1],q[6],q[7]];});const east=tri.every(q=>q[0]<.05)&&Math.max(...tri.map(q=>q[1]))-Math.min(...tri.map(q=>q[1]))>.001;const piece=low=>{let a=tri.at(
-1);const poly=[];for(const b of tri){const da=a[2]-4.10,db=b[2]-4.10;if(da*db<0)poly.push(a.map((n,i)=>n+(b[i]-n)*da/(da-db)));if(low?db<=0:db>=0)poly.push(b);
a=b;}
if(east&&!low)return;const xyz=poly.map(([u,v,y])=>p(u,low?v:terraceV(v),low?y:terraceY(y)));for(let i=2;i<xyz.length;i++){const a=xyz[0],b=xyz[i-1],d=xyz[i];if(
Math.hypot(...M.cross(M.sub(b,a),M.sub(d,a)))>1e-6)mesh.tri(a,b,d,[poly[0].slice(3),poly[i-1].slice(3),poly[i].slice(3)]);}};piece(true);piece(false);}
const data=new Float32Array(rows);data.set(M.identity(),0);return {geometry:mesh,data,spatial:Y.Visibility.prepare(data,mesh),count:1};}
function axes(row){const [u,v]=P.local(row[12],row[14]),du0=-c*row[0]+s*row[2],du8=-c*row[8]+s*row[10],a=Math.abs(du0)>Math.abs(du8)?0:8,b=8-a;return [[a,u,a===
0?du0:du8],[b,v,s*row[b]+c*row[b+2]],[4,row[13],row[5]]];}
const northSteps=[{u:-7.55,end:-5.05,top:9.12,south:northReturn},{u:-5.05,end:-2.15,top:12.72,south:northReturn},{u:-2.15,end:.78,top:16.32,south:-48.10},{u:.78,
end:1.38,top:19.92,south:-51.60}];const cuts=[...northSteps.map(t=>[[t.u-.02,t.end],[-61.45,northReturn],[t.top,30]]),[[-8.20,-7.54],[-61.45,northReturn],[9.12,
30]],[[-9,1.05],[northReturn,-4.65],[-1,30]],[[-9,1.05],[-48.10,northReturn],[15.55,30]],[[-9,1.05],[-51.60,-48.10],[19.15,30]],[[-9,1.05],[galleryNorth,-51.60],
[22.75,30]],[[-.01,6.30],[-1.90,-.60],[15.55,23]],[[-.01,6.30],[-5.40,-1.90],[19.15,23]]];function refitRow(key,row){if(row[21]!==owner)return;const [u,v]=P.local(
row[12],row[14]),y=row[13];if(key.startsWith('science2-step-')){const i=key==='science2-step-fascia'?oldTops.findIndex(h=>Math.abs(y-h)<.30):4-Number(key.match(
/^science2-step-(?:apron|cheek)-(\d)/)[1]);if(i<0)throw Error('Review Science Two terrace fascia registration');const r=shift(row,ends[i]-originalEnds[i],tops[i]-
oldTops[i]);if(key.startsWith('science2-step-apron-'))r.set(M.color('#956d60'),16);return [r];}
if(key==='cyl8_1'){if(v<-.30||v>9.70||u<-.25||u>17.9||Math.abs(row[5])<.12)return;const i=oldTops.findIndex((h,k)=>Math.abs(v-(originalEnds[k]+.07))<.07&&Math.abs(
y-(h+.165))<.06);if(i!==-1){const r=shift(row,ends[i]-originalEnds[i],tops[i]-oldTops[i]);r.set(M.color('#aa8577'),16);return [r];}
return;}
if(fenestration.has(key)){const eastward=Math.abs(-c*row[0]+s*row[2])<.002;if(eastward&&u<.02&&u>-.50&&v>-.85&&v<9.6)return [];if(eastward&&u>1.25&&u<1.78&&v>-
20.0&&v<-.80)return [];if(!eastward&&u>-.01&&u<17.60&&y>4.20){const i=originalEnds.findIndex((end,k)=>k>0&&Math.abs(v-end)<.55&&Math.abs(y-(oldTops[k]-1.54))<
1.40);if(i!==-1)return [shift(row,ends[i]-originalEnds[i],tops[i]-oldTops[i])];}
if(eastward&&u>17.50&&u<18.2&&v>-.85&&v<9.60&&y>4.22){const i=Math.min(3,Math.max(0,Math.round((y-5.57)/3.4))),moved=shift(row,0,tops[i]-oldTops[i]);const width=
Math.hypot(row[0],row[2]),v0=terraceV(v-width/2),v1=terraceV(v+width/2);moved[0]*=(v1-v0)/width;moved[2]*=(v1-v0)/width;return [shift(moved,(v0+v1)/2-v,0)];}}
const ax=axes(row);if(ax[0][1]-Math.abs(ax[0][2])/2>6.31||ax[1][1]+Math.abs(ax[1][2])/2<-61.45||ax[1][1]-Math.abs(ax[1][2])/2>-.60)return;let parts=[row],
changed=false;for(const cut of cuts)parts=parts.flatMap(r=>{const pieces=K.carveRow(r,axes(r),cut,[1,2,0]);if(!pieces)return [r];changed=true;return pieces;});
if(changed)return parts;}
function fit(key,rows,bounds,g){if(!handles(key))return null;if(key===shell){if(rows.length!==28||rows[21]!==owner)throw Error(
'Review Science Two stepped shell');return steppedShell(rows,g);}
const edits=new Map();for(let i=0;i<rows.length;i+=28){if(rows[i+21]!==owner)continue;const parts=refitRow(key,rows.subarray(i,i+28));if(parts)edits.set(i,parts);
}
return edits.size?K.spliceRows(rows,bounds,g,edits,true):null;}
function emit(engine){const parts=new Map(),colors={wall:['#e6e3d7',24],base:['#dedbcd',24],head:['#d8d4c8',24],reveal:['#a8a69c',24],alloy:['#878a81',29],
bronze:['#51483d',29],trim:['#444b49',29],gallery:['#4e5351',28],pane0:['#818e91',28],pane1:['#99a5a5',28],pane2:['#8d8376',28],tile:['#956d60',2],tileRib:[
'#ad897b',29],shop:['#78604d',5],fan:['#73766d',29],unit:['#c9c6b6',29],bracket:['#86867a',29]};const mesh=n=>{if(!parts.has(n))parts.set(n,new G.Geometry());
return parts.get(n);};const face=(n,south,north,lo,hi,u)=>{if(!(south-north<.001||hi-lo<.001))mesh(n).quad(p(u,south,lo),p(u,north,lo),p(u,north,hi),p(u,south,
hi));};function box(n,u0,u1,south,north,lo,hi){face(n,south,north,lo,hi,u0);const g=mesh(n);g.quad(p(u1,south,lo),p(u0,south,lo),p(u0,south,hi),p(u1,south,hi));
g.quad(p(u0,north,lo),p(u1,north,lo),p(u1,north,hi),p(u0,north,hi));g.quad(p(u0,south,hi),p(u0,north,hi),p(u1,north,hi),p(u1,south,hi));g.quad(p(u1,south,lo),p(
u1,north,lo),p(u0,north,lo),p(u0,south,lo));}
const firstWide=-1.92,pitch=3.47,ac=[[1,2,4,5,7,8,10,11],[1,3,4,6,7,9,11,12],[2,3,5,7,8,10,11,13],[1,4,5,7,9,10,12],[2,4,5,8,9,11,12],[0,2,4,7,10,11]];function condenser(
v,y){const u=front-.54,fan=mesh('fan'),z=v+.11,rad=.196,at=t=>p(u-.008,z+rad*Math.cos(t),y+rad*Math.sin(t));box('unit',u,front+.015,v+.42,v-.42,y-.27,y+.27);for(
let j=0;j<12;j++)fan.tri(p(u-.008,z,y),at((j+1)*Math.PI/6),at(j*Math.PI/6));for(const dy of [-.10,0,.10])face('unit',z+.17,z-.17,y+dy-.009,y+dy+.009,u-.016);for(
const a of [-.27,.27])box('bracket',u+.035,front,v+a+.026,v+a-.026,y-.325,y-.27);}
function opening(south,north,lo,hi,u,back,type,index,level){const lining=mesh(type==='shop'?'head':'reveal');lining.quad(p(u,south,lo),p(back,south,lo),p(back,
south,hi),p(u,south,hi));lining.quad(p(back,north,lo),p(u,north,lo),p(u,north,hi),p(back,north,hi));lining.quad(p(back,south,hi),p(back,north,hi),p(u,north,hi),
p(u,south,hi));lining.quad(p(u,south,lo),p(u,north,lo),p(back,north,lo),p(back,south,lo));const sill=type==='shop'?.10:.048,ww=south-north,mat=type==='shop'?
'bronze':'trim',frame=back-.033;const split=type==='gallery'?2:type==='wide'?3:type==='shop'?5:2,codes=[0,1,0,2,0,0,1,2,0,1,1,0,2];for(let i=0;i<split;i++){
const a=south-ww*i/split,b=south-ww*(i+1)/split;face(type==='shop'?'shop':type==='gallery'?'gallery':'pane'+codes[(index*3+level+i)%codes.length],a,b,lo,hi,back);
if(i>0)face(mat,a+.023,a-.023,lo,hi,frame);}
for(const v of [north+.026,south-.026])face(mat,v+.026,v-.026,lo,hi,frame);for(const y of [lo+sill/2,hi-sill/2])face(mat,south,north,y-sill/2,y+sill/2,frame);
const rail=type==='narrow'?lo+(hi-lo)*.34:hi-(type==='shop'?.57:.45);face(mat,south,north,rail-.028,rail+.028,frame-.004);if(type==='wide')face('alloy',south,
north,hi-.158,hi-.113,frame);}
function row({south,north,lo,hi,lowWin,highWin,windows,type,level}){const base=type==='shop',u=base?-.05:front,back=base?.23:type==='gallery'?.84:front+.22,wall=
base?'base':'wall';face(wall,south,north,lo,lowWin,u);face(wall,south,north,highWin,hi,u);let edge=south;for(const [j,[center,width]]of windows.entries()){const a=
center+width/2,b=center-width/2;if(a>south-.008||b<north+.008)continue;face(wall,edge,a,lowWin,highWin,u);edge=b;opening(a,b,lowWin,highWin,u,back,type,j,level);
if(type!=='gallery'&&ac[level]?.includes(j))condenser(center+(base?.37*width:width*.22),highWin+.42);}
face(wall,edge,north,lowWin,highWin,u);}
const bays=(start,n,width,step=pitch)=>Array.from({length:n},(_,i)=>[start-i*step,width]);row({south:-3.86,north:northReturn,lo:.02,hi:3.47,lowWin:.28,highWin:
3.16,windows:bays(-6.91,6,5.82,2*pitch),type:'shop',level:0});face('base',3.85,-3.86,3.45,3.47,-.05);const narrow=[];for(let v=4.58;v>northReturn;v-=2*pitch)narrow.push(
[v,1.53],[v-2.28,1.54]);row({south:ends[0],north:northReturn,lo:3.47,hi:tops[0],lowWin:4.84,highWin:6.86,windows:narrow,type:'narrow',level:1});const northEdges=
[northReturn,northReturn,-48.10,-51.60];for(let i=0;i<4;i++)row({south:ends[i+1],north:northEdges[i],lo:tops[i],hi:tops[i+1],lowWin:8.48+i*3.60,highWin:10.47+i*
3.60,windows:bays(firstWide-i*pitch,17,2.73),type:'wide',level:i+2});row({south:gallerySouth,north:galleryNorth,lo:tops[4],hi:ceiling,lowWin:23.23,highWin:25.83,
windows:bays(-10.46,13,2.76),type:'gallery',level:6});const gallery=mesh('wall'),rear=6.35;gallery.quad(p(rear,galleryNorth,tops[4]),p(rear,gallerySouth,tops[4]),
p(rear,gallerySouth,ceiling),p(rear,galleryNorth,ceiling));const endWall=(v,u0,u1,lo,hi,south)=>{const q=[p(u1,v,lo),p(u0,v,lo),p(u0,v,hi),p(u1,v,hi)];mesh(
'wall').quad(...(south?q:q.reverse()));};endWall(gallerySouth,front,rear,tops[4],ceiling,true);endWall(galleryNorth,front,rear,22.35,ceiling,false);gallery.quad(
p(7.85,galleryNorth,22.35),p(7.85,gallerySouth,22.35),p(7.85,gallerySouth,tops[4]),p(7.85,galleryNorth,tops[4]));gallery.quad(p(rear,gallerySouth,tops[4]),p(
rear,galleryNorth,tops[4]),p(7.85,galleryNorth,tops[4]),p(7.85,gallerySouth,tops[4]));for(let i=0;i<5;i++){const v=ends[i],top=tops[i],base=i?tops[i-1]:3.47;
endWall(v,front,.16,base,top,true);mesh('wall').quad(p(front,v,top),p(front,v-1.08,top),p(.22,v-1.08,top),p(.22,v,top));}
const southGlass=mesh('pane0'),southTrim=mesh('trim');for(let i=0;i<4;i++){const a=1.15+i*4.15,b=a+3.3,v=ends[0]+.04,patch=(g,x1,x2,lo,hi,off)=>g.quad(p(x2,v+
off,lo),p(x1,v+off,lo),p(x1,v+off,hi),p(x2,v+off,hi));patch(southGlass,a,b,4.94,7.12,.02);for(const x of [a,a+1.1,a+2.2,b])patch(southTrim,x-.035,x+.035,4.94,
7.12,.035);for(const y of [4.97,6.66,7.09])patch(southTrim,a,b,y-.035,y+.035,.035);}
const southReturn=(n,v,u0,u1,lo,hi)=>mesh(n).quad(p(u1,v,lo),p(u0,v,lo),p(u0,v,hi),p(u1,v,hi));for(const [i,{u,end,top,south}]of northSteps.entries()){const outer=
u-.09,back=Math.min(end,u+1.05),far=-60.62,lo=top+.10,hi=top+.79;mesh('tile').quad(p(outer,south,lo),p(outer,far,lo),p(back,far,hi),p(back,south,hi));face(
'head',south,far,lo-.22,lo,outer);for(let v=south-.15;v>far+.10;v-=.34)mesh('tileRib').quad(p(outer,v,lo+.01),p(outer,v-.033,lo+.01),p(back,v-.033,hi+.01),p(
back,v,hi+.01));southReturn(i===0?'base':'wall',south+.025,u,end,.02,top);const cheek=mesh('wall');for(const v of [south,far]){const e=[p(outer,v,lo-.22),p(
outer,v,lo+.23),p(back,v,hi+.27),p(back,v,top-.12)];cheek.quad(...(v===south?e.reverse():e));}
const x=u-.035;face('gallery',south-.28,far+.28,top-1.42,top-.20,x);for(let v=south-.36;v>far+.25;v-=1.42)face('alloy',v+.027,v-.027,top-1.42,top-.20,x-.015);}
southReturn('base',northReturn+.025,-2.15,1.04,.02,15.55);K.addParts(engine,stem,parts,colors,M.identity(),owner,[0,.5]);}
Y.ScienceTwoEastFacade={handles,fit,emit,signs,front,northReturn,galleryNorth,gallerySouth,ceiling};}
// 11. ScienceCourtRoofs
{const components=new Set(['v19-white-eave-fascia','v19-roof-soffit','v19-soffit-support','v19-slope-glass']);const combined15=new Set(['s15-west-cut-5896',
'v30-clipped-15-science1-#415f67|28|0','v30-clipped-15-science1-#b2c3bf|29|0']);const roof15=new Set(['v30-v19-slope-glass','v30-v19-soffit-support',
'v30-roof-cut-closure-15','v30-clipped-15-science1-#696168|2|0','v30-clipped-15-science1-#8b8287|29|0','v30-clipped-15-science1-#c2cbc3|24|0',
'v30-clipped-15-science1-#cbd0c7|24|0','v30-clipped-15-science1-#e8e9df|24|0']);const roofComponent=key=>components.has(key)||key.startsWith('v19-roof-shell-')||
key.startsWith('v19-roof-cheek-');const linkNW=[368.17,215.218],linkSW=[369.414,242.466],linkNE=[400.715,213.786],linkSE=[401.970,240.867];const linkDist=(x,z)=>
x-linkNW[0]-(z-linkNW[1])*(linkSW[0]-linkNW[0])/(linkSW[1]-linkNW[1]);const linkShape=key=>
/^v30-(?:flat-roof|walls|plinth)-25-science-link35-(?:north|crosslink)$/.test(key);const terraces=[{bounds:[225,294.8,243.0,326.8],top:13.55},{bounds:[289.6,
297.6,304,332.3],top:13.55}];const fixed15=key=>key==='v30-flat-roof-15-science1-links'||key.startsWith('s15-west-cut-')||key.startsWith(
'v30-clipped-15-science1-');function split(poly,dist){let a=poly.at(-1),da=dist(a);const inside=[],outside=[];for(const b of poly){const db=dist(b);if(da*db<0){
const q=a.map((n,i)=>n+(b[i]-n)*da/(da-db));inside.push(q);outside.push(q);}
if(db>=0)inside.push(b);if(db<=0)outside.push(b);a=b;da=db;}
return [inside,outside];}
function outsideTerrace(tri,{bounds:[l,n,r,s],top}){const planes=[p=>p[0]-l,p=>r-p[0],p=>p[2]-n,p=>s-p[2],p=>p[1]-top];if(planes.some(d=>tri.every(p=>d(p)<=0)))return [
tri];const keep=[];let rem=tri;for(const d of planes){if(!rem.length)break;const [inner,outer]=split(rem,d);rem=inner;for(let i=2;i<outer.length;i++)keep.push([
outer[0],outer[i-1],outer[i]]);}
return keep;}
const inBay=(x,z,b)=>x>=b[0]&&x<=b[2]&&z>=b[1]&&z<=b[3];function bayRows(row){let result=[row];for(const {bounds:b,top}of terraces){const next=[];for(const r of result){
const y=r[13],h=Math.abs(r[5]),bottom=y-h/2;if(y+h/2<=top){next.push(r);continue;}
if(bottom<top){if(!inBay(r[12],r[14],b)){next.push(r);continue;}const t=new Float32Array(r);t[5]=Math.sign(r[5])*(top-bottom);t[13]=(top+bottom)/2;next.push(t);
continue;}
const axis=Math.hypot(r[0],r[2])>=Math.hypot(r[8],r[10])?0:8,dx=r[axis],dz=r[axis+2];let lo=-.5,hi=.5;for(const [c,step,a,bound]of [[r[12],dx,b[0],b[2]],[r[14],
dz,b[1],b[3]]]){if(Math.abs(step)<1e-7){if(c<a||c>bound){lo=1;break;}continue;}
const t=(a-c)/step,u=(bound-c)/step;lo=Math.max(lo,Math.min(t,u));hi=Math.min(hi,Math.max(t,u));}
if(lo>=hi){next.push(r);continue;}
for(const [a,bb]of [[-.5,lo],[hi,.5]]){if(bb-a<.001)continue;const t=new Float32Array(r);for(let j=0;j<3;j++){t[12+j]+=r[axis+j]*(a+bb)/2;t[axis+j]*=bb-a;}next.push(
t);}}
result=next;}
return result;}
function terraceDecks(engine){const f=Y.CAMPUS.features.find(f=>f.properties.pickId===15),decks=new G.Geometry(),walls=new G.Geometry();for(const {bounds,top}of terraces){
const cut=Y.Architecture30.clipGeometry(f.geometry,bounds);decks.v.push(...Y.Footprints.surface(cut,top).v);for(const poly of Y.Footprints.polygons(cut))for(
const ring of poly)for(let i=1;i<ring.length;i++){const a=ring[i-1],b=ring[i];if(![0,1,2,3].some(k=>Math.abs(a[k%2]-bounds[k])<.001&&Math.abs(b[k%2]-bounds[k])<
.001))continue;const A=[a[0],top,a[1]],B=[b[0],top,b[1]],C=[b[0],22.31,b[1]],D=[a[0],22.31,a[1]];const dx=b[0]-a[0],dz=b[1]-a[1],len=Math.hypot(dx,dz);if(!len)continue;
if(inBay((a[0]+b[0])/2-dz/len*.02,(a[1]+b[1])/2+dx/len*.02,bounds))walls.quad(A,B,C,D);else walls.quad(B,A,D,C);}}
engine.add('science-court-15-lower-decks',decks,M.identity(),'#aaa295',[22,15,0,.45]);engine.add('science-court-15-setbacks',walls,M.identity(),'#cdcac1',[24,15,
0,.45]);}
const handles=key=>key.startsWith('v19-')||fixed15(key)||key.startsWith('v30-v19-')||roofComponent(key)||roof15.has(key)||combined15.has(key)||linkShape(key)||
key==='box'||key==='recessFrametrue'||key==='cyl8_1'||key==='v30-cyl8_1';function cutLink(tri){if(tri.every(p=>p[2]<197||linkDist(p[0],p[2])<=0))return [tri];
let a=tri.at(-1),da=linkDist(a[0],a[2]);const poly=[];for(const b of tri){const db=linkDist(b[0],b[2]);if((da<0)!==(db<0))poly.push(a.map((n,j)=>n+(b[j]-n)*da/(
da-db)));if(db<=0)poly.push(b);a=b;da=db;}
return poly.slice(2).map((v,i)=>[poly[0],poly[i+1],v]);}
const southTurn=.0482,cc=Math.cos(southTurn),ss=Math.sin(southTurn),courses=[[-12,-2.8,8.95],[-2.8,.15,13.15],[.15,3.30,17.45],[3.30,6.9,21.55]];function steppedEnds(
row){const dx=row[12]-358.5,dz=row[14]-285.8,u=cc*dx-ss*dz,v=ss*dx+cc*dz;const cols=[0,8].map(i=>({i,u:cc*row[i]-ss*row[i+2],v:ss*row[i]+cc*row[i+2]}));if(Math.abs(
cols[0].u)<Math.abs(cols[1].u))cols.reverse();const [au,av]=cols,halfU=Math.abs(au.u)/2,halfV=Math.abs(av.v)/2,halfY=Math.abs(row[5])/2,lowY=row[13]-halfY,highY=
row[13]+halfY;if(highY<=courses[0][2]||v+halfV<4.5||v-halfV>21.3||u+halfU<-12||u-halfU>6.9||!halfU||!halfV||!halfY)return null;const uc=[u-halfU,...[-12,-2.8,
.15,3.30,6.9].filter(x=>x>u-halfU&&x<u+halfU),u+halfU];const vc=[v-halfV,...[4.5,21.3].filter(z=>z>v-halfV&&z<v+halfV),v+halfV];const pieces=[];let changed=
false;for(let j=1;j<vc.length;j++)for(let i=1;i<uc.length;i++){const u0=uc[i-1],u1=uc[i],v0=vc[j-1],v1=vc[j],mx=(u0+u1)/2,mz=(v0+v1)/2;const tier=mz>4.5&&mz<
21.3&&courses.find(([a,b])=>mx>a&&mx<b),top=tier?Math.min(highY,tier[2]):highY;if(top<highY-.00001)changed=true;if(top<=lowY+.00001)continue;const r=new Float32Array(
row);for(let k=0;k<3;k++){r[12+k]+=row[au.i+k]*(mx-u)/au.u+row[av.i+k]*(mz-v)/av.v;r[au.i+k]*=(u1-u0)/(2*halfU);r[av.i+k]*=(v1-v0)/(2*halfV);}
r[13]=(top+lowY)/2;r[5]=Math.sign(row[5])*(top-lowY);pieces.push(r);}
return changed?pieces:null;}
function fit(key,data,spatial,geometry){const link=linkShape(key);if((fixed15(key)&&!roof15.has(key))||link){if(data.length!==28||data[21]!==(link?25:15))throw Error(
'Unexpected combined science facade');const keep=[],v=geometry.v;for(let i=0;i<v.length;i+=24){if(link){const tri=[0,8,16].map(k=>Array.from(v.subarray?v.subarray(
i+k,i+k+8):v.slice(i+k,i+k+8)));for(const t of cutLink(tri))for(const p of t)keep.push(...p);}else {if(combined15.has(key)&&Math.min(v[i+1],v[i+9],v[i+17])>=
22.75)continue;let tris=[[0,8,16].map(k=>Array.from(v.slice(i+k,i+k+8)))];for(const crop of terraces)tris=tris.flatMap(t=>outsideTerrace(t,crop));for(const t of tris)for(
const p of t)keep.push(...p);}}
if(!keep.length)return {geometry,data:new Float32Array(),spatial:new Float32Array(),count:0};if(keep.length===v.length&&keep.every((n,i)=>n===v[i]))return null;
const mesh={...geometry,v:Float32Array.from(keep)};return {geometry:mesh,data,spatial:Y.Visibility.prepare(data,mesh),count:1};}
const changes=new Map();for(let i=0;i<data.length;i+=28){const id=data[i+21],height=data[i+13];if(id!==15&&id!==25&&id!==26)continue;const old=id===15&&(roof15.has(
key)||key==='v30-cyl8_1'&&height>22.8)||(id===25||id===26)&&(roofComponent(key)||key==='cyl8_1'&&height>22.0);if(old){changes.set(i,[]);continue;}
const row=data.subarray(i,i+28);if((id===25||id===26)&&key.startsWith('v19-')){const st=steppedEnds(row);if(st){changes.set(i,st);continue;}}
if(id===15){const cr=bayRows(row);if(cr.length!==1||cr[0]!==row){changes.set(i,cr);continue;}}
if(id===25&&(key==='box'||key==='recessFrametrue')&&row[14]>197&&row[14]<252){const mid=linkDist(row[12],row[14]),axis=row[0]-row[2]*(linkSW[0]-linkNW[0])/(
linkSW[1]-linkNW[1]);if(mid-Math.abs(axis)/2>=-.0001){changes.set(i,[]);continue;}
if(key==='box'&&mid+Math.abs(axis)/2>0&&Math.abs(axis)>2){const r=new Float32Array(row),frac=Math.min(1,.5-mid/Math.abs(axis)),off=Math.sign(axis)*(frac-1)*.5;
for(let j=0;j<3;j++){r[12+j]+=r[j]*off;r[j]*=frac;}changes.set(i,[r]);continue;}}}
return changes.size?K.spliceRows(data,spatial,geometry,changes,true):null;}
function eastLink(engine){const walls=new G.Geometry(),roofs=new G.Geometry(),windows=new G.Geometry(),metal=new G.Geometry();const pos=(u,t,h,out=0)=>{const W=
M.lerp(linkNW,linkSW,t),E=M.lerp(linkNE,linkSE,t);return [W[0]+(E[0]-W[0])*u+out,h,W[1]+(E[1]-W[1])*u-.046*out];};const split=.28;for(const [a,b,h,levels,bays]of [
[0,split,7.85,2,2],[split,1,11.55,3,4]]){roofs.quad(pos(0,a,h),pos(0,b,h),pos(1,b,h),pos(1,a,h));walls.quad(pos(1,b,0),pos(1,a,0),pos(1,a,h),pos(1,b,h));for(let j=
0;j<levels;j++)for(let i=0;i<bays;i++){const l=a+(b-a)*(i+.085)/bays,r=a+(b-a)*(i+.915)/bays,lo=j*3.65+.85,hi=lo+2.20;const rect=(g,t0,t1,y0,y1,o)=>g.quad(pos(1,
t1,y0,o),pos(1,t0,y0,o),pos(1,t0,y1,o),pos(1,t1,y1,o));rect(windows,l,r,lo,hi,.025);for(let k=0;k<=4;k++){const t=l+(r-l)*k/4;rect(metal,t-.0011,t+.0011,lo-.04,
hi+.04,.050);}
for(const y of [lo,hi-.50,hi])rect(metal,l-.0011,r+.0011,y-.035,y+.035,.050);}}
walls.quad(pos(0,0,0),pos(0,0,7.85),pos(1,0,7.85),pos(1,0,0));walls.quad(pos(1,1,0),pos(1,1,11.55),pos(0,1,11.55),pos(0,1,0));walls.quad(pos(0,split,7.85),pos(1,
split,7.85),pos(1,split,11.55),pos(0,split,11.55));for(const [n,m,col,mat]of [['wall',walls,'#d5d2c5',24],['deck',roofs,'#a39c90',22],['window',windows,
'#57676a',28],['frame',metal,'#697674',29]])
engine.add('science-court-link-'+n,m,M.identity(),col,[mat,25,0,.65]);const slate=new G.Geometry(),skyGlass=new G.Geometry(),skyMullions=new G.Geometry();const hipWing=
(x0,z0,x1,z1,y0,y1,rx0,rz0,rx1,rz1)=>{const bl=[x0,y0,z1],br=[x1,y0,z1],tr=[x1,y0,z0],tl=[x0,y0,z0],rbl=[rx0,y1,rz1],rbr=[rx1,y1,rz1],rtr=[rx1,y1,rz0],rtl=[rx0,
y1,rz0];slate.quad(bl,br,rbr,rbl);slate.quad(br,tr,rtr,rbr);slate.quad(tr,tl,rtl,rtr);slate.quad(tl,bl,rbl,rtl);slate.quad(rbl,rbr,rtr,rtl);};slate.quad([339.6,
11.58,249.6],[357.6,11.58,249.6],[356.0,11.58,209.2],[339.6,11.58,209.2]);slate.quad([320.6,11.58,263.8],[348.5,11.58,263.6],[348.5,11.58,235.6],[320.6,11.58,
236.0]);slate.quad([356.2,11.58,242.2],[401.2,11.58,240.7],[400.5,11.58,221.6],[356.2,11.58,221.6]);{const t0=split+.02,t1=.98,tm=.63,y0=11.58,y1=13.45,p=(u,t,y)=>
pos(u,t,y);slate.quad(p(0,t0,y0),p(0,t1,y0),p(.12,tm-.04,y1),p(.12,tm+.04,y1));slate.quad(p(0,t1,y0),p(1,t1,y0),p(.92,tm+.04,y1),p(.12,tm+.04,y1));slate.quad(p(
1,t1,y0),p(1,t0,y0),p(.92,tm-.04,y1),p(.92,tm+.04,y1));slate.quad(p(1,t0,y0),p(0,t0,y0),p(.12,tm-.04,y1),p(.92,tm-.04,y1));skyGlass.quad(p(.14,tm+.04,y1+.06),p(
.90,tm+.04,y1+.06),p(.90,tm-.04,y1+.06),p(.14,tm-.04,y1+.06));for(let k=0;k<=6;k++){const u=.14+.76*k/6;skyMullions.quad(p(u-.006,tm+.045,y1+.08),p(u+.006,tm+
.045,y1+.08),p(u+.006,tm-.045,y1+.08),p(u-.006,tm-.045,y1+.08));}}
hipWing(339.8,209.6,355.8,249.2,11.58,13.85,342.4,213.8,353.2,245.0);hipWing(321.0,236.2,348.2,263.2,11.58,13.55,325.2,240.2,344.2,259.2);for(const [x0,z0,x1,z1,
yb,yt]of [[342.8,214.2,352.6,244.6,13.85,14.55],[325.6,240.8,343.6,258.4,13.55,14.25]]){const xm=(x0+x1)/2,zm=(z0+z1)/2;skyMullions.quad([x0,yb,z1],[x1,yb,z1],[
x1,yt-.18,z1],[x0,yt-.18,z1]);skyMullions.quad([x1,yb,z0],[x0,yb,z0],[x0,yt-.18,z0],[x1,yt-.18,z0]);skyMullions.quad([x0,yb,z0],[x0,yb,z1],[x0,yt-.18,z1],[x0,yt-
.18,z0]);skyMullions.quad([x1,yb,z1],[x1,yb,z0],[x1,yt-.18,z0],[x1,yt-.18,z1]);skyGlass.tri([x0,yt-.18,z1],[x1,yt-.18,z1],[xm,yt,zm]);skyGlass.tri([x1,yt-.18,z1],
[x1,yt-.18,z0],[xm,yt,zm]);skyGlass.tri([x1,yt-.18,z0],[x0,yt-.18,z0],[xm,yt,zm]);skyGlass.tri([x0,yt-.18,z0],[x0,yt-.18,z1],[xm,yt,zm]);for(let k=1;k<5;k++){
const tx=x0+(x1-x0)*k/5,tz=z0+(z1-z0)*k/5;skyMullions.quad([tx-.07,yt-.16,z1],[tx+.07,yt-.16,z1],[xm+.07,yt+.03,zm],[xm-.07,yt+.03,zm]);skyMullions.quad([tx+.07,
yt-.16,z0],[tx-.07,yt-.16,z0],[xm-.07,yt+.03,zm],[xm+.07,yt+.03,zm]);skyMullions.quad([x0,yt-.16,tz-.07],[x0,yt-.16,tz+.07],[xm,yt+.03,zm+.07],[xm,yt+.03,zm-.07]);
skyMullions.quad([x1,yt-.16,tz+.07],[x1,yt-.16,tz-.07],[xm,yt+.03,zm-.07],[xm,yt+.03,zm+.07]);}}
for(const [n,m,col,mat]of [['roof',slate,'#51595c',2],['skylight',skyGlass,'#8ea4ab',29],['sashes',skyMullions,'#d3d7cf',29]])
engine.add('science-court-link-'+n,m,M.identity(),col,[mat,25,0,.65]);}
const runs=[[15,'south',[250.7,343.1],[292.9,340.8],22.72,6.5,4.40,10],[15,'court',[250.2,298.7],[291.2,296.4],22.72,5.8,4.30,10],[15,'west-south',[233.55,295.3],
[235.25,326.3],13.93,4.35,3.50,8],[15,'west-north',[231.6,239.5],[234.2,284.1],22.73,7.1,4.35,11],[15,'east-south',[299.3,331.5],[297.5,298.2],13.93,4.32,3.5,9],
[15,'east-north',[301.0,290.0],[299.6,266.7],22.73,6.0,4.05,6],[15,'north',[291.9,229.7],[249.1,232.0],22.72,6.2,4.30,10],...Y.ScienceTwoUpperEaves.runs,[26,
'north',[406.5,240.3],[371.7,242.1],22.72,6.15,4.24,9],[25,'western-return',[351.1,266.5],[352.25,290.3],22.72,6.15,4.05,6]];function emit(engine){eastLink(
engine);terraceDecks(engine);const owners=new Map();for(const [id,label,a,b,eave,rise,run,bays]of runs){let parts=owners.get(id);if(!parts){parts={};for(const k of [
'roof','tiles','cheeks','soffit','glass','sashes'])parts[k]=new G.Geometry();owners.set(id,parts);}
const length=Math.hypot(b[0]-a[0],b[1]-a[1]),dx=(b[0]-a[0])/length,dz=(b[1]-a[1])/length,at=(u,y,v)=>[a[0]+dx*u+dz*v,y,a[1]+dz*u-dx*v];const quad=(part,p,q,r,s)=>
parts[part].quad(at(...p),at(...q),at(...r),at(...s));function box(part,l,r,bottom,top,near,far){const A=[l,bottom,near],B=[r,bottom,near],C=[r,bottom,far],D=[l,
bottom,far],E=[l,top,near],F=[r,top,near],H=[r,top,far],I=[l,top,far];quad(part,E,F,H,I);quad(part,D,C,B,A);quad(part,A,B,F,E);quad(part,B,C,H,F);quad(part,C,D,
I,H);quad(part,D,A,E,I);}
const eastCorner=id===26&&(label==='south'||label==='east'),ridge=eave+rise,roofAt=v=>eave+v*rise/run,inner=eastCorner?Y.ScienceTwoUpperEaves.depth(label):run+
1.75,base=eave-.44;quad('roof',[0,eave,0],[length,eave,0],[length,ridge,run],[0,ridge,run]);quad('roof',[0,ridge,run],[length,ridge,run],[length,ridge,inner],[0,
ridge,inner]);quad('cheeks',[0,base,inner],[0,ridge,inner],[length,ridge,inner],[length,base,inner]);if(eastCorner)Y.ScienceTwoUpperEaves.build(parts,label,at,
length,eave,rise,run,bays);else {box('soffit',0,length,eave-.43,eave-.005,0,inner);for(let i=0;i<=2*bays;i++){const x=.25+(length-.5)*i/(2*bays);box('soffit',x-
.075,x+.075,eave-.70,eave-.42,.10,1.58);}
for(const x of [0,length-.26]){const xs=[x,x+.26],back=inner+.10;for(const u of xs){const pts=[[u,eave-.55,-.16],[u,eave+.50,-.16],[u,ridge+.62,run],[u,ridge+
.36,back],[u,base,back]],face=u===xs[0]?pts:pts.reverse();for(let i=2;i<face.length;i++)parts.cheeks.tri(at(...face[0]),at(...face[i-1]),at(...face[i]));}
quad('cheeks',[x,eave+.50,-.16],[x+.26,eave+.50,-.16],[x+.26,ridge+.62,run],[x,ridge+.62,run]);quad('cheeks',[x,ridge+.62,run],[x+.26,ridge+.62,run],[x+.26,
ridge+.36,back],[x,ridge+.36,back]);quad('cheeks',[x,eave-.55,-.16],[x+.26,eave-.55,-.16],[x+.26,eave+.50,-.16],[x,eave+.50,-.16]);}}
const first=.18*run,last=.84*run,step=length/bays,width=Math.min(1.74,step*(eastCorner?.36:.47));const strip=(k,l,r,v0,v1,lift)=>quad(k,[l,roofAt(v0)+lift,v0],[
r,roofAt(v0)+lift,v0],[r,roofAt(v1)+lift,v1],[l,roofAt(v1)+lift,v1]);for(let x=.32;x<length-.28;x+=.29){const onWin=Math.abs((x%step)-step/2)<width/2+.07;for(
const [v0,v1]of onWin?[[0,first-.07],[last+.07,run]]:[[0,run]]){quad('tiles',[x-.047,roofAt(v0)+.003,v0],[x,roofAt(v0)+.066,v0],[x,roofAt(v1)+.066,v1],[x-.047,
roofAt(v1)+.003,v1]);quad('tiles',[x,roofAt(v0)+.066,v0],[x+.047,roofAt(v0)+.003,v0],[x+.047,roofAt(v1)+.003,v1],[x,roofAt(v1)+.066,v1]);}}
for(let i=0;i<bays;i++){const x=(i+.5)*step,l=x-width/2,r=x+width/2;strip('glass',l,r,first,last,.070);for(const u of [l,r])strip('sashes',u-.038,u+.038,first-
.04,last+.04,.098);for(let j=0;j<=4;j++){const v=first+(last-first)*j/4;strip('sashes',l-.04,r+.04,v-.045,v+.045,.100);}}}
for(const [id,parts]of owners)for(const [name,colour,mat]of [['roof','#75625e',2],['tiles','#8e7770',2],['cheeks','#d1cebf',24],['soffit','#d6d6c9',24],['glass',
'#596c70',28],['sashes','#778084',29],['lining','#b0a795',24]])
if(parts[name])engine.add('science-court-'+id+'-'+name,parts[name],M.identity(),colour,[mat,id,0,.7]);}
Y.ScienceCourtRoofs={handles,fit,emit};}
// 12. ScienceTwoParkedBicycle
{let cached;function parts(){if(cached)return cached;const rubber=new G.Geometry(),alloy=new G.Geometry(),frame=new G.Geometry(),basket=new G.Geometry();
function tube(mesh,a,b,r){const axis=M.norm(M.sub(b,a)),ref=Math.abs(axis[2])<.9?[0,0,1]:[0,1,0],u=M.norm(M.cross(axis,ref)),v=M.cross(axis,u);const ring=(p,j)=>
p.map((n,k)=>n+r*(u[k]*Math.cos(j*2*Math.PI/3)+v[k]*Math.sin(j*2*Math.PI/3)));for(let j=0;j<3;j++)mesh.quad(ring(a,j),ring(a,j+1),ring(b,j+1),ring(b,j));}
const tyres=16,radius=.34,ri=.307;for(const x of [-.535,.535]){const wheel=(i,r,z)=>{const a=i*2*Math.PI/tyres;return [x+Math.sin(a)*r,radius-Math.cos(a)*r,z];};
for(let i=0;i<tyres;i++){const j=i+1,ro=radius;rubber.quad(wheel(i,ro,-.015),wheel(j,ro,-.015),wheel(j,ro,.015),wheel(i,ro,.015));rubber.quad(wheel(i,ri,0),
wheel(j,ri,0),wheel(j,ro,-.015),wheel(i,ro,-.015));rubber.quad(wheel(i,ro,.015),wheel(j,ro,.015),wheel(j,ri,0),wheel(i,ri,0));}
for(let i=0;i<tyres/2;i+=2){const a=wheel(i,ri,0),b=wheel(i+tyres/2,ri,0),side=M.norm(M.cross(M.sub(b,a),[0,0,1])),edge=(p,sign)=>p.map((n,k)=>n+sign*.0043*side[
k]);const corners=[edge(a,1),edge(b,1),edge(b,-1),edge(a,-1)];alloy.quad(...corners);alloy.quad(...corners.reverse());}}
const rear=[-.535,radius,0],front=[.535,radius,0],crank=[.045,.301,0],seat=[-.18,.758,0],head=[.388,.766,0],crown=[.417,.65,0];for(const [a,b,r]of [[rear,seat,
.013],[rear,crank,.015],[crank,seat,.022],[seat,head,.019],[crank,crown,.023],[crown,head,.025]])tube(frame,a,b,r);for(const z of [-.034,.034])tube(frame,[front[
0],radius,z],crown,.012);tube(alloy,seat,[-.205,.832,0],.016);const outline=[[-.313,-.073],[-.231,-.084],[-.084,-.025],[-.084,.025],[-.231,.084],[-.313,.073]];
for(let i=0;i<outline.length;i++){const [x,z]=outline[i],[xx,zz]=outline[(i+1)%outline.length],top=[x,.872,z],next=[xx,.872,zz];rubber.tri([-.215,.884,0],next,
top);rubber.quad(top,next,[xx,.844,zz],[x,.844,z]);}
tube(alloy,head,[.361,.961,0],.018);tube(alloy,[.361,.961,0],[.405,1.004,0],.015);for(const side of [-1,1]){const bend=[.390,1.018,side*.159],tip=[.330,1.038,
side*.267],pedal=[.045+side*.10,.301-side*.097,side*.06];tube(alloy,[.405,1.004,0],bend,.012);tube(rubber,bend,tip,.018);tube(alloy,crank,pedal,.011);tube(
rubber,pedal,[pedal[0],pedal[1],side*.126],.016);}
const low=[[.460,.725,-.09],[.695,.725,-.09],[.695,.725,.09],[.460,.725,.09]],high=[[.438,.959,-.14],[.758,.959,-.14],[.758,.959,.14],[.438,.959,.14]];for(let i=
0;i<4;i++){const j=(i+1)%4,mid=(a,b)=>a.map((n,k)=>(n+b[k])/2);tube(basket,low[i],low[j],.006);tube(basket,high[i],high[j],.008);tube(basket,low[i],high[i],.005);
tube(basket,mid(low[i],low[j]),mid(high[i],high[j]),.004);}
cached=[{key:'science2-parked-bike-rubber',g:rubber,color:'#383834',material:9},{key:'science2-parked-bike-alloy',g:alloy,color:'#a1a29b',material:29},{key:
'science2-parked-bike-frame',g:frame,color:'#617977',material:29},{key:'science2-parked-bike-basket',g:basket,color:'#747772',material:29}];return cached;}
Y.ScienceTwoParkedBicycle={parts};}
// 13. ScienceTwoObservatory
{function emit(engine){const stone=new G.Geometry(),glass=new G.Geometry(),metal=new G.Geometry(),trim=new G.Geometry();const centre=M.transform([365.7,22.35,
288.6],[1,1,1],.38),count=40,radius=3.36,spring=4.28,rise=3.63;const angle=i=>i*2*Math.PI/count,ring=(a,r,y)=>[r*Math.cos(a),y,r*Math.sin(a)];function turn(mesh,
section){for(let j=1;j<section.length;j++)for(let i=0;i<count;i++){const a=angle(i),b=angle(i+1),low=section[j-1],high=section[j];mesh.quad(ring(b,...low),ring(
a,...low),ring(a,...high),ring(b,...high));}}
turn(stone,[[3.32,-.83],[3.32,2.45],[4.02,2.45],[4.02,2.94],[3.22,2.94],[3.22,3.44]]);turn(trim,[[3.22,3.43],[3.28,3.43],[3.37,3.49],[3.37,3.59],[3.36,3.59]]);
turn(metal,[[3.36,3.58],[radius,spring]]);for(let i=-4;i<4;i++){const a=Math.PI/2+i*Math.PI/8+.027,b=a+Math.PI/8-.054;for(let j=0;j<3;j++){const l=a+(b-a)*j/3,r=
a+(b-a)*(j+1)/3;glass.quad(ring(r,3.345,.65),ring(l,3.345,.65),ring(l,3.345,2.38),ring(r,3.345,2.38));}}
const shell=(a,b,lift=0)=>ring(a,(radius+lift)*Math.cos(b),spring+(rise+lift)*Math.sin(b));const normal=(a,b)=>M.norm([Math.cos(b)*Math.cos(a)/radius,Math.sin(b)/
rise,Math.cos(b)*Math.sin(a)/radius]),levels=10,pole=[0,spring+rise,0];for(let i=0;i<count;i++){const a=angle(i),b=angle(i+1);for(let j=0;j<levels;j++){const low=
j*Math.PI/(2*levels),high=(j+1)*Math.PI/(2*levels),A=shell(b,low),B=shell(a,low),C=j+1===levels?pole:shell(a,high),nA=normal(b,low),nB=normal(a,low),nC=normal(a,
high);metal.tri(A,B,C,undefined,[nA,nB,nC]);if(j+1<levels)metal.tri(A,C,shell(b,high),undefined,[nA,nC,normal(b,high)]);if(i%2===0&&j<levels-1)trim.quad(shell(a+
.008,low,.029),shell(a-.008,low,.029),shell(a-.008,high,.029),shell(a+.008,high,.029));}
for(const lat of [.05,.49])trim.quad(shell(b,lat-.009,.035),shell(a,lat-.009,.035),shell(a,lat+.009,.035),shell(b,lat+.009,.035));}
const half=1.02,start=.25,end=Math.PI-.31;const cover=(x,t,lift)=>{const r=radius+lift,h=Math.sqrt(r*r-x*x);return [x,spring+h*(rise+lift)/r*Math.sin(t),h*Math.cos(
t)];};const panel=(mesh,t0,t1,lift)=>{for(const [l,r]of [[-half,0],[0,half]])mesh.quad(cover(l,t0,lift),cover(r,t0,lift),cover(r,t1,lift),cover(l,t1,lift));};
for(let j=0;j<18;j++){const a=start+(end-start)*j/18,b=start+(end-start)*(j+1)/18;panel(metal,a,b,.17);trim.quad(cover(-half,a,.04),cover(-half,a,.17),cover(-
half,b,.17),cover(-half,b,.04));trim.quad(cover(half,b,.04),cover(half,b,.17),cover(half,a,.17),cover(half,a,.04));}
for(const t of [start,end])for(const [l,r]of [[-half,0],[0,half]]){const p=[cover(l,t,.04),cover(r,t,.04),cover(r,t,.17),cover(l,t,.17)];trim.quad(...(t===start?
p:p.reverse()));}
for(const f of [1/3,2/3]){const t=start+(end-start)*f;panel(trim,t-.008,t+.008,.18);}
for(const [part,mesh,color,mat]of [['masonry',stone,'#c5bfb0',24],['windows',glass,'#526364',28],['shell',metal,'#c7c9c3',29],['seams',trim,'#999d98',29]])
engine.add('science-two-observatory-'+part,mesh,centre,color,[mat,26,0,.7]);}
Y.ScienceTwoObservatory={emit};}
// 14. ScienceTwoEastForecourt
{const rows=[-3.9,3.15,8.1,13.25],stations=[4.8,7.6,10.4,15.15,17.95,20.75,24.95];const parked=[[1,-1,2,0,1,3,2],[0,2,1,3,0,2,3],[-1,3,2,1,-1,0,2],[2,0,-1,3,1,2,
0]];const rackKey='science2-parking-wheel-rack',endKey='science2-parking-end-rail';function rackMesh(end){const g=new G.Geometry();function rail(path,radius){
const dir=M.norm(M.sub(path.at(-1),path[0])),ref=Math.abs(dir[0])>.9||end?[0,0,1]:[1,0,0];const rings=path.map((p,i)=>{const t=M.norm(M.sub(path[Math.min(i+1,
path.length-1)],path[Math.max(0,i-1)])),ax=Math.abs(M.dot(t,ref))>.96?[0,1,0]:ref;const a=M.norm(M.cross(t,ax)),b=M.cross(t,a);return Array.from({length:6},(_,j)=>
p.map((v,k)=>v+radius*(a[k]*Math.cos(j*Math.PI/3)+b[k]*Math.sin(j*Math.PI/3))));});for(let i=1;i<rings.length;i++)for(let j=0;j<6;j++){const k=(j+1)%6;g.quad(
rings[i-1][j],rings[i-1][k],rings[i][k],rings[i][j]);}}
if(end){rail([[-.94,.07,0],[.94,.07,0]],.033);for(let j=0;j<7;j++){const x=(j-3)*.264,r=.104,arch=[[x-r,.075,0]];for(let n=0;n<=6;n++){const a=Math.PI*n/6;arch.push(
[x-r*Math.cos(a),.5+r*Math.sin(a),0]);}
arch.push([x+r,.075,0]);rail(arch,.018);}
for(const x of [-.92,.92]){rail([[x,.025,-.19],[x,.025,.19]],.025);rail([[x,.025,0],[x,.67,0]],.026);}}else {for(const z of [-.22,.22])rail([[-1.31,.025,z],[
1.31,.025,z]],.025);for(const slot of [-.99,-.33,.33,.99])for(const side of [-1,1]){const x=slot+side*.064,arch=[];for(let n=0;n<=6;n++){const a=n*Math.PI/6;
arch.push([x,.026+.305*Math.sin(a),-.22*Math.cos(a)]);}
rail(arch,.016);}}
return g;}
function parking(engine,world,heading){const rack=rackMesh(false),end=rackMesh(true),bike=Y.ScienceTwoParkedBicycle.parts();const terrain=engine.terrain||Y.CampusTerrain,
paint=['#425c68','#98524e','#5b6460','#c2c4bb','#3d4744','#69857b'];function placed(a,b,yaw,span){const [x,,z]=world([a,b],.12),m=M.transform([x,.12,z],[1,1,1],
yaw);if(terrain?.ready){const h=d=>terrain.height(x+d*m[0],z+d*m[2]),lo=h(-span),hi=h(span);m[1]=(hi-lo)/(2*span);m[13]+=(hi+lo)/2-h(0);}
return m;}
for(const [row,b]of rows.entries())for(const [col,a]of stations.entries()){engine.add(rackKey,rack,placed(a,b,heading,1.31),'#babcb3',[29,0,0,0]);const slot=
parked[row][col];if(slot<0)continue;const facing=(row+col)%3===1?-1:1,turn=((col*2+row)%5-2)*.035,yaw=heading-facing*Math.PI/2+turn;const m=placed(a+(slot-1.5)*
.66-.535*Math.cos(yaw-heading),b+.535*Math.sin(yaw-heading),yaw,.535);for(const part of bike){if(part.key.endsWith('-basket')&&(col+row)%3!==0)continue;engine.add(
part.key,part.g,m,part.key.endsWith('-frame')?paint[(col*3+row*2+slot)%paint.length]:part.color,[part.material,0,0,0]);}}
for(const b of rows)engine.add(endKey,end,placed(26.94,b,heading-Math.PI/2,.92),'#cecec2',[29,0,0,0]);}
function shopPlanters(engine,mouth){const cube=G.box(),hedge=new G.Geometry(),terrain=engine.terrain||Y.CampusTerrain,yaw=Math.atan2(.048203398,.998837535),
random=M.rng(623);let previous;for(let i=0;i<=22;i++){const z=-2.87+5.74*i/22,end=i===0||i===22,t=end?.86:1;const sec=[[-.45,.015],[-.47,.57],[-.39,.70],[0,.73],
[.39,.69],[.47,.56],[.45,.015]].map(([x,h])=>[x*t+.026*(random()-.5),h*t+.028*(random()-.5),z]);if(previous)for(let j=1;j<sec.length;j++)hedge.quad(previous[j-1],
sec[j-1],sec[j],previous[j]);if(end){const cap=i===0?sec:sec.slice().reverse();for(let j=2;j<cap.length;j++)hedge.tri(cap[0],cap[j-1],cap[j]);}
previous=sec;}
for(const v of [-20.79,-27.73,-34.67]){const [x,z]=mouth.point(-.565,v),base=.102+(terrain?.ready?terrain.height(x,z)-terrain.objectHeight(26,x,z):0);engine.add(
'science2-east-shop-planter',cube,M.transform([x,base+.16,z],[1.05,.32,5.96],yaw),'#c2bead',[24,26,0,0]);engine.add('science2-east-shop-hedge',hedge,M.transform(
[x,base+.302,z],[1,1,1],yaw),'#526442',[33,26,0,0]);}}
function emit(engine){const mouth=Y.ScienceTwoEastPassage,portal=mouth.portal,junction=[443.032,305.3];const dx=junction[0]-portal[0],dz=junction[1]-portal[1],
length=Math.hypot(dx,dz),c=dx/length,s=dz/length;const local=([x,z])=>[c*(x-portal[0])+s*(z-portal[1]),-s*(x-portal[0])+c*(z-portal[1])];const world=([a,b],h)=>
[portal[0]+c*a-s*b,h,portal[1]+s*a+c*b],at=(p,q,b)=>[p[0]+(q[0]-p[0])*(b-p[1])/(q[1]-p[1]),b];const [streetN,streetMid,streetS]=[[434.118741,205.258272],[
441.036752,305.437788],[444.581752,356.769792]].map(local);const street=b=>at(b<streetMid[1]?streetN:streetS,streetMid,b);const [southWest,southEast]=[[412.398,
324.265],[438.873,323.577]].map(local);const floor=(u,v)=>local(mouth.point(u,v)),lipN=floor(-.50,-mouth.halfWidth),lipS=floor(-.50,mouth.halfWidth);const lawnEdge=
-8.1,atLawnEdge=u=>at(floor(u,0),floor(u,-10),lawnEdge),northWall=atLawnEdge(-.05),northRoad=street(lawnEdge);const north=[northWall,floor(-.05,-3.86),floor(0,-
mouth.halfWidth),lipN,at(lipN,lipS,-.85),street(-.85),northRoad];const south=[at(lipN,lipS,.85),lipS,floor(0,mouth.halfWidth),local([413.192,316.015]),southWest,
southEast,street(southEast[1]),street(.85)];const paving=new G.Geometry(),curb=new G.Geometry(),grass=new G.Geometry();function top(mesh,ring,h){for(const tri of Y.Footprints.capTriangles(
[[...ring,ring[0]]]))mesh.tri(...tri.map(p=>world(p,h)),tri.map(([a,b])=>[a,b*.5]));}
top(paving,north,.12);top(paving,south,.12);const northReturn=Y.ScienceTwoEastFacade.northReturn+.025,secondPier=-17.32,hard=-2.40,narrow=-1.28;const pavedToe=[
atLawnEdge(hard),floor(hard,secondPier),floor(narrow,secondPier),floor(narrow,northReturn)];top(paving,[northWall,...pavedToe,floor(-.05,northReturn)],.12);
const [greenN,greenS]=[[419.64,245.808],[423.261,305.323]],mappedWest=at(local(greenN),local(greenS),lawnEdge);const [uN,vN]=mouth.local(...greenN),[uS,vS]=
mouth.local(...greenS),westAtReturn=floor(uN+(uS-uN)*(northReturn-vN)/(vS-vN),northReturn);top(grass,[mappedWest,...pavedToe,westAtReturn],.035);const [
oldCorner,bend,straight]=[[430.64,304.878],[438.395,290],[436.243,247.096]].map(local);top(grass,[bend,at(bend,oldCorner,lawnEdge),at(straight,bend,lawnEdge)],
.035);const edge=(p,q)=>curb.quad(world(p,.12),world(q,.12),world(q,.015),world(p,.015));edge(pavedToe[0],northRoad);for(let i=1;i<pavedToe.length;i++)edge(
pavedToe[i],pavedToe[i-1]);edge(street(southEast[1]),southEast);edge(southEast,southWest);edge(southWest,local([413.192,316.015]));engine.add(
'site-walk-science2-east-flags',paving,M.identity(),'#aaa9a2',[55,26,0,0]);engine.add('site-walk-science2-east-edging',curb,M.identity(),'#96978e',[24,26,0,0]);
engine.add('site-walk-science2-east-lawn',grass,M.identity(),'#aebf95',[0,0,0,0]);shopPlanters(engine,mouth);parking(engine,world,-Math.atan2(s,c));}
Y.ScienceTwoEastForecourt={emit};}
// 15. ScienceTeachingEastEntry
{const owner=183,origin=[297.274,180.020],angle=Math.atan2(.393,8.839),c=Math.cos(angle),s=Math.sin(angle);const matrix=M.transform([origin[0],0,origin[1]],[1,1,
1],angle);const north=-7.45,south=3.91,northBrick=-7.94,southBrick=3.80,sill=.51,door=1.74,head=4.26,canopy=4.79,roof=14.10,prefix='science-teaching-east-';
const local=(x,z)=>{const dx=x-origin[0],dz=z-origin[1];return [c*dx-s*dz,s*dx+c*dz];};const shells=new Set(['science183-west259-cut-0','s183-cut-1',
's183-cut-2600','science183-west259-cut-2501','science183-west259-cut-2503','science183-west259-cut-2504','science183-west259-cut-2508']);const planes=[[8,door-
.24,1],[9,northBrick-.015,1],[9,south+.015,-1],[10,19.405,-1]];const handles=key=>shells.has(key)||key==='box'||key==='recessFrametrue';function cutShell(data,
geometry){if(data.length!==28||data[21]!==owner)return null;const src=geometry.v,out=[];let changed=false;for(let i=0;i<src.length;i+=24){const tri=[0,8,16].map(
k=>{const v=Array.from(src.slice(i+k,i+k+8)),[x,y,z]=M.apply(data,[...v.slice(0,3),1]);return [...v,...local(x,z),y];});let inner=tri;const outside=[];for(const [
ax,edge,sign]of planes){const keep=[],cut=[];let a=inner.at(-1);for(const b of inner){const da=(a[ax]-edge)*sign,db=(b[ax]-edge)*sign;if(da*db<0){const sp=a.map(
(v,j)=>v+(b[j]-v)*da/(da-db));cut.push(sp);keep.push(sp);}
if(db>=0)cut.push(b);if(db<=0)keep.push(b);a=b;}
if(keep.length>=3)outside.push(keep);inner=cut;if(inner.length<3)break;}
if(inner.length<3){out.push(...src.slice(i,i+24));continue;}
changed=true;for(const poly of outside)for(let j=2;j<poly.length;j++){const [a,b,d]=[poly[0],poly[j-1],poly[j]],area=M.cross(M.sub(b.slice(0,3),a.slice(0,3)),M.sub(
d.slice(0,3),a.slice(0,3)));if(Math.hypot(...area)>1e-9)out.push(...a.slice(0,8),...b.slice(0,8),...d.slice(0,8));}}
if(!changed)return null;const mesh={...geometry,v:new Float32Array(out)};return {data,geometry:mesh,spatial:Y.Visibility.prepare(data,mesh),count:1};}
function fit(key,data,spatial,geometry){if(!handles(key))return null;if(shells.has(key))return cutShell(data,geometry);const omit=[];for(let i=0;i<data.length;i+=
28){if(data[i+21]!==owner)continue;const [u,v]=local(data[i+12],data[i+14]);if(u>-.50&&u<.20&&v>-4.38&&v<4.45)omit.push(i/28);}
return K.filterRows(data,spatial,omit,geometry);}
function emit(engine){const parts=new Map(),cube=G.box();const mget=n=>{if(!parts.has(n))parts.set(n,new G.Geometry());return parts.get(n);};const bget=(n,u0,u1,
y0,y1,v0,v1)=>K.unitBox(mget(n),u0,u1,y0,y1,v0,v1);const face=(n,u0,u1,y0,y1,v0,v1)=>mget(n).quad([u0,y0,v1],[u0,y0,v0],[u1,y1,v0],[u1,y1,v1]);const doorFrame=
'door-frame',glazing='link-glass',metal='link-mullions',rib='canopy-steel';for(const [u,v,jamb]of [[2.085,northBrick,north],[2.29,southBrick,south]]){const q=[[
u,.025,v],[door-.035,.025,jamb],[door-.035,roof,jamb],[u,roof,v]];mget('reveals').quad(...(v<0?q.reverse():q));}
const width=south-north,count=8,transom=3.23,leafStart=-1.1,leafEnd=2.60;bget('sill',door-.20,door-.015,-.12,sill-.003,north,south);face('door-glass',door,door,
sill,head,north,south);for(let i=0;i<=count;i++){const v=north+i*width/count,bot=v>leafStart&&v<leafEnd?transom:sill;bget(doorFrame,door-.025,door+.055,bot,head,
v-.027,v+.027);bget(metal,door+.005,door+.075,head,roof,v-.032,v+.032);}
for(const y of [sill+.034,transom,head])bget(doorFrame,door-.028,door+.062,y-.034,y+.034,north,south);for(const v of [leafStart,(leafStart+leafEnd)/2,leafEnd])bget(
'door-alloy',door+.035,door+.078,sill+.03,transom+.03,v-.034,v+.034);bget('door-alloy',door+.035,door+.08,transom-.034,transom+.034,leafStart-.035,leafEnd+.035);
bget(metal,door-.035,door+.085,head-.045,head+.055,north,south);face(glazing,door+.022,door+.022,head+.04,roof,north,south);for(const y of [4.93,6.05,7.45,8.94,
10.68,12.06,roof-.04])bget(metal,door+.01,door+.088,y-.033,y+.033,north,south);for(const i of [0,1,3,5,6]){const a=north+i*width/count+.07,b=a+width/count-.14;
for(const [lo,hi]of [[5.13,6.05],[9.74,10.68]]){face('vent-lights',door+.34,door+.07,lo,hi,a,b);bget(metal,door+.285,door+.355,lo-.032,lo+.032,a,b);}}
bget('cap',-.26,door+.115,roof-.035,roof+.055,north,south);const outerNorth=-7.15,outerSouth=2.02,nearFront=5.62,farFront=6.23,front=v=>nearFront+(farFront-
nearFront)*(v-outerNorth)/(outerSouth-outerNorth);const slope=-.025,fall=v=>slope*(v-(outerNorth+outerSouth)/2);function rail(n,a,b,h,thickness,depth){const g=
mget(n),dx=b[0]-a[0],dz=b[1]-a[1],len=Math.hypot(dx,dz),nx=dz/len,nz=-dx/len;const p=(f,y,nn)=>{const v=a[1]+f*dz+nz*nn;return [a[0]+f*dx+nx*nn,y+fall(v),v];};
for(let i=0;i<cube.v.length;i+=8){const [x,y,z,xx,yy,zz]=cube.v.slice(i,i+6);g.vertex(p(z+.5,h+y*thickness,x*depth),M.norm([nx*xx+dx/len*zz,yy,nz*xx+dz/len*zz-
slope*yy]),cube.v.slice(i+6,i+8));}}
const rear=door-.025,corners=[[rear,north],[rear,south],[farFront,outerSouth],[nearFront,outerNorth]],top=mget('canopy-glass'),level=canopy+.035;top.quad(...
corners.map(([u,v])=>[u,level+fall(v),v]));top.quad(...corners.slice().reverse().map(([u,v])=>[u,canopy+fall(v),v]));for(let i=0;i<=6;i++){const v=outerNorth+i*
(outerSouth-outerNorth)/6,back=north+i*width/6;rail(rib,[rear,back],[front(v),v],canopy-.075,.15,.09);}
for(const f of [0,1/3,2/3,1])rail(rib,[rear+(nearFront-rear)*f,north+(outerNorth-north)*f],[rear+(farFront-rear)*f,south+(outerSouth-south)*f],canopy-.06,.14,
.088);rail('cap',[nearFront,outerNorth],[farFront,outerSouth],canopy+.005,.13,.075);const rod=G.cylinder(6),tie=mget('canopy-ties');for(const i of [1,2,4,5]){
const v=outerNorth+i*(outerSouth-outerNorth)/6,anchor=[door+.075,7.45,north+i*width/6],tip=[front(v)-.08,canopy+.035+fall(v),v];const axis=M.sub(anchor,tip),up=
M.norm(axis),right=M.norm(M.cross(up,[0,0,1])),forward=M.cross(right,up);for(let j=0;j<rod.v.length;j+=8){const [x,y,z,nx,ny,nz]=rod.v.slice(j,j+6);tie.vertex(
tip.map((a,k)=>a+axis[k]*y+.032*(right[k]*x+forward[k]*z)),up.map((a,k)=>a*ny+right[k]*nx+forward[k]*nz),rod.v.slice(j+6,j+8));}}
const styles={'door-glass':['#50636a',28],'door-frame':['#414d50',29],'door-alloy':['#9ba8a7',29],reveals:['#aaa99d',18],sill:['#99988f',10],'link-glass':[
'#7697ab',28],'vent-lights':['#90adc2',28],'link-mullions':['#4d5a60',29],'canopy-glass':['#8faba8',5],'canopy-steel':['#56615f',29],'canopy-ties':['#687475',29],
cap:['#adb4ae',29]};K.addParts(engine,prefix,parts,styles,matrix,owner,[0,.5]);}
const yardWall=[[2.29,southBrick],[door,south],[door,north],[2.085,northBrick]];Y.ScienceTeachingEastEntry={handles,fit,emit,local,north,south,door,sill,head,
canopy,roof,yardWall};}
// 16. ScienceTeachingEastWings
{const owner=183,brickTop=14.35,yaw=Math.atan2(.393,8.839),c=Math.cos(yaw),s=Math.sin(yaw);const local=(x,z)=>{const dx=x-297.274,dz=z-180.020;return [c*dx-s*dz,
s*dx+c*dz];};const point=(u,t,y)=>[297.274+c*u+s*t,y,180.020-s*u+c*t];const northStart=-24.66,northEnd=-7.94,southStart=3.80,southEnd=44.324,returnStart=-17.95,
northFront=2.085,southFront=2.29;const shared=new Set(['box','v30-box','recessFrametrue','v30-recessFrametrue']);const cutKey=
/^(?:s183-cut-|science183-(?:west259|north258)-cut-|v30-clipped-183-scienceTeaching-)/;const handles=key=>shared.has(key)||cutKey.test(key);const roofNorth=
16.92,roofSouth=17.34,nLow=-25.66,nHigh=-6.45,sLow=2.02,sHigh=44.65;let grid;function roofGrid(){if(grid)return grid;const roof=Y.ScienceTeachingRoof,axis=(v,ex)=>
[...new Set([...v,...ex])].sort((a,b)=>a-b);const us=axis(roof.edgesU,[-69,-64,returnStart,-.30,3.45]),ts=axis(roof.edgesT,[nLow,-24.66,-22.39,nHigh,-4.389,sLow,
4.457,sHigh,48.10]);const clearance=(u,t)=>{const h=roof.height(u,t);if(!Number.isFinite(h))return Infinity;return (u>-.30&&t>=nLow&&t<=sHigh||u>returnStart&&t>=
nLow&&t<-22.39)?Math.min(h-.075,13.94):h-.075;};const cuts=[],lastBySpan=new Map();for(let j=1;j<ts.length;j++){let run=null;const row=[];for(let i=1;i<us.length;
i++){const a=us[i-1],b=us[i],l=ts[j-1],r=ts[j],du=Math.min(.0001,(b-a)/4),dt=Math.min(.0001,(r-l)/4);const h=Math.min(...[a+du,b-du,(a+b)/2].flatMap(u=>[l+dt,r-
dt,(l+r)/2].map(t=>clearance(u,t)))),cap=Math.floor(h*8)/8;if(cap>=22.25){run=null;continue;}
if(run&&run[2][0]===cap&&run[0][1]===a)run[0][1]=b;else {run=[[a,b],[l,r],[cap,23.6]];row.push(run);}}
for(const cut of row){const sig=cut[0]+','+cut[2][0],prev=lastBySpan.get(sig);if(prev&&prev[1][1]===cut[1][0])prev[1][1]=cut[1][1];else {cuts.push(cut);
lastBySpan.set(sig,cut);}}}
grid={cuts};return grid;}
function split(poly,axis,limit,sign){const inside=[],outside=[];let a=poly.at(-1),da=(a[8+axis]-limit)*sign;for(const b of poly){const db=(b[8+axis]-limit)*sign;
if(da*db<0){const q=a.map((v,j)=>v+(b[j]-v)*da/(da-db));inside.push(q);outside.push(q);}if(db>=0)inside.push(b);if(db<=0)outside.push(b);a=b;da=db;}
return [inside,outside];}
function subtract(poly,cut){if(cut.some(([a,b],j)=>poly.every(p=>p[8+j]<=a)||poly.every(p=>p[8+j]>=b)))return [poly];let inside=poly;const parts=[];for(let j=0;
j<3;j++)for(const [lim,sign]of [[cut[j][0],1],[cut[j][1],-1]]){const [next,out]=split(inside,j,lim,sign);if(next.length<3)return [poly];if(out.length>=3)parts.push(
out);inside=next;}
return parts;}
function cutRoof(rows,geometry){if(rows.length!==28||rows[21]!==owner)return null;const out=[],src=geometry.v;let changed=false;for(let i=0;i<src.length;i+=24){
const tri=[0,8,16].map(k=>{const v=Array.from(src.slice(i+k,i+k+8)),[x,y,z]=M.apply(rows,[...v.slice(0,3),1]);return [...v,...local(x,z),y];});let pieces=[tri];
const range=[0,1,2].map(j=>[Math.min(...tri.map(v=>v[8+j])),Math.max(...tri.map(v=>v[8+j]))]);for(const cut of roofGrid().cuts){if(cut.some(([a,b],j)=>range[j][
1]<=a||range[j][0]>=b))continue;pieces=pieces.flatMap(poly=>subtract(poly,cut));}
if(pieces.length===1&&pieces[0]===tri){out.push(...src.slice(i,i+24));continue;}
changed=true;for(const poly of pieces)for(let j=2;j<poly.length;j++){const a=poly[0],b=poly[j-1],d=poly[j];if(Math.hypot(...M.cross(M.sub(b.slice(0,3),a.slice(0,
3)),M.sub(d.slice(0,3),a.slice(0,3))))<1e-10)continue;out.push(...a.slice(0,8),...b.slice(0,8),...d.slice(0,8));}}
if(!changed)return null;if(!out.length)return {geometry,data:new Float32Array(),spatial:new Float32Array(),count:0};const mesh={...geometry,v:new Float32Array(
out)};return {geometry:mesh,data:rows,spatial:Y.Visibility.prepare(rows,mesh),count:1};}
function clipStrip(row,axis,center,scale,low,high){const p=(low-center)/scale,q=(high-center)/scale,a=Math.max(-.5,Math.min(p,q)),b=Math.min(.5,Math.max(p,q));
if(b<=a)return [];if(a<=-.5&&b>=.5)return;const r=row.slice();for(let j=0;j<3;j++){r[12+j]+=row[axis+j]*(a+b)/2;r[axis+j]*=b-a;}return [r];}
function trimUpper(row){const [u,t]=local(row[12],row[14]),xYaw=c*row[0]-s*row[2],ix=Math.abs(xYaw)>=Math.abs(s*row[0]+c*row[2])?0:8,iz=8-ix;const du=c*row[ix]-
s*row[ix+2],dt=s*row[iz]+c*row[iz+2],height=row[5],y=row[13];const u0=u-Math.abs(du)/2,u1=u+Math.abs(du)/2,t0=t-Math.abs(dt)/2,t1=t+Math.abs(dt)/2;if(height<=0)return;
const cuts=roofGrid().cuts.filter(cut=>u1>cut[0][0]&&u0<cut[0][1]&&t1>cut[1][0]&&t0<cut[1][1]&&y+height/2>cut[2][0]);if(!cuts.length)return;const edges=(lo,hi,
all)=>[lo,...[...new Set(all.filter(v=>v>lo&&v<hi))].sort((a,b)=>a-b),hi],xs=edges(u0,u1,cuts.flatMap(q=>q[0])),pieces=[];for(let i=1;i<xs.length;i++){const a=
xs[i-1],b=xs[i],x=(a+b)/2,spans=cuts.filter(q=>x>q[0][0]&&x<q[0][1]),zs=edges(t0,t1,spans.flatMap(q=>q[1]));for(let j=1;j<zs.length;j++){const l=zs[j-1],r=zs[j],
z=(l+r)/2,cut=spans.find(q=>z>=q[1][0]&&z<=q[1][1]),lo=y-height/2,hi=cut?Math.min(y+height/2,cut[2][0]):y+height/2;if(hi-lo<.002)continue;const q=row.slice();
for(let k=0;k<3;k++){q[12+k]+=row[ix+k]*(x-u)/du+row[iz+k]*(z-t)/dt;q[ix+k]*=(b-a)/Math.abs(du);q[iz+k]*=(r-l)/Math.abs(dt);}
q[5]=hi-lo;q[13]=(hi+lo)/2;pieces.push(q);}}
return pieces;}
function fitDetail(row){const [u,t]=local(row[12],row[14]),y=row[13],width=Math.hypot(row[0],row[2]),depth=Math.hypot(row[8],row[10]);const axis=width>=depth?0:
8,du=c*row[axis]-s*row[axis+2],dt=s*row[axis]+c*row[axis+2],east=Math.abs(dt)>Math.abs(du);if(east&&u>1.28&&u<2.24&&((t<-4.387&&t>=-24.41)||(t>4.45&&t<=southEnd)))return [
];if(!east&&t<-23.84&&t>-24.58&&u+Math.abs(du)/2>returnStart){if(Math.abs(du)>45){const rem=clipStrip(row,axis,u,du,-100,returnStart);if(rem)return rem.flatMap(
r=>trimUpper(r)||[r]);}
if(u>=returnStart)return [];}
if(y+row[5]*.5<13.75)return;return trimUpper(row);}
function fit(key,rows,bounds,geometry){if(cutKey.test(key))return cutRoof(rows,geometry);if(!shared.has(key))return null;const edits=new Map();for(let i=0;i<
rows.length;i+=28){if(rows[i+21]!==owner)continue;const parts=fitDetail(rows.subarray(i,i+28));if(parts)edits.set(i,parts);}
return edits.size?K.spliceRows(rows,bounds,geometry,edits,true):null;}
const walls=[{start:northStart,end:northEnd,front:northFront,openings:[[-20.44,.61],[-19.10,.62],[-16.33,1.89,'continuous'],[-13.46,.62],[-12.08,.62]],posts:[-
23.62,-17.55,-11.05],lights:[6,6]},{start:southStart,end:southEnd,front:southFront,openings:[[4.86,.48,'slit'],...Array.from({length:8},(_,i)=>[8.27+i*3.48,2.12]),
[35.52,.49,'slit']],posts:[4.0,8.18,14.54,21.29,28.15,35.68],lights:[6,0,0,0,0]},{start:returnStart,end:northFront,front:-northStart,turn:true,openings:[[-15.68,
2.64],[-11.74,2.64],[-7.80,2.64],[-3.86,2.64],[.02,.54,'slit']],posts:[-14.54,-6.37,1.045],lights:[6,6]}];function emit(engine){const parts=new Map(),colors={
brick:['#b3a99c',18],glass:['#43545d',28],sky:['#657886',28],sash:['#3c4346',29],spandrel:['#414843',29],eave:['#c5c2b3',24],fascia:['#69716d',29],gallery:[
'#47545b',28]};const quad=(n,a,b,d,e)=>{if(!parts.has(n))parts.set(n,new G.Geometry());parts.get(n).quad(a,b,d,e);};for(const field of walls){const {start,end,
turn,front,posts}=field,roof=field===walls[1]?roofSouth:roofNorth;const p=(a,y,off=0)=>turn?point(a,-front-off,y):point(front+off,a,y);const face=(n,a,b,lo,hi,d=
0)=>quad(n,p(b,lo,d),p(a,lo,d),p(a,hi,d),p(b,hi,d));const ledge=(n,a,b,y,in_,out,up)=>{const q=[p(a,y,in_),p(a,y,out),p(b,y,out),p(b,y,in_)];quad(n,...(up?q.reverse(
):q));};const side=(n,a,lo,hi,back,fore,right)=>{const q=[p(a,lo,back),p(a,lo,fore),p(a,hi,fore),p(a,hi,back)];quad(n,...(right?q:q.reverse()));};function win(a,
b,lo,hi,type,upper){const back=-.215;side('brick',a,lo,hi,back,0,true);side('brick',b,lo,hi,back,0,false);ledge('brick',a,b,lo,back,0,true);ledge('brick',a,b,hi,
back,0,false);const rail=(y,h)=>face('sash',a,b,y-h/2,y+h/2,back+.024),tall=hi-lo>5;if(tall){face('glass',a,b,lo,4.12,back);face('spandrel',a,b,4.12,5.52,back);
face('sky',a,b,5.52,hi,back);for(const y of [2.06,4.11,5.52,6.19,8.1,10.68,12.03])if(y>lo&&y<hi)rail(y,.073);}else face('sky',a,b,lo,hi,back);if(field===walls[0]||
field===walls[1]&&Math.abs((a+b)/2-8.27)<.02&&!upper){const bot=upper?lo+.10:6.22,hd=upper?hi-.23:8.13,left=type==='continuous'?(a+b)/2:a+.06,right=b-.06;quad(
'sky',p(right,bot,.105),p(left,bot,.105),p(left,hd,back+.034),p(right,hd,back+.034));quad('sash',p(right,bot-.052,.106),p(left,bot-.052,.106),p(left,bot,.106),p(
right,bot,.106));}
for(const x of [a+.028,b-.028])face('sash',x-.028,x+.028,lo,hi,back+.02);rail(lo+.034,.068);rail(hi-.034,.068);if(b-a>1.2){if(upper&&turn){for(const x of [a+.23*
(b-a),a+.77*(b-a)])face('sash',x-.031,x+.031,lo,hi,back+.026);}else face('sash',(a+b)/2-.033,(a+b)/2+.033,lo,hi,back+.026);}}
let left=start;for(const [mid,width,type]of field.openings){const a=mid-width/2,b=mid+width/2,lo=.43,hi=12.89;face('brick',left,a,.02,brickTop);face('brick',a,b,
.02,lo);face('brick',a,b,hi,brickTop);if(type==='slit'||type==='continuous')win(a,b,lo,hi,type,false);else {face('brick',a,b,9.06,10.66);win(a,b,lo,9.06,type,
false);win(a,b,10.66,hi,type,true);}
left=b;}
face('brick',left,end,.02,brickTop);if(field===walls[1])side('brick',end,.02,brickTop,1.98-front,0,true);if(turn)side('brick',start,.02,brickTop,-.34,0,false);
const glass=-1.04,top=roof-.26,inner=-2.25,joint=field===walls[0],outer=field===walls[1]?.76:1.0,a=joint?start-glass:start,b=turn?end+glass:end;face('gallery',a,
b,brickTop,top,glass);for(const x of posts){const l=Math.max(a,x-.17),r=Math.min(b,x+.17);if(r<=l)continue;face('eave',l,r,brickTop,top,glass+.19);side('eave',l,
brickTop,top,glass,glass+.19,false);side('eave',r,brickTop,top,glass,glass+.19,true);}
for(let i=0;i<field.lights.length;i++)for(let k=1;k<field.lights[i];k++){const x=posts[i]+(posts[i+1]-posts[i])*k/field.lights[i];face('sash',x-.035,x+.035,
brickTop,top,glass+.032);}
face('sash',a,b,15.66,15.73,glass+.036);ledge('eave',start,turn?end+inner:end,brickTop+.016,inner,0,true);if(!joint)side('brick',a,brickTop,top,inner,glass,
false);if(!turn)side('brick',b,brickTop,top,inner,glass,true);const capA=joint?nLow:field===walls[1]?sLow:start-.30,capB=turn?end+inner:joint?nHigh:sHigh;ledge(
'eave',capA,capB,top,inner,outer,false);face('eave',capA,capB,top,roof,outer);face('fascia',capA,capB,roof-.08,roof+.004,outer+.012);side('eave',capA,top,roof,
inner,outer,false);side('eave',capB,top,roof,inner,outer,true);face('brick',capA,capB,brickTop,top,inner);}
const westCorner=-66.58,back=-23.62,joints=[westCorner,...Y.ScienceTeachingRoof.edgesU.filter(u=>u>westCorner&&u<returnStart),returnStart].sort((a,b)=>a-b);for(
let j=1;j<joints.length;j++){const a=joints[j-1],b=joints[j],under=u=>Y.ScienceTeachingRoof.height(u,nLow+.001)-.20,lh=under(a),rh=under(b);quad('gallery',point(
b,back,brickTop),point(a,back,brickTop),point(a,back,lh),point(b,back,rh));quad('eave',point(a,nLow,lh),point(a,back,lh),point(b,back,rh),point(b,nLow,rh));}
K.addParts(engine,'science-teaching-east-wings-',parts,colors,M.identity(),owner,[0,.5]);}
Y.ScienceTeachingEastWings={handles,fit,emit,local,point,northStart,northFront,southEnd,southFront};}
// 17. ScienceTeachingRoof
{const west=-67.89,east=3.085,north=-25.66,northRidge=-14.88,court={west:-45.7,east:-21.5,north:13.4,south:39.3,floor:14.25};const deck=19.55,southLink=18.05,
faces=[],northPlan=[[west,north],[east,north],[east,-6.45],[west,-3.44]];const westPlan=[[-67.79,3.58],[-46.25,3.58],[-46.25,46.75],[-67.26,47.51]],eastPlan=[[-
17.95,2.02],[3.05,2.02],[3.05,44.65],[-17.95,44.65]];const rectangle=(u,t,v,s)=>[[u,t],[v,t],[v,s],[u,s]],northPlant=[rectangle(-57.3,-6.7,-49.85,0),rectangle(-
49.85,-12.3,-12.65,0),rectangle(-12.65,-6.7,-6.72,0)];const signed=(a,b,p)=>(b[0]-a[0])*(p[1]-a[1])-(b[1]-a[1])*(p[0]-a[0]);function split(poly,a,b){const inside=
[],outside=[];let prev=poly.at(-1),old=signed(a,b,prev);for(const p of poly){const next=signed(a,b,p);if(old*next<0){const q=prev.map((v,i)=>v+(p[i]-v)*old/(old-
next));inside.push(q);outside.push(q);}if(next>=0)inside.push(p);if(next<=0)outside.push(p);prev=p;old=next;}
return [inside,outside];}
function remove(poly,outline){if(outline.some((a,i)=>poly.every(p=>signed(a,outline[(i+1)%outline.length],p)<=1e-8)))return [poly];const res=[];let rest=poly;
for(let i=0;i<outline.length&&rest.length>=3;i++){const [ins,out]=split(rest,outline[i],outline[(i+1)%outline.length]);if(out.length>=3)res.push(out);rest=ins;}
return res;}
function surface(name,poly,cutouts=[]){let pieces=[poly];for(const cut of cutouts)pieces=pieces.flatMap(p=>remove(p,cut));for(const p of pieces)for(let i=2;i<p.length;
i++){const tri=[p[0],p[i-1],p[i]],area=signed(...tri);if(Math.abs(area)>1e-8)faces.push({name,tri:area>0?tri:[tri[0],tri[2],tri[1]]});}}
function westEave(a,b){const u=-63.08;return [u,a[1]+(b[1]-a[1])*(u-a[0])/(b[0]-a[0]),23.075];}
function longitudinalHip(plan,levels,first,last){const [a,b,c,d]=plan.map((p,i)=>[...p,levels[i]]);const ends=plan===westPlan?[[a,westEave(a,b),first],[westEave(
a,b),b,first],[d,westEave(d,c),last],[westEave(d,c),c,last]]:[[a,b,first],[c,d,last]];for(const p of [...ends,[b,c,last,first],[d,a,first,last]])for(let i=2;i<p.length;
i++)surface('tile',[p[0],p[i-1],p[i]]);}
const [nw,ne,se,sw]=northPlan,turn=-17.95,frontT=sw[1]+(se[1]-sw[1])*(turn-west)/(east-west);const ridgeW=[-56.85,-14.54,26.44],ridgeE=[-6.25,northRidge,20.38],
ridgeTurn=[turn,ridgeW[1]+(ridgeE[1]-ridgeW[1])*(turn-ridgeW[0])/(ridgeE[0]-ridgeW[0]),20.38];const nw3=[...nw,23.075],ne3=[...ne,16.945],sw3=[...sw,23.075],se3=
[...se,16.945];for(const p of [[nw3,sw3,ridgeW],[ne3,ridgeE,se3],[ridgeW,nw3,westEave(nw3,ne3)],[ridgeW,westEave(nw3,ne3),[turn,north,16.945],ridgeTurn],[[turn,
north,16.945],ne3,ridgeE,ridgeTurn],[ridgeW,sw3,westEave(sw3,se3)],[ridgeW,westEave(sw3,se3),[turn,frontT,16.945],ridgeTurn],[[turn,frontT,16.945],ridgeTurn,
ridgeE,se3]]){for(let i=2;i<p.length;i++)surface('tile',[p[0],p[i-1],p[i]],northPlant);}
longitudinalHip(westPlan,[23.075,20.10,20.10,23.075],[-56.9,13.45,25.16],[-56.68,36.5,25.16]);longitudinalHip(eastPlan,[17.365,17.365,17.365,17.365],[-6.72,
12.42,20.82],[-6.72,34.15,20.82]);const covered=[northPlan,westPlan,eastPlan],flat=(n,u,t,v,s,h,cutouts=covered)=>surface(n,rectangle(u,t,v,s).map(p=>[...p,h]),
cutouts);for(const outline of northPlant){let plant=outline.map(p=>[...p,deck]);for(let i=0;i<northPlan.length;i++)[plant]=split(plant,northPlan[i],northPlan[(i+
1)%northPlan.length]);surface('plant-deck',plant);}
flat('link',-65.52,-12.3,-57.3,3.58,18.855);flat('link',-6.72,-12.3,1.61,2.02,14.085);flat('plant-deck',-57.3,-12.3,-6.72,3.58,deck);flat('plant-deck',-46.25,
3.58,-17.95,court.north,deck);flat('plant-deck',-46.25,court.north,court.west,court.south,deck);flat('plant-deck',court.east,court.north,-17.95,court.south,deck);
flat('court',court.west,court.north,court.east,court.south,court.floor);flat('link',-46.25,court.south,-9.81,46.75,southLink);function elevation(face,u,t,eps=
1e-8){const [a,b,c]=face.tri,p=[u,t],area=signed(a,b,c),x=signed(b,c,p)/area,y=signed(c,a,p)/area,z=1-x-y;return (x<-eps||y<-eps||z<-eps)?null:x*a[2]+y*b[2]+z*c[
2];}
function height(u,t){let res=null;for(const f of faces){const h=elevation(f,u,t);if(h!==null&&(res===null||h>res))res=h;}return res;}
const edgesU=[west,-67.26,-65.52,-63.08,-57.3,-56.85,-49.85,-46.25,court.west,court.east,-17.95,-12.65,-9.81,-6.72,-6.25,1.61,east,3.05];const edgesT=[north,-
24.95,northRidge,-12.3,-6.7,-6.45,-3.44,2.02,3.58,12.42,court.north,34.15,36.5,court.south,44.65,46.75,47.51];const palette={tile:['#81817c',19],'plant-deck':[
'#b2b2a8',24],link:['#a0a198',24],court:['#8d8e81',24],wall:['#a3a19a',18],edge:['#82847e',29],plant:['#c5c6bc',29],curb:['#878b83',29]};function emit(engine){
const g=Object.fromEntries(Object.keys(palette).map(k=>[k,new G.Geometry()])),point=p=>Y.ScienceTeachingEastWings.point(p[0],p[1],p[2]);for(const {name,tri:[a,b,
c]}of faces)g[name].tri(point(a),point(c),point(b));const vertices=faces.flatMap(f=>f.tri);for(const face of faces)for(let i=0;i<3;i++){const a=face.tri[i],b=
face.tri[(i+1)%3],dx=b[0]-a[0],dz=b[1]-a[1],len=Math.hypot(dx,dz),sub=[0,1];for(const q of vertices){if(Math.abs(signed(a,b,q))>len*1e-6)continue;const t=((q[0]-
a[0])*dx+(q[1]-a[1])*dz)/(len*len);if(t>1e-7&&t<1-1e-7)sub.push(t);}
sub.sort((a,b)=>a-b);const at=f=>a.map((v,j)=>v+(b[j]-v)*f);for(let j=1;j<sub.length;j++){if(sub[j]-sub[j-1]<1e-7)continue;const l=at(sub[j-1]),r=at(sub[j]),m=
at((sub[j]+sub[j-1])/2),neighbor=faces.find(f=>elevation(f,m[0]+dz/len*.002,m[1]-dx/len*.002)!==null);const lower=p=>neighbor?elevation(neighbor,p[0],p[1],1e-5):
p[2]-.18,h1=lower(l),h2=lower(r);if(h1===null||h2===null||Math.max(l[2]-h1,r[2]-h2)<.002)continue;g[neighbor?'wall':'edge'].quad(point(l),point(r),point([r[0],r[
1],h2]),point([l[0],l[1],h1]));}}
function southReturn(l,r,il,ir,bot){const end=p=>point([p[0],p[1],p[2]-.18]),low=(p,h)=>point([p[0],p[1],h]);g.edge.quad(end(l),end(r),end(ir),end(il));g.wall.quad(
end(ir),end(il),low(il,bot),low(ir,bot));}
const sw=[...westPlan[3],23.075],si=[...westPlan[2],20.10],co=westEave(sw,si);southReturn(sw,co,[-65,46.56,23.075],[-63.08,46.54,23.075],18.8);southReturn(co,si,
[-63.08,46.54,23.075],[-46.25,46.46,20.10],18.8);southReturn([-46.25,46.75,southLink],[-9.81,46.75,southLink],[-46.25,46.46,southLink],[-9.81,46.16,southLink],
17.4);southReturn([-9.81,44.65,17.365],[3.05,44.65,17.365],[-9.81,44.04,17.365],[1.24,44.04,17.365],13.85);function cover(u,t,w,d,h){const rim=rectangle(u-w/2,t-
d/2,u+w/2,t+d/2),cap=rectangle(u-w/2+.10,t-d/2+.10,u+w/2-.10,t+d/2-.10);const base=p=>point([...p,deck]),lip=p=>point([...p,deck+.18]),top=p=>point([...p,deck+h]);
for(let i=0;i<4;i++){const j=(i+1)%4;g.curb.quad(lip(rim[i]),lip(rim[j]),base(rim[j]),base(rim[i]));g.plant.quad(top(cap[i]),top(cap[j]),lip(rim[j]),lip(rim[i]));
}
g.plant.quad(...cap.map(top).reverse());}
for(const [u,w]of [[-47.75,2.05],[-44.38,2.25],[-40.32,2.35],[-36.70,2.36],[-32.79,2.48],[-29.13,2.05],[-25.82,2.34],[-22.16,2.50],[-18.42,2.43],[-15.10,2.15]])cover(
u,-9.62,w,4.45,.76);for(const u of [-40.4,-33.35,-26.0])cover(u,8.02,2.87,3.05,.57);for(const u of [-55.25,-52.46,-49.05])cover(u,-1.15,1.37,8.65,.84);cover(-
19.78,-.75,2.75,9.10,.84);K.addParts(engine,'science-teaching-roof-',g,palette,M.identity(),183,[0,.5]);}
const place=Y.CAMPUS?.features.find(f=>f.properties.pickId===183);if(place?.properties.displayBounds46){const p=place.properties,bounds=p.displayBounds46.slice(
);for(const {tri}of faces)for(const [u,t,h]of tri){const [x,,z]=Y.ScienceTeachingEastWings.point(u,t,h);bounds[0]=Math.min(bounds[0],x);bounds[2]=Math.min(
bounds[2],z);bounds[3]=Math.max(bounds[3],x);bounds[4]=Math.max(bounds[4],h);bounds[5]=Math.max(bounds[5],z);}
p.displayBounds46=bounds;p.modelEnvelopeHeight=bounds[4];p.heightSource='东侧檐高按科学路街景拟合，屋脊位置参照航片。';p.scopeNote='东院台阶和门廊按街景拟合。屋脊和设备平台取自航片，内院深度为估计值。';}
Y.ScienceTeachingRoof={emit,height,edgesU,edgesT};}
// 18. YingjieEntranceFront
{const owner=184,halfWidth=9.165,floor=.64,head=3.18,top=6.66,yaw=Math.atan2(.0507,.9987);const frame=M.transform([322.7987,0,287.6693],[1,1,1],yaw),apronHalf=
23.5,apronEnd=13.548,southEdge=16,door=-.47;const walkRing=[[-apronHalf,southEdge],[apronHalf,southEdge],[apronHalf,-.099],[halfWidth,-.099],[halfWidth,door],[-
halfWidth,door],[-halfWidth,-.099],[-apronHalf,-.099],[-apronHalf,southEdge]];const walkArea={pickId:owner,ring:walkRing.map(([x,z])=>[frame[12]+frame[0]*x+
frame[8]*z,frame[14]+frame[2]*x+frame[10]*z])};const body='v19-entrance-body',roofGlass='v19-slope-glass',support='v19-soffit-support',beam='cyl8_1';const isRoof=
key=>key===roofGlass||key===support||key===beam;const handles=key=>key===body||key==='v19-lobby-glass'||key==='v19-lobby-mullion'||isRoof(key);const local=(x,z)=>
{const dx=x-frame[12],dz=z-frame[14];return [dx*frame[0]+dz*frame[2],dx*frame[8]+dz*frame[10]];};const world=(x,y,z)=>[frame[12]+frame[0]*x+frame[8]*z,y,frame[
14]+frame[2]*x+frame[10]*z];function fitSouthRoof(key,data,geometry){const pitch=47/11,parts=[];let from=0,length=data.length;for(let i=0;i<data.length;i+=28){
if(data[i+21]!==owner)continue;const part=data[i+23],seam=key===beam&&Math.abs(part-2.27)<.001;if(key===beam&&!seam&&Math.abs(part-2.34)>.001)continue;const [x,
z]=local(data[i+12],data[i+14]);if(z<-2)continue;parts.push(data.subarray(from,i));const row=data.subarray(i,i+28);const shift=d=>{const mv=new Float32Array(row);
mv[12]+=frame[0]*d;mv[14]+=frame[2]*d;parts.push(mv);};if(key===support){parts.push(row);if(x<23.5-pitch/2){shift(pitch/2);length+=28;}}else if(seam){if(x<23.5-
pitch/2)shift(pitch/2);else length-=28;}else {shift(-pitch/2);if(x>23.5-pitch){shift(pitch/2);length+=28;}}
from=i+28;}
if(!from)return null;parts.push(data.subarray(from));const fitted=new Float32Array(length);let off=0;for(const part of parts){fitted.set(part,off);off+=part.length;
}
return {geometry,data:fitted,spatial:Y.Visibility.prepare(fitted,geometry),count:length/28};}
function fit(key,data,spatial,geometry){if(!handles(key))return null;if(isRoof(key))return fitSouthRoof(key,data,geometry);const rows=[];let changed=false;for(
let i=0;i<data.length;i+=28){const row=data.subarray(i,i+28);if(row[21]!==owner){rows.push(row);continue;}
changed=true;if(key!==body)continue;const width=Math.hypot(row[0],row[2]),depth=Math.hypot(row[8],row[10]);for(const [left,right,retreat]of [[-width/2,-
halfWidth,0],[-halfWidth,halfWidth,.95],[halfWidth,width/2,0]]){const part=new Float32Array(row);for(let j=0;j<3;j++){part[12+j]+=row[j]*(left+right)/(2*width)-
row[8+j]*retreat/(2*depth);part[j]*=(right-left)/width;part[8+j]*=(depth-retreat)/depth;}
rows.push(part);}}
if(!changed)return null;const out=new Float32Array(rows.length*28);rows.forEach((r,i)=>out.set(r,i*28));return {geometry,data:out,spatial:Y.Visibility.prepare(
out,geometry),count:rows.length};}
const apronKey='yingjie-front-apron',levelEnd=17.25,taperEnd=21.25,road=()=>Y.CAMPUS.features.find(f=>f.properties.pickId===755);function approachApron(){const g=
new G.Geometry(),h=.315,ground=.02;g.quad(world(-apronHalf,h,apronEnd),world(-apronHalf,ground,southEdge),world(apronHalf,ground,southEdge),world(apronHalf,h,
apronEnd));for(const x of [-apronHalf,apronHalf]){const side=[world(x,-.09,apronEnd),world(x,-.09,southEdge),world(x,ground,southEdge),world(x,h,apronEnd)];if(x>
0)side.reverse();g.quad(...side);}
return g;}
function footpathSoil(){const f=road(),[[x0,z0],[x1,z1]]=f.geometry.coordinates.map(p=>local(...p)),slope=(x1-x0)/(z1-z0),half=f.properties.width*Math.hypot(1,
slope)/2;const edge=(z,side)=>{const [x,,v]=world(x0+slope*(z-z0)+side*half,0,z);return [x,v];};const ring=[edge(southEdge,-1),edge(southEdge,1),edge(taperEnd,1),
edge(taperEnd,-1)];return {bounds:[0,1].map(k=>Math.min(...ring.map(p=>p[k]))).concat([0,1].map(k=>Math.max(...ring.map(p=>p[k])))),cutPolygons:[ring]};}
function fitFootpath(src,clip){const f=road(),native=Float32Array.from(G.ribbon(f.geometry.coordinates,f.properties.width,.12).v);const boundaries=[southEdge,
levelEnd,taperEnd].map(z=>[-apronHalf,apronHalf].map(x=>{const [u,,v]=world(x,0,z);return [u,v];}));const chunks=[];let from=0;for(let i=0;i<src.length;i+=24){
if(src[i]!==native[0]||![0,24].some(j=>[0,2,8,10,16,18].every(k=>src[i+k]===native[j+k])))continue;const tri=[0,8,16].map(k=>Array.from(src.subarray(i+k,i+k+8))),
edited=[];for(let j=0;j<boundaries.length;j++){let part=clip(tri,...boundaries[j]);if(j+1<boundaries.length&&part.length)part=clip(part,boundaries[j+1][1],
boundaries[j+1][0]);for(let n=2;n<part.length;n++){const pts=[part[0],part[n-1],part[n]].map(p=>{const r=p.slice();r[1]=.02+.10*Math.max(0,Math.min(1,(local(p[0],
p[2])[1]-levelEnd)/(taperEnd-levelEnd)));return r;});const xyz=pts.map(p=>p.slice(0,3)),normal=M.norm(M.cross(M.sub(xyz[1],xyz[0]),M.sub(xyz[2],xyz[0])));for(
const p of pts){p.splice(3,3,...normal);edited.push(...p);}}}
chunks.push(src.subarray(from,i),edited);from=i+24;}
if(!from)return src;chunks.push(src.subarray(from));const out=new Float32Array(chunks.reduce((n,c)=>n+c.length,0));let off=0;for(const c of chunks){out.set(c,
off);off+=c.length;}return out;}
function gradeApron(surface,height,anchor){const v=surface.v;for(let i=0;i<v.length;i+=24){for(const j of [i,i+8,i+16]){const x=v[j],z=v[j+2];v[j+1]+=Math.min(1,
Math.max(0,(southEdge-local(x,z)[1])/(southEdge-apronEnd)))*(anchor-height(x,z));}
const a=v.subarray(i,i+3),b=v.subarray(i+8,i+11),c=v.subarray(i+16,i+19),n=M.norm(M.cross(M.sub(b,a),M.sub(c,a)));for(const j of [i,i+8,i+16])v.set(n,j+3);}
return surface;}
function emit(engine){const geom=()=>new G.Geometry(),glass=geom(),doors=geom(),joints=geom(),rails=geom(),trim=geom(),reveal=geom();const face=(g,l,r,b,t,z)=>g.quad(
[l,b,z],[r,b,z],[r,t,z],[l,t,z]),left=-halfWidth,right=halfWidth,outer=.14;face(glass,left,right,head,top,outer);for(let i=1;i<8;i++){const x=left+i*(right-left)/
8;face(joints,x-.012,x+.012,head,top,outer+.007);}
for(const y of [4.52,5.62])face(joints,left,right,y-.012,y+.012,outer+.007);face(trim,left,right,head-.13,head,outer+.016);reveal.quad([left,head-.13,outer],[
left,head-.13,door],[right,head-.13,door],[right,head-.13,outer]);reveal.quad([left,floor,door],[left,floor,.047],[right,floor,.047],[right,floor,door]);for(
const [x,normal]of [[left,1],[right,-1]]){const corners=[[x,floor,outer],[x,floor,door],[x,head-.13,door],[x,head-.13,outer]];if(normal<0)corners.reverse();
reveal.quad(...corners);}
const railTop=2.59;face(doors,left,right,floor,head-.13,door);for(let i=0;i<=12;i++){const x=left+i*(right-left)/12,main=i%4===0,w=main?.095:.046;face(rails,
Math.max(left,x-w/2),Math.min(right,x+w/2),floor,main?head-.13:railTop,door+.035);}
face(rails,left,right,railTop-.10,railTop+.07,door+.042);face(rails,left,right,floor,floor+.055,door+.036);for(let i=0;i<3;i++){const x=left+(i+.5)*(right-left)/
3;face(trim,x-.10,x+.10,railTop-.033,railTop+.025,door+.057);}
engine.add(apronKey,approachApron(),M.identity(),'#c8cabe',[7,owner,0,0]);for(const [key,g,c,mat]of [['mirror',glass,'#39606d',28],['doors',doors,'#49636a',28],
['joints',joints,'#334549',29],['frames',rails,'#465256',29],['trim',trim,'#bcc5c3',29],['recess',reveal,'#a0a29a',24]])
engine.add('yingjie-front-'+key,g,frame,c,[mat,owner,0,0]);}
Y.YingjieEntranceFront={handles,fit,emit,walkArea,apronKey,gradeApron,fitFootpath,footpathSoil};}
// 19. YingjiePlazaGround
{const owner=184,field='yingjie-plaza-flags',centre='yingjie-plaza-diamond',inlay='yingjie-plaza-inlay';const handles=key=>key===field||key===centre||key===
inlay;const yaw=Math.atan2(.0507,.9987),axis=M.transform([322.7987,0,287.6693],[1,1,1],yaw);const world=(u,v)=>[axis[12]+axis[0]*u+axis[8]*v,axis[14]+axis[2]*u+
axis[10]*v];const rows=[[16,-11.1,2],[21.25,-11.1,2],[27.3,-10.4,2.2],[34.8,-17,9],[35.5,-20,13],[46,-20,13],[47.2,-16.3,9],[50,-13,5.8],[54,-10.2,3.6],[62.2,-
10.2,3.6]];const sections=rows.slice(1).map(([v,l,r],i)=>{const [st,w,e]=rows[i];return [world(w,st),world(e,st),world(r,v),world(l,v)];});const cut=rings=>{
const pts=rings.flat(),xs=pts.map(p=>p[0]),zs=pts.map(p=>p[1]);return {bounds:[Math.min(...xs),Math.min(...zs),Math.max(...xs),Math.max(...zs)],cutPolygons:
rings};};const soilCut=cut(sections);let controls;function mapped(){if(controls)return controls;const feature=id=>Y.CAMPUS.features.find(f=>f.properties.pickId===
id),diamond=feature(743).geometry.coordinates[0].slice(0,-1);const ribbons=[754,755].map(id=>{const f=feature(id),v=Float32Array.from(G.ribbon(f.geometry.coordinates,
f.properties.width,.12).v);return [40,16,8,0].map(i=>[v[i],v[i+2]]);});const diamondCut=cut([diamond.slice().reverse()]),[l,n,r,s]=diamondCut.bounds,mg=.02;
controls={diamond,diamondCut,original:cut([[[l-mg,n-mg],[r+mg,n-mg],[r+mg,s+mg],[l-mg,s+mg]]]),paths:cut(ribbons)};return controls;}
function trim(key,v,excavate){if(key==='campus-land-pond-ground-cut-2')return excavate(v,soilCut);if(key.startsWith('road-plazas'))return excavate(v,mapped().original);
if(!handles(key))return v;const {diamondCut,paths}=mapped();return excavate(key===field?excavate(v,diamondCut):v,paths);}
const middle=(a,b)=>a.map((v,i)=>(v+b[i])/2);const levels=[[16,.02],[17.25,.02],[21.25,.12],[30.55,.12],[31.50,.10],[49,.10],[49.96,.12],[62.2,.12]];const station=
p=>(p[0]-axis[12])*axis[8]+(p[1]-axis[14])*axis[10];function split(ring,end){const before=[],after=[];let a=ring[ring.length-1],da=station(a)-end;for(const b of ring){
const db=station(b)-end;if(da*db<0){const t=da/(da-db),j=a.map((x,i)=>x+t*(b[i]-x));before.push(j);after.push(j);}if(db<=0)before.push(b);if(db>=0)after.push(b);
a=b;da=db;}
return [before,after];}
function face(g,ring){for(let i=1;i<levels.length&&ring.length>=3;i++){const [st,lo]=levels[i-1],[end,hi]=levels[i],[part,rest]=i===levels.length-1?[ring,[]]:
split(ring,end);if(part.length>=3){const pts=part.map(([x,z])=>[x,lo+(hi-lo)*(station([x,z])-st)/(end-st),z]);for(let j=2;j<pts.length;j++)g.tri(pts[0],pts[j-1],
pts[j]);}
ring=rest;}}
function emit(engine){const flags=new G.Geometry(),stone=new G.Geometry(),bands=new G.Geometry();for(const [a,b,c,d]of sections)face(flags,[a,d,c,b]);const {
diamond}=mapped(),orig=middle(middle(diamond[0],diamond[2]),middle(diamond[1],diamond[3]));const shrink=(poly,f)=>poly.map(p=>p.map((x,i)=>orig[i]+f*(x-orig[i]))),
inner=shrink(diamond,.973),square=inner.map((p,i)=>middle(p,inner[(i+1)%4])),panel=shrink(square,.969);for(let i=0;i<4;i++){const j=(i+1)%4,k=(i+3)%4;face(bands,
[diamond[i],diamond[j],inner[j],inner[i]]);face(stone,[square[k],inner[i],square[i]]);face(bands,[square[i],square[j],panel[j],panel[i]]);}
face(stone,panel);for(const [key,g,col]of [[field,flags,'#c6b9ab'],[centre,stone,'#bba497'],[inlay,bands,'#8f827c']])engine.add(key,g,M.identity(),col,[7,owner,
0,0]);}
Y.YingjiePlazaGround={emit,handles,trim};}
// 20. SoutheastGateShelters
{const owner=766,roofKey='southeast33-blue-canopy',endKey='gate766-east-arched-end';const half=2.90,depth=2.60,eave=2.99,rise=.79,sill=2.72,radius=(half*half+
rise*rise)/(2*rise),circleY=eave+rise-radius;const segments=40,arcY=x=>circleY+Math.sqrt(radius*radius-x*x),xs=Array.from({length:segments+1},(_,i)=>half*(2*i/
segments-1));const sharedColours={box:M.color('#a3b4af'),cyl8_1:M.color('#c1ccc5')};const box=(g,x,y,z,w,h,d,cb=true)=>K.quadBox(g,x-w/2,x+w/2,y-h/2,y+h/2,z-d/2,
z+d/2,cb);function curved(g,front,back,topOff,thickness,topVis=true){const sec=x=>{const h=arcY(x)+topOff;return [[x,h,back],[x,h,front],[x,h-thickness,front],[
x,h-thickness,back]];};let left=sec(xs[0]);g.quad(...left.slice().reverse());for(const x of xs.slice(1)){const right=sec(x);for(const k of topVis?[0,2]:[2]){
const nrm=p=>{const nx=p[0]/radius,ny=(arcY(p[0])-circleY)/radius;return k===0?[nx,ny,0]:[-nx,-ny,0];},nl=nrm(left[k]),nr=nrm(right[k]);g.tri(left[k],left[k+1],
right[k+1],undefined,[nl,nl,nr]);g.tri(left[k],right[k+1],right[k],undefined,[nl,nr,nr]);}
g.quad(left[1],left[2],right[2],right[1]);g.quad(left[3],left[0],right[0],right[3]);left=right;}
g.quad(...left);}
function roof(){const g=new G.Geometry();curved(g,depth,-depth,0,.034);return g;}
function endPanel(){const g=new G.Geometry(),z=depth+.011,inside=z-.035,ridge=eave+rise,spacing=.0275,positive=xs.slice(segments/2),heights=positive.map(arcY);
const levels=new Set([sill,...heights]);for(let h=sill+spacing/2;h<ridge;h+=spacing/2)levels.add(h);const frontAt=h=>z+.0015*(1-Math.cos((h-sill)*Math.PI*2/
spacing))/2;const widthAt=h=>{if(h<=eave)return half;const i=heights.findIndex(y=>y<=h);if(i<=0)return 0;return positive[i-1]+(positive[i]-positive[i-1])*(
heights[i-1]-h)/(heights[i-1]-heights[i]);};let prev;for(const h of [...levels].sort((a,b)=>a-b)){const w=widthAt(h),z0=frontAt(h),row=[[-w,h,z0],[w,h,z0],[w,h,
inside],[-w,h,inside]];if(prev){for(const k of [0,1,3]){const n=(k+1)%4;g.tri(prev[k],prev[n],row[n]);if(w||k%2)g.tri(prev[k],row[n],row[k]);}}else g.quad(...
row.slice().reverse());prev=row;}
const centre=[0,sill,inside],back=xs.map(x=>[x,arcY(x),inside]);g.tri(centre,[-half,sill,inside],back[0]);for(let i=1;i<back.length;i++)g.tri(centre,back[i-1],
back[i]);g.tri(centre,back[back.length-1],[half,sill,inside]);return g;}
function framing(){const g=new G.Geometry();for(const st of [-2.42,0,2.42]){curved(g,st+.045,st-.045,-.034,.076,false);for(const x of [-2.82,2.82]){const bot=-
.11,top=arcY(x)-.09;box(g,x,(top+bot)/2,st,.105,top-bot,.105,false);}}
for(const side of [-1,1])box(g,side*2.82,eave-.11,0,.105,.145,depth*2);for(const x of [-1.46,0,1.46])box(g,x,arcY(x)-.067,0,.05,.065,4.84);box(g,0,eave-.17,-
2.42,5.64,.095,.09);return g;}
function trim(){const g=new G.Geometry();for(const front of [-depth,depth])curved(g,front+.025,front-.025,.015,.052);box(g,0,sill,depth+.023,2*half+.035,.054,
.064);for(const x of [-half,-half/2,0,half/2,half]){const top=arcY(x),w=Math.abs(x)===half?.055:.066;box(g,x,(sill+top)/2,depth+.030,w,top-sill,.046);}
for(const x of [-2.82,2.82])for(const z of [-2.42,0,2.42]){box(g,x,.017,z,.21,.045,.21);box(g,x,.094,z,.128,.13,.128,false);}
return g;}
const handles=key=>key===roofKey||key===endKey||key==='box'||key==='cyl8_1';function fit(key,rows,bounds,geometry){if(key===roofKey||key===endKey){const updated=
key===roofKey?roof():endPanel(),data=rows.slice(),colour=M.color(key===roofKey?'#258fa5':'#24879d');for(let i=0;i<data.length;i+=28)data.set(colour,i+16);return {
data,geometry:updated,spatial:Y.Visibility.prepare(data,updated),count:data.length/28};}
const colour=sharedColours[key];if(!colour)return null;const removed=[];for(let i=0;i<rows.length;i+=28)if(rows[i+21]===owner&&rows[i+20]===29&&colour.every((v,
j)=>Math.abs(rows[i+16+j]-v)<1e-6))removed.push(i/28);return K.filterRows(rows,bounds,removed,geometry);}
function emit(engine){const f=Y.CAMPUS.features.find(f=>f.properties.pickId===owner),[x,z]=f.geometry.coordinates,frame=framing(),caps=trim();for(const shift of [
-8.2,8.2]){const m=M.transform([x,.12,z-shift],[1,1,1],Math.PI/2),meta=[29,owner,0,0];engine.add('gate766-shelter-frame',frame,m,'#889c9e',meta);engine.add(
'gate766-shelter-trim',caps,m,'#c6cecc',meta);}}
Y.SoutheastGateShelters={handles,fit,emit};}
// 21. SouthGateFrontagePaving
{const prefix='site-walk-south-frontage-',origin=[164.069,740.678],yaw=Math.atan2(7.606,222.494),co=Math.cos(yaw),si=Math.sin(yaw);const world=(u,v)=>[origin[0]+
co*u+si*v,origin[1]-si*u+co*v],local=(x,z)=>[(x-origin[0])*co-(z-origin[1])*si,(x-origin[0])*si+(z-origin[1])*co];const stationSteps={count:11,run:.34,rise:.14,
start:1,top:.45},toe=stationSteps.start+stationSteps.count*stationSteps.run,toeHeight=stationSteps.top-stationSteps.count*stationSteps.rise;const outerJoint=
2.405,halfOpening=1.62,transition=3.3,[treeU,treeV]=local(161,745),halfPit=1.10,door=-9.05,sidewalk=9.50,lip=12.70,north=-8.40,wing=.64;const throat=[-45.65,-
30.95],court=[-53.45,-23.20],mouth=[-48.10,-30.75];const materials={concrete:['#a3a19a',21],concreteWarm:['#a6a29b',21],concreteCool:['#a0a09c',21],joint:[
'#787972',15],sidewalk:['#afa99f',55],kerb:['#b8b4a8',21],street:['#5f6262',15],station:['#a9a49b',55],bed:['#716b59',0]};const ring=(a,b,c,d)=>[world(a,c),
world(b,c),world(b,d),world(a,d)];const cuts=[[...throat,north,wing],[...court,wing,lip]].map(([a,b,c,d])=>{const pts=ring(a,b,c,d),xs=pts.map(p=>p[0]),zs=pts.map(
p=>p[1]);return {bounds:[Math.min(...xs),Math.min(...zs),Math.max(...xs),Math.max(...zs)],cutPolygons:[pts]};});const influence=u=>Math.max(0,Math.min(1,(
transition-Math.abs(u-door))/(transition-halfOpening)));function emit(engine){const meshes=Object.fromEntries(Object.keys(materials).map(k=>[k,new G.Geometry()])),
underToe=toe-.05;function stationDepth(u,v){const st=[1.35,outerJoint,3.8,5.3],inn=[1.35,underToe,toe,5.3];for(let i=1;i<st.length;i++){if(v<st[i-1]||v>st[i])continue;
return v+influence(u)*(inn[i-1]+(v-st[i-1])/(st[i]-st[i-1])*(inn[i]-inn[i-1])-v);}
return v;}
function tile(key,a,b,c,d,y){const corners=[[a,c],[b,c],[b,d],[a,d]];if(key==='station'||key==='bed')for(const p of corners)p[1]=stationDepth(p[0],p[1]);const xyz=
corners.map(([u,v])=>{const [x,z]=world(u,v);return [x,typeof y==='function'?y(u,v):y,z];}),uv=corners.map(([u,v])=>[u*.82,v*.58]);for(const [i,j,k]of [[0,3,2],
[0,2,1]])meshes[key].tri(xyz[i],xyz[j],xyz[k],[uv[i],uv[j],uv[k]]);}
const lines=(a,b,step,off)=>{const out=[a];for(let n=Math.ceil((a-off)/step);off+n*step<b-1e-5;n++){const t=off+n*step;if(t>a+1e-5)out.push(t);}out.push(b);
return out;};function jointed(a,b,c,d){const us=lines(a,b,3.82,-39.7),vs=lines(c,d,3.05,1.44),elev=(u,v)=>v<sidewalk?.12:.12-.023*(v-sidewalk)/(lip-sidewalk);
for(let i=1;i<us.length;i++)for(let j=1;j<vs.length;j++){const l=us[i-1],r=us[i],t=vs[j-1],s=vs[j],joint=.011,n=Math.round((r+39.7)/3.82)*17+Math.round((s-1.44)/
3.05)*7;const shade=['concrete','concreteWarm','concrete','concreteCool'][((n%4)+4)%4];tile(shade,l+joint,r-joint,t+joint,s-joint,elev);tile('joint',l,r,t,t+
joint,elev);tile('joint',l,r,s-joint,s,elev);tile('joint',l,l+joint,t+joint,s-joint,elev);tile('joint',r-joint,r,t+joint,s-joint,elev);}}
jointed(...throat,north,wing);jointed(...court,wing,sidewalk);jointed(...mouth,sidewalk,lip);const limits=[-83,47],width=.24;for(const [a,b]of [[limits[0],mouth[
0]],[mouth[1],limits[1]]]){const rise=u=>.097+.078*Math.min(1,Math.abs(u-(b===mouth[0]?b:a))/1.5),xs=lines(a,b,1.5,a);for(let i=1;i<xs.length;i++){const l=xs[i-
1],r=xs[i];tile('sidewalk',l,r,sidewalk,lip-width,(u,v)=>.12+(rise(u)-.12)*(v-sidewalk)/(lip-width-sidewalk));tile('kerb',l,r,lip-width,lip-.025,rise);tile(
'kerb',l,r,lip-.025,lip,(u,v)=>rise(u)+(.097-rise(u))*(v-lip+.025)/.025);}}
tile('street',...limits,lip,22.42,.097);tile('sidewalk',court[1],-17.7,wing,sidewalk,.12);const xs=[-17.7,-16,-14,-12.4,door-halfOpening,door,door+halfOpening,-
5.7,-4,-2,0,2.6,treeU-halfPit,treeU+halfPit].sort((a,b)=>a-b);const zs=[.06,1.35,outerJoint,3.8,5.3,7.2,8.55,sidewalk,treeV-halfPit,treeV+halfPit].sort((a,b)=>a-
b);for(let i=1;i<xs.length;i++)for(let j=1;j<zs.length;j++){const a=xs[i-1],b=xs[i],c=zs[j-1],d=zs[j];if(d<=outerJoint&&a>=door-halfOpening&&b<=door+halfOpening)continue;
const planted=d<=1.35&&((a>=-14&&b<=door-halfOpening)||(a>=door+halfOpening&&b<=-4)),treePit=a>=treeU-halfPit&&b<=treeU+halfPit&&c>=treeV-halfPit&&d<=treeV+
halfPit;tile(planted||treePit?'bed':'station',a,b,c,d,.12);}
for(const [key,[colour,mat]]of Object.entries(materials))engine.add(prefix+key,meshes[key],M.identity(),colour,[mat,0,0,0]);}
function grade(key,surface,objectHeight){if(key!==prefix+'station'&&key!==prefix+'bed')return null;const v=surface.v,clamp=t=>Math.max(0,Math.min(1,t));for(let i=
0;i<v.length;i+=8){const x=v[i],z=v[i+2],[u,d]=local(x,z),across=clamp((u+17.7)/4)*clamp((2.6-u)/4);const pitEdge=treeU-halfPit,amount=clamp((pitEdge-u)/(
pitEdge-door-halfOpening));const outerReach=clamp((sidewalk-d)/(sidewalk-outerJoint)),reach=clamp((sidewalk-d)/(sidewalk-toe));const stairBase=objectHeight(137,
x,z)+toeHeight,recess=.08*clamp(3-Math.abs(u-door));const outer=Math.max(0,objectHeight(137,x,z)+.006-v[i+1])*outerReach,inner=Math.max(-recess,stairBase+.006-v[
i+1])*reach;v[i+1]+=(outer+(inner-outer)*amount)*across;}
K.recomputeNormals(v);return surface;}
Y.SouthGateFrontagePaving={cuts,emit,grade,stationSteps};}
// 22. SouthGateRoundel
{function outline(start,curves){const pts=[start];for(const [ax,ay,bx,by,x,y]of curves){const [px,py]=pts[pts.length-1];for(let i=1;i<=6;i++){const t=i/6,s=1-t;
pts.push([s*s*s*px+3*s*s*t*ax+3*s*t*t*bx+t*t*t*x,s*s*s*py+3*s*s*t*ay+3*s*t*t*by+t*t*t*y]);}}
return pts;}
function medallion(){const g=new G.Geometry(),upper=outline([-23,75],[[-23,84,-7,85,-7,75],[-7,60,-7,36,-7,26],[-7,20,-9,19,-15,17],[-35,12,-54,-6,-68,-26],[-74,
-36,-87,-26,-80,-17],[-64,7,-43,24,-23,31],[-23,37,-23,43,-23,48],[-40,44,-52,35,-65,25],[-74,17,-83,30,-73,38],[-57,51,-39,61,-23,64],[-23,67,-23,71,-23,75]]);
const half=outline([0,15],[[5,15,8,12,8,8],[8,6,8,4,8,2],[31,-2,51,-28,61,-51],[67,-62,52,-67,48,-58],[38,-37,23,-19,8,-14],[8,-18,8,-24,8,-27],[8,-30,11,-31,14,
-33],[26,-40,33,-57,36,-69],[39,-80,24,-83,21,-73],[15,-53,7,-44,0,-44]]);const reflect=([x,y])=>[-x,y],lower=half.concat(half.slice(0,-1).reverse().map(reflect)),
scale=.28/147,at=([x,y],z)=>[x*scale,y*scale,z];for(const ring of [upper,upper.map(reflect),lower]){for(const t of Y.Footprints.capTriangles([ring]))g.tri(at(t[
2],.008),at(t[1],.008),at(t[0],.008));const cw=Y.Footprints.area(ring)<0;for(let i=1;i<ring.length;i++){const a=cw?ring[i]:ring[i-1],b=cw?ring[i-1]:ring[i];g.quad(
at(a,0),at(b,0),at(b,.008),at(a,.008));}}
for(let i=0;i<64;i++){const p=(k,r)=>[r*Math.cos(2*Math.PI*k/64),r*Math.sin(2*Math.PI*k/64),.004];g.quad(p(i,.196),p(i+1,.196),p(i+1,.191),p(i,.191));}
return g;}
function emit(engine){const g=medallion();for(const s of [-1,1])engine.add('south-gate-fascia-emblem',g,M.transform([125.591+s*5.5,6.02,734.348],[1,1,1],0),
'#af975f',[29,760,0,0]);}
Y.SouthGateRoundel={emit};}
// 23. SouthGateStationEaves
{const owner=137,yaw=Math.atan2(7.606,222.494),u=-9.05,origin=[164.069+u*Math.cos(yaw),0,740.678-u*Math.sin(yaw)];const roof=(x,z)=>{const t=(z+.45)/1.5;return 4.22-
.37*t+.38*Math.pow(x/2.35,6)*t*t*t;};const frontKey='042-west-annex-facade-18-box',panes=[-14.4,-4.8],co=Math.cos(yaw),si=Math.sin(yaw);function fitWindowBars(
key,rows,spatial,geometry){if(key!==frontKey)return null;const rm=[];for(let i=0;i<rows.length;i+=28){const dx=rows[i+12]-origin[0],dz=rows[i+14]-origin[2],
along=dx*co-dz*si+u,depth=dx*si+dz*co;if(rows[i+21]===owner&&rows[i+20]===24&&Math.abs(depth+.235)<.002&&Math.abs(Math.hypot(rows[i+8],rows[i+10])-.055)<.002&&
panes.some(x=>Math.abs(x-along)<.65))rm.push(i/28);}
return K.filterRows(rows,spatial,rm,geometry);}
function emitWindows(engine){const strips=[],bar=(x1,y1,x2,y2,w=2)=>{const t=w/2;strips.push([Math.min(x1,x2)-t,Math.min(y1,y2)-t,Math.max(x1,x2)+t,Math.max(y1,
y2)+t]);};const line=(pts,w)=>{for(let j=1;j<pts.length;j++)bar(...pts[j-1],...pts[j],w);};const split=133,cx=190,cy=130;bar(split,0,split,260,6);for(const sign of [
-1,1]){const yy=d=>cy+sign*d;bar(split,yy(75),240,yy(75),6);line([[split,yy(102)],[149,yy(102)],[149,yy(112)],[228,yy(112)],[228,yy(93)],[149,yy(93)],[149,yy(
102)]]);bar(228,yy(102),240,yy(102));bar(165,yy(112),165,yy(130));bar(214,yy(93),214,yy(75));bar(split,yy(59),240,yy(59));bar(cx,yy(75),cx,yy(14));for(const sx of [
-1,1]){const xx=d=>cx+sx*d;line([[xx(14),yy(75)],[xx(14),yy(42)],[xx(29),yy(42)],[xx(29),cy]]);line([[xx(29),yy(42)],[xx(29),yy(30)],[sx<0?split:240,yy(30)]]);}
}
bar(split,cy,cx-14,cy);bar(cx+14,cy,240,cy);for(const sy of [-1,1]){const yy=d=>cy+sy*d;bar(cx-7,yy(14),cx+7,yy(14));for(const sx of [-1,1]){const xx=d=>cx+sx*d;
bar(xx(7),yy(14),xx(7),yy(4));bar(xx(4),yy(7),xx(14),yy(7));bar(xx(14),yy(7),xx(14),cy);}}
line([[0,240],[98,240],[98,20],[0,20]]);line([[0,218],[76,218],[76,42],[0,42]]);line([[0,196],[54,196],[54,64],[0,64]]);line([[0,170],[31,170],[31,90],[0,90]]);
for(const x of [32,78])bar(x,240,x,260);bar(53,218,53,240);bar(25,196,25,218);bar(16,170,16,196);bar(98,216,split,216);bar(76,184,98,184);bar(54,152,76,152);bar(
31,119,54,119);bar(54,92,76,92);bar(76,66,98,66);bar(98,40,split,40);bar(66,20,66,0);bar(44,42,44,20);const bounded=strips.map(([a,b,c,d])=>[Math.max(a,0),Math.max(
b,0),Math.min(c,240),Math.min(d,260)]);const coords=(a,b)=>[...new Set(bounded.flatMap(r=>[r[a],r[b]]))].sort((x,y)=>x-y),xs=coords(0,2),ys=coords(1,3);const filled=
ys.slice(1).map((top,j)=>xs.slice(1).map((right,i)=>bounded.some(([a,b,c,d])=>a<right&&c>xs[i]&&b<top&&d>ys[j])));const g=new G.Geometry(),back=-.256,front=-.21;
for(const [s,centre]of panes.entries()){const side=s===0?1:-1,point=(x,y,z)=>[centre-u+side*(x/240-.5)*1.884,.5+y*2.5/260,z],quad=(a,b,c,d)=>s===0?g.quad(a,b,c,
d):g.quad(d,c,b,a);const spans=(len,solid,draw)=>{for(let i=0;i<len;i++){if(!solid(i))continue;const st=i;while(i+1<len&&solid(i+1))i++;draw(st,i+1);}};const open=
new Map();for(let j=0;j<=filled.length;j++){const row=filled[j]||[],next=new Set();spans(row.length,i=>row[i],(a,b)=>{const id=a+':'+b;next.add(id);if(!open.has(
id))open.set(id,{a,b,start:j});});for(const [id,{a,b,start}]of open){if(next.has(id))continue;const l=xs[a],r=xs[b],lo=ys[start],hi=ys[j];quad(point(l,lo,front),
point(r,lo,front),point(r,hi,front),point(l,hi,front));open.delete (id);}
for(const sign of [-1,1]){const lower=i=>Boolean(filled[j-1]?.[i]),upper=i=>Boolean(row[i]);spans(xs.length-1,i=>sign<0?upper(i)&&!lower(i):lower(i)&&!upper(i),
(a,b)=>{const l=xs[a],r=xs[b],y=ys[j];if(sign<0)quad(point(l,y,back),point(r,y,back),point(r,y,front),point(l,y,front));else quad(point(l,y,front),point(r,y,
front),point(r,y,back),point(l,y,back));});}}
for(let i=0;i<xs.length;i++)for(const sign of [-1,1]){const left=j=>Boolean(filled[j][i-1]),right=j=>Boolean(filled[j][i]);spans(ys.length-1,j=>sign<0?right(j)&&
!left(j):left(j)&&!right(j),(a,b)=>{const x=xs[i],lo=ys[a],hi=ys[b];if(sign<0)quad(point(x,lo,back),point(x,lo,front),point(x,hi,front),point(x,hi,back));else quad(
point(x,lo,front),point(x,lo,back),point(x,hi,back),point(x,hi,front));});}}
engine.add('south-gate-station-window-lattice',g,M.transform(origin,[1,1,1],yaw),'#9b3b2d',[24,owner,0,0]);}
const entryBoxes='042-annex-south-entry-box',retiredCheeks=new Set(['042-annex-south-entry-042-step-cheek--1','042-annex-south-entry-042-step-cheek-1']);
function fitEntryStairs(key,rows,spatial,geometry){if(key!==entryBoxes&&key!==frontKey&&!retiredCheeks.has(key))return null;let datum;if(key===frontKey)for(let i=
0;i<rows.length;i+=28){if(rows[i+21]!==owner||rows[i+20]!==5||Math.abs(rows[i+5]-2.53)>.003)continue;const dx=rows[i+12]-origin[0],dz=rows[i+14]-origin[2];if(
Math.abs(dx*co-dz*si)<.003&&Math.abs(dx*si+dz*co+.95)<.003){datum=rows[i+13]-1.765;break;}}
const rm=[];for(let i=0;i<rows.length;i+=28){let rem=rows[i+21]===owner&&retiredCheeks.has(key);if(rows[i+21]===owner&&key===frontKey){const dx=rows[i+12]-
origin[0],dz=rows[i+14]-origin[2],z=dx*si+dz*co,depth=Math.hypot(rows[i+8],rows[i+10]),h=rows[i+5];rem=Math.abs(rows[i+13]+h/2-datum-.45)<.003&&Math.abs(dx*co-
dz*si)<.003&&Math.abs(Math.hypot(rows[i],rows[i+2])-2.5)<.003&&((Math.abs(z+.045)<.003&&Math.abs(depth-.09)<.003&&Math.abs(h-.45)<.003)||(Math.abs(z+.475)<.003&&
Math.abs(depth-.95)<.003&&Math.abs(h-.10)<.003));}
if(rows[i+21]===owner&&key===entryBoxes){const dx=rows[i+12]-origin[0],dz=rows[i+14]-origin[2],x=dx*co-dz*si,z=dx*si+dz*co,k=Math.round((2.15-z)/.5);rem=Math.abs(
x)<.003&&k>=0&&k<3&&Math.abs(z-(2.15-k*.5))<.003&&Math.abs(rows[i+5]-.15*(k+1))<.003&&Math.abs(Math.hypot(rows[i],rows[i+2])-2.65)<.003&&Math.abs(Math.hypot(
rows[i+8],rows[i+10])-.51)<.003;}
if(rem)rm.push(i/28);}
return K.filterRows(rows,spatial,rm,geometry);}
function emitEntryStairs(engine){const stair=new G.Geometry(),cheeks=new G.Geometry(),half=1.325,outer=1.64,platformHalf=1.55;const {start,top,count,run,rise}=Y.SouthGateFrontagePaving.stationSteps,
end=start+count*run,toe=top-count*rise,base=toe-.05,at=(x,y,z)=>[x,y,z];const bottom=(g,l,r,a,b)=>g.quad(at(l,base,a),at(r,base,a),at(r,base,b),at(l,base,b));
const side=(g,x,a,b,ya,yb)=>{const pts=[at(x,ya,a),at(x,yb,b),at(x,base,b),at(x,base,a)];g.quad(...(x<0?pts.reverse():pts));};const back=(g,l,r,h,z)=>g.quad(at(
l,base,z),at(l,h,z),at(r,h,z),at(r,base,z));for(let i=0;i<count;i++){const a=start+i*run,b=start+(i+1)*run,h=top-i*rise,low=top-(i+1)*rise;stair.quad(at(-half,h,
b),at(half,h,b),at(half,h,a),at(-half,h,a));stair.quad(at(-half,low,b),at(half,low,b),at(half,h,b),at(-half,h,b));stair.tri(at(half,h,a),at(half,h,b),at(half,
low,b));stair.tri(at(-half,h,a),at(-half,low,b),at(-half,h,b));}
bottom(stair,-half,half,start,end);stair.quad(at(-half,base,end),at(half,base,end),at(half,toe,end),at(-half,toe,end));for(const s of [-1,1]){const l=s<0?-outer:
half,r=s<0?-half:outer;cheeks.quad(at(l,toe,end),at(r,toe,end),at(r,top,start),at(l,top,start));side(cheeks,s*outer,start,end,top,toe);bottom(cheeks,l,r,start,
end);cheeks.quad(at(l,base,end),at(r,base,end),at(r,toe,end),at(l,toe,end));back(cheeks,s<0?-outer:platformHalf,s<0?-platformHalf:outer,top,start);}
const rear=-1.10;bottom(cheeks,-platformHalf,platformHalf,rear,start);for(const s of [-1,1])side(cheeks,s*platformHalf,rear,start,0,0);back(cheeks,-platformHalf,
platformHalf,0,rear);const frame=M.transform(origin,[1,1,1],yaw);engine.add('south-gate-station-stairs',stair,frame,'#b5bdae',[24,owner,0,0]);engine.add(
'south-gate-station-cheeks',cheeks,frame,'#c3c9ba',[24,owner,0,0]);const skirt=new G.Geometry(),west=-16-u,east=-u,below=-1.85,face=(x1,z1,x2,z2)=>skirt.quad(at(
x1,below,z1),at(x2,below,z2),at(x2,0,z2),at(x1,0,z1));face(west,0,-platformHalf,0);face(platformHalf,0,east,0);face(west,-8.5,west,0);face(east,-8.5,west,-8.5);
engine.add('south-gate-station-annex-base',skirt,frame,'#93938a',[18,owner,0,0]);}
function emit(engine){const rolls=new G.Geometry(),rims=new G.Geometry(),fascia=new G.Geometry(),tips=new G.Geometry(),edge=1.05;for(let i=0;i<40;i++){const a=-
2.35+4.7*i/40,b=-2.35+4.7*(i+1)/40,face=[a,b].map(x=>[x,roof(x,edge),edge]),lower=face.map(([x,y,z])=>[x,y-.12,z]);fascia.quad(lower[0],lower[1],face[1],face[0]);
fascia.quad([a,roof(a,edge)-.12,edge-.18],[b,roof(b,edge)-.12,edge-.18],lower[1],lower[0]);}
const segments=12;for(let i=0;i<40;i++){const x=-2.30+4.6*i/39,r=.048,y=roof(x,edge)+.023,ring=(k,rad,z)=>[x+rad*Math.cos(k*2*Math.PI/segments),y+rad*Math.sin(k*
2*Math.PI/segments),z];for(let k=0;k<segments;k++){const a=ring(k,r,edge+.035),b=ring(k+1,r,edge+.035),c=ring(k,r*.75,edge+.039),d=ring(k+1,r*.75,edge+.039);
rims.quad(a,b,d,c);rolls.tri([x,y,edge+.039],c,d);rolls.quad(b,a,ring(k,r,edge),ring(k+1,r,edge));}
for(let k=0;k<segments/2;k++){const a=ring(k,r,edge),b=ring(k+1,r,edge),back=p=>[p[0],p[1]+roof(x,edge-.33)-roof(x,edge),edge-.33];rolls.quad(b,a,back(a),back(b));
}}
for(const [z,width,drop]of [[1.005,4.57,.133],[.82,4.35,.201],[.64,4.16,.268]]){for(let i=0;i<32;i++){const a=-width/2+width*i/32,b=-width/2+width*(i+1)/32,seat=
x=>[x,roof(x,edge)-drop-.015,z-.10],p=seat(a),q=seat(b),up=([x,y,d])=>[x,y+.12,d],rear=([x,y,d])=>[x,y+.045,d-.24];fascia.quad(p,q,up(q),up(p));fascia.quad(rear(
p),rear(q),q,p);}
for(let i=0;i<27;i++){const x=(i/26-.5)*width,a=x-.033,b=x+.033,top=roof(x,edge)-drop+.015,l=[a,top,z],r=[b,top,z],bl=[a,top-.058,z],br=[b,top-.058,z],back=p=>[
p[0],p[1]+.040,z-.16];tips.quad(bl,br,r,l);fascia.quad(br,bl,back(bl),back(br));fascia.quad(bl,l,back(l),back(bl));fascia.quad(r,br,back(br),back(r));}}
const frame=M.transform(origin,[1,1,1],yaw);for(const [name,g,col,mat]of [['rolled-tile',rolls,'#77817e',2],['tile-rim',rims,'#afb2a7',2],['eave-timber',fascia,
'#9b382e',24],['rafter-ends',tips,'#375b4d',24]])
engine.add('south-gate-station-'+name,g,frame,col,[mat,owner,0,0]);}
Y.SouthGateStationEaves={emit,entryStairs:{handles:k=>k===entryBoxes||k===frontKey||retiredCheeks.has(k),fit:fitEntryStairs,emit:emitEntryStairs},windowLattice:
{handles:k=>k===frontKey,fit:fitWindowBars,emit:emitWindows}};}
// 24. WestSouthStreetApproaches
{const prefix='site-walk-west-south-street-';const finishes={asphalt:['#5f6262',15],walk:['#aaa69e',55],kerb:['#b5b1a5',21],portal:['#e2e3d8',40],median:[
'#929a76',0],paint:['#dbdbd0',10]};const roadKey='roads-pond-ground-cut-5',pathKey='footpaths-pond-ground-cut-6',cross=(a,b,p)=>(b[0]-a[0])*(p[1]-a[1])-(b[1]-a[
1])*(p[0]-a[0]);function cut(ring){const r=cross(ring[0],ring[1],ring[2])>0?ring:[...ring].reverse(),xs=r.map(p=>p[0]),zs=r.map(p=>p[1]);return {bounds:[Math.min(
...xs),Math.min(...zs),Math.max(...xs),Math.max(...zs)],cutPolygons:[r]};}
const west=[[-195,-479.755],[-153.894,-478.885],[-144.933,-478.740],[-124.003,-478.099],[-82.654,-477.535],[-68.464,-475.998],[-56.028,-474.649],[-31.256,-
471.950],[34.465,-464.469],[65.044,-461.360],[105,-457.945]];const sw=[[555,-407.273],[612.599,-399.690],[621.515,-398.896],[625.080,-398.528],[638.049,-397.435],
[663.509,-394.702],[678,-393.061],[757,-384.115],[780,-381.510]];const swOpposite=[[555,-432.21],[569.507,-430.427],[606.903,-425.841],[610.368,-425.362],[
622.182,-424.320],[626.412,-423.893],[649.985,-420.990],[678,-417.604],[757,-408.056],[780,-405.276]];const at=(line,s)=>{let i=1;while(i<line.length-1&&s>line[
i][0])i++;const [a,b]=[line[i-1],line[i]];return a[1]+(s-a[0])*(b[1]-a[1])/(b[0]-a[0]);};const yaw=Math.atan2(7.606,222.494),co=Math.cos(yaw),si=Math.sin(yaw),
southPoint=(u,v)=>[164.069+co*u+si*v,740.678-si*u+co*v];const southLocal=([x,z])=>[(x-164.069)*co-(z-740.678)*si,(x-164.069)*si+(z-740.678)*co];const haidian=[[
47,17.56],...[[221.426,756.045],[281.055,754.135],[390.543,752.958],[475.0,757.36]].map(southLocal)];const approachRibbon=id=>{const f=Y.CAMPUS.features.find(f=>
f.properties.pickId===id);return G.ribbon(f.geometry.coordinates,f.properties.width,.12).v;};const firstQuad=(v,i=0)=>[0,8,16,40].map(j=>[v[i+j],v[i+j+2]]);
function southJoin(){const v=approachRibbon(204),pts=[],off=p=>{const [u,d]=southLocal(p);return d-at(haidian,u)+8.06;};for(let i=0;i<v.length;i+=48){const quad=
firstQuad(v,i);for(const [a,b]of [[quad[0],quad[1]],[quad[3],quad[2]]]){const l=off(a),r=off(b);if(l*r<0)pts.push(a.map((x,k)=>x+(b[k]-x)*l/(l-r)));}}
return pts.sort((a,b)=>a[0]-b[0]);}
function geometry(){const surfaces=[];const add=(key,ring,h,uv,exclude=[])=>{let pieces=[ring];for(const m of exclude)pieces=pieces.flatMap(p=>Y.WestGateRoad.outside(
p,m));for(const poly of pieces)if(poly.length>=3)surfaces.push({key,poly,h,uv});};function strip(key,line,point,from,to,lo,hi,h,uv,extra=[],exclude=[]){const ss=
[...new Set([from,to,...line.map(p=>p[0]),...extra].filter(s=>s>=from&&s<=to))].sort((a,b)=>a-b);for(let i=1;i<ss.length;i++){const a=ss[i-1],b=ss[i],A=at(line,
a),B=at(line,b);add(key,[point(a,A+lo),point(b,B+lo),point(b,B+hi),point(a,A+hi)],h,uv,exclude);}}
const xz=(s,t)=>[t,s],westUV=([x,z])=>[z,x],southUV=p=>southLocal(p),lane=haidian.at(-1)[0],u0=225.57,[left,right]=southJoin(),bend=haidian[3][0];const middle=
southPoint(bend,at(haidian,bend)-8.06),outside=southPoint(bend,at(haidian,bend)-4.86),rim=u=>southPoint(u,at(haidian,u)-4.86);const mouths=[[left,middle,outside,
rim(u0-3.15)],[middle,right,rim(u0+3.15),outside]],nearRoad=p=>{const [u,v]=southLocal(p);return at(haidian,u)-v;};strip('asphalt',haidian,southPoint,47,lane,-
4.86,4.86,.097,southUV);strip('walk',haidian,southPoint,47,lane,-8.06,-5.10,p=>.12+.055*(8.06-nearRoad(p))/2.96,southUV,[],mouths);strip('kerb',haidian,
southPoint,47,lane,-5.10,-4.885,.175,southUV,[],mouths);strip('kerb',haidian,southPoint,47,lane,-4.885,-4.86,p=>.097+.078*Math.max(0,Math.min(1,(nearRoad(p)-
4.86)/.025)),southUV,[],mouths);for(const m of mouths)add('asphalt',m,p=>.097+.023*Math.max(0,Math.min(1,(nearRoad(p)-4.86)/3.20)),southUV);Y.ChangchunFootbridge?.approachStreet(
add,at);const westRoadHalf=4.05,westS=31.15,westN=37.66,streetSide=z=>[at(west,z)+westRoadHalf,z],existing=firstQuad(approachRibbon(451));const westMouth=[
streetSide(westS),existing[3],existing[0],streetSide(westN)],feather=p=>Math.max(0,Math.min(1,(p[0]-at(west,p[1])-westRoadHalf)/2.52)),westNear=([x,z])=>x-at(
west,z);strip('asphalt',west,xz,west[0][0],west.at(-1)[0],-westRoadHalf,westRoadHalf,.097,westUV);const courtLo=-159.4,courtHi=-130.8;for(const [a,b]of [[west[0][
0],courtLo],[courtHi,west.at(-1)[0]]]){strip('kerb',west,xz,a,b,westRoadHalf,westRoadHalf+.04,p=>.097+.055*Math.max(0,Math.min(1,(westNear(p)-westRoadHalf)/.04)),
westUV,[],[westMouth,existing]);strip('kerb',west,xz,a,b,westRoadHalf+.04,westRoadHalf+.24,.152,westUV,[],[westMouth,existing]);strip('walk',west,xz,a,b,
westRoadHalf+.24,westRoadHalf+2.35,p=>.152-.032*Math.max(0,Math.min(1,(westNear(p)-westRoadHalf-.24)/2.11)),westUV,[],[westMouth,existing]);}
strip('portal',west,xz,courtLo,courtHi,westRoadHalf,westRoadHalf+2.35,p=>.097-.087*Math.max(0,Math.min(1,(westNear(p)-westRoadHalf)/2.35)),westUV);add('asphalt',
westMouth,p=>.097+.023*feather(p),westUV);const swMin=sw[0][0],swMax=sw.at(-1)[0],eastHalf=5.36;strip('asphalt',sw,xz,swMin,swMax,-eastHalf,eastHalf,.097,westUV);
strip('asphalt',swOpposite,xz,swMin,swMax,-4.80,4.80,.097,westUV);const drop=z=>Math.max(0,Math.min(1,(Math.abs(z-622.415)-1.06)/1.45)),swNear=([x,z])=>x-at(sw,
z)-eastHalf,lipTop=z=>.12+.048*drop(z),entries=[619.90,621.355,623.475,624.93];strip('kerb',sw,xz,swMin,swMax,eastHalf,eastHalf+.04,p=>.097+(lipTop(p[1])-.097)*
Math.max(0,Math.min(1,swNear(p)/.04)),westUV,entries);strip('kerb',sw,xz,swMin,swMax,eastHalf+.04,eastHalf+.24,p=>lipTop(p[1]),westUV,entries);strip('walk',sw,
xz,swMin,swMax,eastHalf+.24,eastHalf+3.88,p=>.12+(lipTop(p[1])-.12)*(1-Math.max(0,Math.min(1,(swNear(p)-.24)/3.64))),westUV,entries);return surfaces;}
function cuts(key){if(key===roadKey){const marks=[221,haidian[3][0],231];return marks.slice(1).map((b,i)=>{const a=marks[i];return cut([southPoint(a,at(haidian,
a)-8.06),southPoint(b,at(haidian,b)-8.06),southPoint(b,at(haidian,b)+4.86),southPoint(a,at(haidian,a)+4.86)]);});}
if(key!==pathKey)return [];const eastHalf=5.36,out=[],stations=[618.8,621.515,625.08,626.3];for(let i=1;i<stations.length;i++){const a=stations[i-1],b=stations[
i];out.push(cut([[at(sw,a)+eastHalf-1,a],[at(sw,a)+eastHalf+3.88,a],[at(sw,b)+eastHalf+3.88,b],[at(sw,b)+eastHalf-1,b]]));}
return out;}
let plan;const layout=()=>plan||(plan=geometry());function emit(engine){const batches=Object.fromEntries(Object.keys(finishes).map(k=>[k,new G.Geometry()]));for(
const {key,poly,h,uv}of layout())for(let i=2;i<poly.length;i++){const a=poly[0],b=poly[i-1],c=poly[i],area=cross(a,b,c);if(Math.abs(area)<1e-8)continue;const p=
area>0?[a,c,b]:[a,b,c];batches[key].tri(...p.map(q=>[q[0],typeof h==='function'?h(q):h,q[1]]),p.map(uv));}
for(const [key,[col,mat]]of Object.entries(finishes))if(batches[key].v.length)engine.add(prefix+key,batches[key],M.identity(),col,[mat,0,0,0]);}
Y.WestSouthStreetApproaches={emit,cuts};}
// 25. UnionNorthCourt
{const prefix='site-walk-union-north-',floor=.12,stairKey=prefix+'bank-stone',bankKey=prefix+'bank-earth',rampKey=prefix+'bank-ramp-masonry';const front=470.62,
back=469.12,lip=.16,left=-164.70,right=-154.20,stairL=-158.70,stairR=-157.05,rect=(x0,z0,x1,z1)=>[[x0,z0],[x0,z1],[x1,z1],[x1,z0]];function ribbonQuads(id){
const f=Y.CAMPUS.features.find(f=>f.properties.pickId===id),v=Float32Array.from(G.ribbon(f.geometry.coordinates,f.properties.width,floor).v),out=[];for(let i=0;
i<v.length;i+=48)out.push([0,8,16,40].map(k=>[v[i+k],v[i+k+2]]));return out;}
const pocket=rect(-140.08,468.96,-136.58,472.04);function emit(engine){const apron=new G.Geometry(),rim=new G.Geometry(),earth=new G.Geometry(),stone=new G.Geometry(
),upper=new G.Geometry();const road=ribbonQuads(465)[0],paths=[road,...ribbonQuads(257).slice(-4),pocket],building=Y.CAMPUS.features.find(f=>f.properties.pickId===
1339);const [west,north,east,south]=building.properties.bounds,wall=Y.YannanRoadside.entranceFrame(),wallX=z=>{const a=wall.world(.17,0);return a[0]+(z-a[1])*
Math.tan(wall.r);};const f=Y.CAMPUS.features.find(f=>f.properties.pickId===465),[a,b]=f.geometry.coordinates,len=Math.hypot(a[0]-b[0],a[1]-b[1]),ux=(a[0]-b[0])/
len,uz=(a[1]-b[1])/len;const finish=r=>{let pieces=[r];for(const m of paths)pieces=pieces.flatMap(p=>Y.WestGateRoad.outside(p,m));for(const p of pieces)Y.WestGateRoad.face(
apron,p,floor);};finish(rect(west+.45,front,-140.08,north+.32));finish(rect(-143.52,468.96,-140.08,front));finish(rect(-140.08,front,-136.26,472.04));finish([[-
140.08,472.04],[-140.08,north+.32],[wallX(north+.32),north+.32],[wallX(472.04),472.04]]);finish([[east-.40,north+.32],[east-.40,south-.24],[wallX(south-.24),
south-.24],[wallX(north+.32),north+.32]]);for(let i=0;i<apron.v.length;i+=8){const dx=apron.v[i]-b[0],dz=apron.v[i+2]-b[1];apron.v[i+6]=3*(dx*ux+dz*uz);apron.v[
i+7]=3*(-dx*uz+dz*ux);}
const point=(p,h)=>[p[0],h,p[1]],face=(g,poly,h)=>Y.WestGateRoad.face(g,poly,h),side=(g,a,b,lo,hi)=>g.quad(point(a,lo),point(b,lo),point(b,hi),point(a,hi));
const inset=rect(pocket[0][0]+lip,pocket[0][1]+lip,pocket[2][0]-lip,pocket[2][1]-lip);for(let i=0;i<4;i++){const j=(i+1)%4;face(rim,[pocket[i],pocket[j],inset[j],
inset[i]],.268);side(rim,pocket[i],pocket[j],.015,.268);side(rim,inset[j],inset[i],.221,.268);}
face(earth,inset,.221);const surface=(g,pts)=>{for(const tri of [[0,1,2],[0,2,3]]){const q=tri.map(i=>pts[i]);g.tri(...q.map(([x,z,y,st])=>[x,y+(front-st)*.15,z]),
q.map(r=>[r[4]??r[0],r[3]]));}};const band=(g,x0,x1,z0,z1,y0,y1,s0,s1)=>surface(g,[[x0,z0,y0,s0],[x0,z1,y1,s1],[x1,z1,y1,s1],[x1,z0,y0,s0]]);for(const [x0,x1]of [
[left,stairL],[stairR,right]]){band(upper,x0,x1,back-.5,front-.24,.035,floor,back-.5,back);band(stone,x0,x1,front-.24,front,floor,floor,back,back);band(stone,x0,
x1,front,front,floor,.018,back,front);for(const x of [x0,x1]){const pr=[[back-.5,.035,back-.5],[front-.24,floor,back],[front,floor,back]];for(let i=0;i<2;i++){
const [z0,h0,s0]=pr[i],[z1,h1,s1]=pr[i+1],q=[[x,z0,.018,z0],[x,z1,.018,z1],[x,z1,h1,s1],[x,z0,h0,s0]];surface(stone,x===x0?q:q.reverse());}}}
for(let i=0;i<3;i++){const s=front-(front-back)*i/3,e=front-(front-back)*(i+1)/3;band(stone,stairL,stairR,s,s,floor,floor,e,s);band(stone,stairL,stairR,e,s,
floor,floor,e,e);}
band(stone,stairL,stairR,back-.5,back,.035,floor,back-.5,back);const masonry=new G.Geometry(),toe=north-2.4-.18,crest=463.35,axisX=z=>a[0]+(z-a[1])*(b[0]-a[0])/
(b[1]-a[1]);for(const hand of [-1,1]){const pt=(z,off,y,st)=>[axisX(z)+hand*off,z,y,st,axisX(st)+hand*off];const sec=z=>[pt(z,1.06,.012,z),pt(z,1.06,.120,crest),
pt(z,1.035,.120,crest),pt(z,1.035,.198,crest),pt(z,1.34,.198,crest),pt(z,1.34,.120,crest),pt(z,1.315,.120,crest),pt(z,1.315,.012,z)];const span=(g,q)=>surface(g,
hand>0?q:q.reverse()),low=sec(toe),high=sec(crest);for(let i=0;i+1<low.length;i++)span(i===3?stone:masonry,[high[i],low[i],low[i+1],high[i+1]]);for(const [i,j]of [
[0,1],[2,3]]){const k=7-j,l=7-i;span(masonry,[high[i],high[j],high[k],high[l]]);span(masonry,[low[l],low[k],low[j],low[i]]);}
const sToe=hand<0?pocket[0][1]-.08:toe,stations=[crest,crest+.85,sToe-.85,sToe];const shoulder=z=>{const blend=Math.min(1,(z-crest)/.85,(sToe-z)/.85);return [pt(
z,1.315,.035+.08*blend,z+(crest-z)*blend),pt(z,1.555+.61*blend,.035,z)];};for(let i=1;i<stations.length;i++){const [iA,oA]=shoulder(stations[i-1]),[iB,oB]=
shoulder(stations[i]);span(upper,[iA,iB,oB,oA]);}}
for(const [name,g,col,mat]of [['paving',apron,'#92938e',55],['bed-rim',rim,'#b7b4a8',24],['bed-soil',earth,'#817661',0],['bank-stone',stone,'#b2afa1',24],[
'bank-earth',upper,'#879069',0],['bank-ramp-masonry',masonry,'#77786f',60]])
engine.add(prefix+name,g,M.identity(),col,[mat,1339,0,0]);}
function grade(key,surface,height){if(key!==stairKey&&key!==bankKey&&key!==rampKey)return surface;const v=surface.v;for(let i=0;i<v.length;i+=24){for(let j=i;j<
i+24;j+=8){const x=v[j],z=v[j+2];v[j+1]+=height(v[j+6],v[j+7])-height(x,z)-(front-v[j+7])*.15;v[j+6]=x-left;v[j+7]=z-back;}
const p=j=>[v[j],v[j+1],v[j+2]],n=M.norm(M.cross(M.sub(p(i+8),p(i)),M.sub(p(i+16),p(i))));for(let j=i;j<i+24;j+=8){v.set(n,j+3);if(key===rampKey){v[j+6]=Math.abs(
n[0])>Math.abs(n[2])?v[j+2]-back:v[j]-left;v[j+7]=v[j+1];}}}
return surface;}
Y.UnionNorthCourt={emit,grade};}
// 26. UnionNorthFront
{const id=1339,prefix='union-north-',east=-139.57,north=474.74,width=29.18,entry=23.53,halfDoor=.81,landing=.225,doorDepth=.125,front=.90;const area={pickId:id,
ring:[[east-entry-halfDoor,north+.01],[east-entry+halfDoor,north+.01],[east-entry+halfDoor,north-front],[east-entry-halfDoor,north-front],[east-entry-halfDoor,
north+.01]]};function emit(engine){const parts=new Map(),matrix=M.transform([east,0,north],[1,1,1],Math.PI);const mesh=k=>{if(!parts.has(k))parts.set(k,new G.Geometry(
));return parts.get(k);};const face=(k,l,r,b,t,d)=>mesh(k).quad([l,b,d],[r,b,d],[r,t,d],[l,t,d]),box=(k,l,r,b,t,back,d)=>K.unitBox(mesh(k),l,r,b,t,back,d);
function reveal(l,r,b,t,d,back){const w=mesh('plaster');w.quad([l,b,d],[l,b,back],[l,t,back],[l,t,d]);w.quad([r,b,back],[r,b,d],[r,t,d],[r,t,back]);w.quad([l,t,
back],[r,t,back],[r,t,d],[l,t,d]);w.quad([l,b,d],[r,b,d],[r,b,back],[l,b,back]);}
function band(l,r,b,t,d,openings){const cuts=[...new Set([b,t,...openings.flatMap(o=>[o.b,o.t])])].sort((a,c)=>a-c);for(let k=1;k<cuts.length;k++){const y=cuts[
k-1],h=cuts[k];let last=l;for(const o of openings){if(o.b>=h||o.t<=y)continue;if(o.l>last)face('plaster',last,o.l,y,h,d);last=o.r;}if(last<r)face('plaster',last,
r,y,h,d);}}
function windowAt(u,w,b,t,lights,transom,d){const l=u-w/2,r=u+w/2,back=d-.064,frame=back+.016,bar=.045;reveal(l,r,b,t,d,back);face('glass',l,r,b,t,back);face(
'sash',l,l+bar,b,t,frame);face('sash',r-bar,r,b,t,frame);face('sash',l+bar,r-bar,b,b+bar,frame);face('sash',l+bar,r-bar,t-bar,t,frame);const head=transom?t-.43:
t-bar;if(transom)face('sash',l+bar,r-bar,head-.025,head+.025,frame);for(let i=1;i<lights;i++){const x=l+w*i/lights;face('sash',x-.021,x+.021,b+bar,head-(transom?.025:
0),frame);}
return {l,r,b,t};}
const corner=-.155,ledgeStart=5.72,soffit=2.98,eaves=6.70,eastWall=.155,lower=.103,upper=.286;const upperWins=(items,d)=>items.map(([u,w,n])=>windowAt(u,w,4.29,
5.88,n,true,d)),lowerWins=(items,d)=>items.map(([u,w,n])=>windowAt(u,w,1.90,2.61,n,false,d));const eastUpper=upperWins([[1.70,1.17,2],[3.89,.99,2]],eastWall),
westUpper=upperWins([[7.68,1.32,2],[9.48,1.68,3],[11.69,1.71,3],[14.03,1.63,3],[23.51,1.72,3],[26.71,1.85,3]],upper);const eastLower=lowerWins([[4.03,.89,2]],
eastWall),westLower=lowerWins([[6.89,1.72,3],[9.71,1.75,3],[12.40,1.73,3],[15.30,1.65,3],[27.08,.68,1]],lower);const door={l:entry-halfDoor,r:entry+halfDoor,b:
.58,t:2.55};westLower.splice(westLower.length-1,0,door);band(corner,ledgeStart,.58,soffit,eastWall,eastLower);band(corner,ledgeStart,soffit,eaves,eastWall,
eastUpper);band(ledgeStart,width,.58,soffit,lower,westLower);band(ledgeStart,width,soffit,eaves,upper,westUpper);const plaster=mesh('plaster'),end=(u,b,t,d,back,
left)=>{const a=[u,b,d],c=[u,t,back],p=[u,b,back],q=[u,t,d];if(left)plaster.quad(p,a,q,c);else plaster.quad(a,p,c,q);};end(corner,.58,eaves,eastWall,0,true);end(
width,.58,soffit,lower,0,false);end(width,soffit,eaves,upper,0,false);end(ledgeStart,soffit,eaves,upper,eastWall,true);end(ledgeStart,.58,soffit,eastWall,lower,
false);plaster.quad([ledgeStart,soffit,lower],[width,soffit,lower],[width,soffit,upper],[ledgeStart,soffit,upper]);for(const [l,r]of [[-.174,door.l],[door.r,
width]])box('plinth',l,r,.002,.58,.001,.174);const trim=.069;box('jambs',door.l,door.l+trim,landing,door.t,.075,.158);box('jambs',door.r-trim,door.r,landing,
door.t,.075,.158);box('jambs',door.l+trim,door.r-trim,door.t-trim,door.t,.075,.158);face('door',door.l,door.r,landing,door.t,doorDepth);face('jambs',entry-.014,
entry+.014,landing,door.t-trim,doorDepth+.003);box('threshold',entry-1.225,entry+1.225,-.02,landing,-.01,front);for(const u of [12.37,13.18]){box('sash',u-.37,u+
.37,1.25,1.79,lower,lower+.265);const g=mesh('plinth'),depth=lower+.267,c=[u-.035,1.52,depth];for(let i=0;i<16;i++){const Pt=j=>[c[0]+.193*Math.cos(j*Math.PI/8),
c[1]+.193*Math.sin(j*Math.PI/8),depth];g.tri(c,Pt(i),Pt(i+1));}
for(const dy of [-.10,0,.10])face('sash',u-.194,u+.124,1.512+dy,1.526+dy,depth+.003);}
const materials={plaster:['#e4e0d3',24],plinth:['#585752',10],sash:['#d5d4ca',24],glass:['#465457',5],door:['#483e35',20],jambs:['#5b5348',20],threshold:[
'#bdb7a7',10]};K.addParts(engine,prefix,parts,materials,matrix,id,[0,0]);}
function collect(key,geometry,rows,Y_,court,wall,paving){const step=key===prefix+'threshold';if(!step&&key!==prefix+'door')return;const verts=geometry().v;for(
let i=0;i<rows.length;i+=28){const m=rows.subarray(i,i+16);for(let j=0;j<verts.length;j+=24){if(step&&verts[j+4]<.999)continue;const tri=[0,8,16].map(k=>M.apply(
m,[verts[j+k],verts[j+k+1],verts[j+k+2],1]).slice(0,3));if(step){court(id,tri);paving(tri);}else wall(id,tri);}}}
Y.UnionNorthFront={emit,area,collect};}
// 27. UnionEastEntry
{const id=1339,prefix='union-east-entry-',x=-139.57,z=481.40,lower=.275,landing=.415,door=.024,face=.155,half=.81;const topKey=prefix+'steps',leafKey=prefix+
'leaves',area={pickId:id,ring:[[x,z-half],[x+1.154,z-half],[x+1.154,z+half],[x,z+half],[x,z-half]]};function emit(engine){const groups=new Map(),root=M.transform(
[x,0,z],[1,1,1],0),group=k=>{if(!groups.has(k))groups.set(k,new G.Geometry());return groups.get(k);};const box=(k,u,h,d,w,height,depth)=>K.centerBox(group(k),d,
h,u,depth,height,w);const sideHalf=(6.66-half)/2,sideCentre=half+sideHalf;for(const s of [-1,1]){box('plaster',s*sideCentre,3.63,face/2,sideHalf*2,6.30,face);
box('plinth',s*sideCentre,.291,.087,sideHalf*2,.578,.174);}
box('plaster',0,4.885,face/2,2*half,3.79,face);box('steps',0,lower/2,.626,2.32,lower,1.06);box('steps',0,(lower+landing)/2,.421,2.32,landing-lower,.846);for(
const s of [-1,1]){const u=s*.39;box('leaves',u,1.55,door,.767,2.24,.040);box('pane',u,1.91,.049,.585,.795,.014);for(const sign of [-1,1])box('trim',u+sign*.305,
1.91,.063,.028,.856,.028);for(const h of [1.50,2.317])box('trim',u,h,.063,.631,.028,.028);box('trim',u,.871,.047,.582,.705,.021);box('leaves',u,.871,.060,.535,
.651,.012);box('iron',s*.075,1.31,.067,.056,.23,.033);box('iron',s*.112,1.355,.109,.146,.035,.075);}
for(const u of [-.79,.79])box('trim',u,1.714,.045,.044,2.596,.073);box('pane',0,2.819,.043,1.552,.285,.022);for(const h of [2.659,2.984])box('trim',0,h,.055,
1.607,.051,.086);const bar=(a,b,width)=>{const [u,h]=a,[v,t]=b,l=Math.hypot(v-u,t-h),du=-(t-h)*width/(2*l),dh=(v-u)*width/(2*l),d=.082;group('trim').quad([d,h+
dh,u+du],[d,t+dh,v+du],[d,t-dh,v-du],[d,h-dh,u-du],[1,0,0]);};function lattice(centre,w,bot,mid,top,n){const st=centre-w/2,step=w/n;for(let i=0;i<=n;i++){const u=
st+i*step;if(mid>bot)bar([u,bot],[u,mid],.012);if(i<n){bar([u,mid],[u+step,top],.013);bar([u+step,mid],[u,top],.013);}}}
for(const s of [-1,1]){lattice(s*.39,.55,1.531,2.00,2.293,5);for(const h of [1.65,1.78,1.92])bar([s*.39-.275,h],[s*.39+.275,h],.015);}
lattice(0,1.49,2.703,2.735,2.951,13);box('trim',0,3.292,.465,2.85,.092,.964);box('plinth',0,3.349,.465,2.87,.022,.986);for(const s of [-1,1]){const u=s>0?1.12:-
1.24,h=s>0?2.825:2.78,d=.333;box('iron',u,h,.21,.115,.176,.12);box('iron',u,h+.084,.281,.052,.043,.17);const lamp=group('lamp'),iron=group('iron'),base=h-.119,
cap=h+.139,corner=(w,i,y)=>[d+(i<2?-w:w),y,u+([0,3].includes(i)?-w:w)];for(let j=0;j<4;j++){const k=(j+1)%4;lamp.quad(corner(.066,j,base),corner(.066,k,base),
corner(.108,k,cap),corner(.108,j,cap));iron.tri(corner(.117,j,cap+.014),corner(.117,k,cap+.014),[d,cap+.108,u]);const a=corner(.066,j,base),b=corner(.108,j,cap);
iron.quad([a[0]-.006,a[1],a[2]],[b[0]-.006,b[1],b[2]],[b[0]+.006,b[1],b[2]],[a[0]+.006,a[1],a[2]]);}
box('iron',u,base-.021,d,.132,.043,.132);box('iron',u,cap,d,.231,.028,.231);}
box('trim',1.46,2.89,.201,.235,.139,.088);for(const u of [1.392,1.519]){box('iron',u,3.002,.220,.116,.080,.068);box('lamp',u,3.004,.257,.096,.059,.010);}
const finishes={plaster:['#e4e0d3',24],plinth:['#585752',10],steps:['#bdb7a7',10],leaves:['#d1cdbb',24],trim:['#dedacb',18],pane:['#324044',9],iron:['#383634',
18],lamp:['#c0bca5',9]};K.addParts(engine,prefix,groups,finishes,root,id,[0,0]);}
function collect(key,geometry,rows,Y_,court,wall,paving){if(key!==topKey&&key!==leafKey)return;const verts=geometry().v;for(let i=0;i<rows.length;i+=28){const m=
rows.subarray(i,i+16);for(let j=0;j<verts.length;j+=24){if(key===leafKey&&Math.abs(verts[j+3]-1)>.001)continue;if(key===topKey&&verts[j+4]<.999)continue;const tri=
[0,8,16].map(k=>M.apply(m,[verts[j+k],verts[j+k+1],verts[j+k+2],1]).slice(0,3));if(key===topKey){court(id,tri);paving(tri);}else wall(id,tri);}}}
Y.UnionEastEntry={emit,collect,area};}
// 28. WeimingBridgeBanks
{const designs=[{id:146,body:5.5,apron:.34,fall:.60,earth:'#86836b',stone:'#999583'},{id:276,body:9.0,apron:.28,fall:.70,earth:'#897f65',stone:'#a39a83'},{id:
440,body:12.8,apron:.17,fall:.81,earth:'#897e69',stone:'#a39989'}];const water=-.630,dryLine=water+.035,clamp=(x,lo,hi)=>Math.max(lo,Math.min(hi,x));const distanceTo=
(l,x,z)=>{const dx=x-l.a[0],dz=z-l.a[1],t=clamp(dx*l.ux+dz*l.uz,0,l.length);return [t,Math.hypot(dx-l.ux*t,dz-l.uz*t)];};const lane=(a,b,width,level)=>{const dx=
b[0]-a[0],dz=b[1]-a[1],length=Math.hypot(dx,dz);return {a,b,length,width,level,ux:dx/length,uz:dz/length};};function apronSurface(v){const faces=[],boundaries=
new Map(),key=p=>p[0].toFixed(4)+','+p[2].toFixed(4);for(let i=0;i<v.length;i+=24){const tri=[0,8,16].map(k=>[v[i+k],v[i+k+1],v[i+k+2]]),[a,b,c]=tri,dx=b[0]-a[0],
dz=b[2]-a[2],ex=c[0]-a[0],ez=c[2]-a[2],det=dx*ez-dz*ex;if(Math.abs(det)<1e-9)continue;faces.push({a,b,c,dx,dz,ex,ez,det});for(let j=0;j<3;j++){const f=tri[j],t=
tri[(j+1)%3],k=[key(f),key(t)].sort().join('|');if(boundaries.has(k))boundaries.delete (k);else boundaries.set(k,[f,t]);}}
const edges=[...boundaries.values()];return (x,z)=>{for(const {a,b,c,dx,dz,ex,ez,det}of faces){const rx=x-a[0],rz=z-a[2],u=(rx*ez-rz*ex)/det,w=(dx*rz-dz*rx)/det;
if(u>=0&&w>=0&&u+w<=1)return [0,a[1]+u*(b[1]-a[1])+w*(c[1]-a[1])];}
let dist=Infinity,lvl=0;for(const [a,b]of edges){const dx=b[0]-a[0],dz=b[2]-a[2],len=dx*dx+dz*dz;if(!len)continue;const t=clamp(((x-a[0])*dx+(z-a[2])*dz)/len,0,
1),d=(x-a[0]-dx*t)**2+(z-a[2]-dz*t)**2;if(d<dist){dist=d;lvl=a[1]+(b[1]-a[1])*t;}}
return [Math.sqrt(dist),lvl];};}
function bank(design,end,ground,terrain){const source=Y.WeimingBridges310,C=Y.WaterCrossingContact,f=C.frame(design.id),node=source.nodes.find(n=>n.bridge===
design.id&&n.end===end);const bearing=(f.L-design.body)/2,w=(t,s)=>{const [x,,z]=f.point(end?f.L-t:t,s,0);return [x,z];};const lanes=[lane(node.node,w(bearing+
.3,0),t=>f.widthAt(end?f.L-t:t),t=>C.deckHeight(f.id,end?f.L-t:t,ground))];for(const p of node.plans){const a=p.a,b=a.map((v,i)=>v+(p.b[i]-v)*p.end/p.L),raw=
source.split(p.raw,p).top,native=terrain.warp('site-walk-weiming-fill-input',raw);lanes.push({...lane(a,b,t=>C.approachWidth(p,t)),sample:apronSurface(C.fit(
'weiming310-approach-'+p.f.properties.pickId+'-'+p.segment,native,ground).v)});}
function elevation(t,s){const [x,z]=w(t,s),nat=ground(x,z),base=nat-.065,ripple=.14*Math.sin(.93*t+s*.57)+.09*Math.sin(s*1.64-t*.78+end);let skin=base,ceil=
Infinity;for(const edge of lanes){let across,road;if(edge.sample)[across,road]=edge.sample(x,z);else {const [along,d]=distanceTo(edge,x,z);across=d-edge.width(
along)/2;road=edge.level(along);}
if(across<.24)ceil=Math.min(ceil,road-.040);skin=Math.max(skin,road-.047-Math.max(0,across-Math.max(.27,design.apron+ripple))*design.fall);}
skin=Math.min(skin,ceil);return [x,base+(skin-base)*clamp((bearing+.63-t)/.65,0,1),z,nat];}
const ends=lanes.flatMap(l=>[l.a,l.b]).map(([x,z])=>{const [t,s]=f.local(x,z);return [end?f.L-t:t,s];}),xs=ends.map(q=>q[0]),zs=ends.map(q=>q[1]);return {f,w,
bearing,elevation,lanes,bounds:[Math.min(...xs)-4,Math.min(...zs)-4,bearing+.66,Math.max(...zs)+4]};}
function clip(poly,dist){const out=[];for(let i=0;i<poly.length;i++){const a=poly[i],b=poly[(i+1)%poly.length],da=dist(a),db=dist(b);if(da>=0)out.push(a);if((da>
0&&db<0)||(da<0&&db>0))out.push(a.map((v,k)=>v+(b[k]-v)*da/(da-db)));}
return out;}
const triangles=(t,poly)=>{for(let i=2;i<poly.length;i++)t.tri(poly[0].slice(0,3),poly[i-1].slice(0,3),poly[i].slice(0,3));};const divide=(m,poly)=>{triangles(m.dry,
clip(poly,p=>p[1]-dryLine));triangles(m.wet,clip(poly,p=>dryLine-p[1]));};function soil(mesh,b,end){const [t0,s0,t1,s1]=b.bounds,nt=Math.ceil((t1-t0)/.33),ns=
Math.ceil((s1-s0)/.33);let last;for(let i=0;i<=nt;i++){const row=Array.from({length:ns+1},(_,j)=>b.elevation(t0+(t1-t0)*i/nt,s0+(s1-s0)*j/ns));if(last)for(let j=
1;j<=ns;j++){const a=last[j-1],c=row[j],corners=[a,last[j],c,row[j-1]];if(end)corners.reverse();for(const tri of [[corners[0],corners[1],corners[2]],[corners[0],
corners[2],corners[3]]])divide(mesh,clip(tri,p=>p[1]-p[3]+.035));}
last=row;}}
function revetment(mesh,b,d,end){if(d.id===440)return;const rnd=M.rng(d.id*127+end);for(const side of [-1,1]){const distances=d.id===146?(side===1?[.05,.48,1.56,
2.78]:[.16,.40,.94,2.12]):(side===1?[.04,.38,.59,1.06,1.84,2.12]:[.13,.25,.76,1.02,1.58,2.44]);for(const distance of distances){const t=b.bearing-distance+(rnd(
)-.5)*.19,s=side*(b.f.width/2+.76+.76*rnd()),[x,y,z]=b.elevation(t,s),reach=.30+.21*rnd(),depth=.26+.16*rnd(),rise=.085+.095*rnd();if(y<water-.4||b.lanes.some(l=>
{const [along,dist]=distanceTo(l,x,z);return dist<l.width(along)/2+Math.max(reach,depth)+.14;}))continue;const rings=[[],[],[]];for(let j=0;j<7;j++){const a=(j+
.24*(rnd()-.5))*2*Math.PI/7,r=.77+.25*rnd(),dt=reach*r*Math.cos(a),ds=depth*r*Math.sin(a);for(const [k,sc,h]of [[0,.68,-.30],[1,1,-.018],[2,.68,rise]]){const [
px,pz]=b.w(t+dt*sc,s+ds*sc),lvl=y+.32*(b.elevation(t+dt*sc,s+ds*sc)[1]-y);rings[k].push([px,lvl+h+rise*.08*Math.sin(a),pz]);}}
for(let j=0;j<7;j++){const n=(j+1)%7;for(let k=1;k<3;k++){const q=[rings[k-1][j],rings[k][j],rings[k][n],rings[k-1][n]];divide(mesh,end?q.reverse():q);}
const cap=[[x,y+rise*1.11,z],rings[2][n],rings[2][j]];divide(mesh,end?cap.reverse():cap);}}}}
function emit(engine,height){for(const d of designs){const parts=()=>({dry:new G.Geometry(),wet:new G.Geometry()}),earth=parts(),stones=parts();for(const end of [
0,1]){const b=bank(d,end,height,engine.terrain||Y.CampusTerrain);soil(earth,b,end);revetment(stones,b,d,end);}
for(const [name,mesh,col,mat]of [['earth',earth,d.earth,0],['stone',stones,d.stone,24]])
for(const [zone,g]of Object.entries(mesh))if(g.v.length)engine.add('weiming-bridge-bank-'+d.id+'-'+name+'-'+zone,g,M.identity(),col,[mat,d.id,0,0]);}}
Y.WeimingBridgeBanks={emit};}
// 29. QiuPlaces
{const north=Y.CAMPUS.features.find(f=>f.properties.id==='node/380742837').properties;north.label='邱门（邱德拔北广场东侧）';north.aliases=[...new Set([...(north.aliases||[
]),north.name,'邱德拔北广场东侧'])];north.architecture={...north.architecture,summary:'中关村北大街西侧，银灰色伸缩门接在邱德拔北广场东边的围栏之间。'};const south=Y.CAMPUS.features.find(f=>f.properties.id===
'node/10729924621').properties;south.references=[...south.references,{title:'燕园大厦门外卖快递空间 · 北京大学房地产管理部 · 2026-09-18',url:
'https://fdcb.pku.edu.cn/gzdt/bmdt/15b12a76e03e4f7580c36d4b93c6ed18.htm'}];const stadium=Y.CAMPUS.features.find(f=>f.properties.pickId===40)?.properties;if(
stadium){stadium.aliases=[...new Set([...(stadium.aliases||[]),stadium.label,'北京大学体育馆'])];stadium.label='邱德拔体育馆';stadium.architecture={...stadium.architecture,
summary:'从北广场登四十级石阶，两跑之间设有整宽的休息平台。入口玻璃和馆名在阶顶。'};stadium.scopeNote='楼身轮廓沿用地图。北梯平面参照三期卫星影像，踏步高度、平台进深和门廊细部为影像拟合。';stadium.references=[...(stadium.references||[]),{
title:'四十级台阶 · 北大新闻网',url:'https://news.pku.edu.cn/xwzh/711a1a6a01b34b9f9970260eb974e793.htm'}];}
const plaza=Y.CAMPUS.features.find(f=>f.properties.pickId===846)?.properties;if(plaza){plaza.architecture={...plaza.architecture,summary:
'理科五号楼东侧的石铺通道通往体育馆北广场。两道深色纵带沿通道延伸，阶前铺面带有折纹。'};plaza.scopeNote='铺面范围和纹样依据卫星影像与校方照片拟合。临时停车设施随使用安排变化。';}
const garden=Y.CAMPUS.features.find(f=>f.properties.id==='precinct/78');if(garden){const ring=[[366.314,450.589],[368.500,494.015],[394.412,492.727],[392.234,
449.301],[366.314,450.589]];garden.geometry={type:'Polygon',coordinates:[ring]};const p=garden.properties;p.bounds=[366.314,449.301,394.412,494.015];p.centre=[
380.363,471.658];p.precinctOutline=true;p.frontAngle46=-.96;const facade={target:[367.10,2.05,476.64],bounds:[365.48,0,471.7,369.1,5.10,481.6],yaw:-.89,
elevation:.18};p.focusObservation46=facade;p.frontObservation46=facade;const look=(pt,tgt)=>({p:pt,yaw:Math.atan2(tgt[0]-pt[0],pt[1]-tgt[1]),pitch:.035});p.westRoadView=
{landscape:look([358.0,476.713],[367.10,476.65]),portrait:{p:[348.168,487],yaw:1.078509,pitch:.035}};p.footprintSource='OpenStreetMap 具名院墙，北京大学房管部文物资料';p.url=
'https://www.openstreetmap.org/way/880624098';p.scopeNote='地图沿现存院墙标出两进合院。清代园地范围更广。老子塑像位于院外，可单独选看。';p.architecture={...p.architecture,summary:
'第四教学楼以东、邱德拔体育馆以西，治贝子园的灰砖院落沿南北轴线展开。2024 年修缮后，这里重新用作会议场所，设有北厅、中厅和南厅。'};p.publicReferences=[{title:'北京大学房管部 · 治贝子园',url:
'https://fdcb.pku.edu.cn/yyww/wwxx/1d0478eae08a43408631fa4d44533fac.htm'},{title:'北京大学 · 会议场所交付与院落实景',url:'https://news.pku.edu.cn/info/7921/2809061.htm'}];p.references=
[...p.publicReferences,{title:'北京大学 · 2025 年燕园文物巡查',url:'https://news.pku.edu.cn/info/7921/2791741.htm'}];const stop=[364.247,476.338];p.routeOrigin=p.routeApproach=
stop;p.walkApproach={p:stop,yaw:Math.atan2(367.571-stop[0],stop[1]-475.564),pitch:.15};}}})(YY);
