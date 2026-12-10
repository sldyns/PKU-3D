/* The source builder and the packed scene use these same additions, memberships
   and material fits. Geometry is expressed in the campus metre frame. */
(function (Y){'use strict';const {M,Geo:G,M2c2RuntimeKit:K}=Y,cubeKey='34dfa1bf05891e357d65215873c0c2372dfb33e12ba3f734b48fdd906ff968a7';const rules=[[2,
/^001-facade-north-photo-001-entrance-door-bank-(left|right)-box$/,.009],[44,/^013-east-windows-box$/,.012],[48,/^015-long-windows-box$/,.012],[56,
/^017-north-two-storey-windows-box$/,.012],[113,/^030-south-photo-facade-box$/,.011],[124,/^032-restaurant.*(?:frame|door).*box$/,.010],[135,
/^040-east-high-upper-box$/,.013],[178,/^052-face-0-052-painted-eave-box$/,.009],[188,/^058-main-058-face-2-058-window-[012]-box$/,.012],[254,
/^071-main-east-071-window-box$/,.010],[308,/^091-roof-south-wing-trim-box$/,.012]];const boatWillow=800011;const islandBankTree={id:800001,point:[-23.12,-
164.55],lean:.38};const teachingWestRoots=new Map([[813588,[224.12,398.86]],[813515,[225.14,407.83]],[814000,[225.70,424.65]]]);const dormGinkgoRoots=new Map([[
816011,[-105.55,537.60]],[816000,[-96.36,534.10]],[817001,[-104.92,555.40]],[817010,[-94.72,557.78]]]);const xiaoyunTree={id:800251,point:[-222.85250606302066,-
87.20793806450409]};const boyaApronTree={id:800309,point:[147.9,-91.2]};const langrunBankRoots=new Map([[800486,[-128.50,-576.50]],[800556,[-132.50,-556.00]],[
800589,[-144.00,-561.50]]]);const fittedPlantings=new Map([...langrunBankRoots,...teachingWestRoots,...dormGinkgoRoots,...(Y.AcademicYardBoundaries?.treeRoots||
[]),[xiaoyunTree.id,xiaoyunTree.point],[boyaApronTree.id,boyaApronTree.point]]);const frontageTrees=new Set(Y.WusiCrowns?.eastern.keys()||[]);const yannanFinishes=
new Map([['yannan319-mortar','#a2a397'],['yannan319-cap','#747970'],...['#a3a194','#93968c','#b0ad9f','#929788','#aba291','#9b9e94'].map((c,i)=>[
'yannan319-stone-'+i,c])].map(([key,c])=>[key,M.color(c)]));const stadiumFinishes={49:{colours:[[0,'91aa93','518747'],[0,'7d9b76','558b4c'],[0,'879f7c','598e4e']]},
248:{colours:[[22,'b79078','b45556'],[0,'88a58a','6c9657']]},488:{colours:[[0,'91aa93','6c9657']]}};const modelledStairWays=new Set(['way/1119535555',
'way/1157605809','way/1157605810','way/1159305417','way/1157605801']);let data,stepRuns,westProfile,roof,finishes,willowIds,willowRoots,replacedTrees,
crownShapes,painted;function configure(survey,facades,shapes=[],streetProfile=null,willowWaterOffset){westProfile=streetProfile;if(westProfile){const id=
'way/445016209',record=Y.CAMPUS?.features?.find(f=>f.properties.id===id)?.properties;for(const p of [record,Y.ARCHIVE?.rows?.find(row=>row.id===id)]){if(p){p.height=
westProfile.westRidge;p.heightSource=westProfile.heightSource;}}}
const replaced=new Set((Y.CAMPUS?.features||[]).filter(f=>modelledStairWays.has(f.properties.id)).map(f=>f.properties.pickId));for(const id of Y.JiayuanNorthTerrace?.stairIds||
[])replaced.add(id);stepRuns=(survey.stepRuns||[]).map(run=>replaced.has(run[0])?null:prepareSteps(...run));data=survey;roof=new Map(survey.roofFactors.map(([i,
...v])=>[i,v.map(x=>x/1024)]));finishes=new Map(Object.entries({...stadiumFinishes,...facades}).map(([id,f])=>[Number(id),new Map(f.colours.map(([m,a,b])=>[m*
16777216+parseInt(a,16),M.color('#'+b)]))]));crownShapes=new Map(shapes.map(([id,yaw,x,z])=>[id,[yaw/4096,x/1024,z/1024]]));willowIds=new Set(survey.willows);
replacedTrees=new Set([...willowIds,...(Y.WusiCrowns?.profiles.keys()||[])]);willowRoots=new Map((survey.willowRoots||[]).map(([id,x,z,height])=>[id,{point:[x,z],
height}]));painted=new WeakMap();Y.CijiWillowBank?.configure(survey.court,willowWaterOffset);for(const [id,profile]of Y.CijiWillowBank?.profiles||[])profile.point=
willowRoots.get(id)?.point;}
function paint(key,rows){if(!data||!rows.length)return;let offsets=painted.get(rows.buffer);if(!offsets)painted.set(rows.buffer,offsets=new Set());if(offsets.has(
rows.byteOffset))return;offsets.add(rows.byteOffset);const wallFinish=key.startsWith('perimeter335-rubble-')?2:key==='north336-rail-panel'||key===
'north336-rail-post'?3:key==='perimeter336-east-tile-coping'?4:0;const sash=trimRule(key),yannanColour=yannanFinishes.get(key);const namedRoof=
/roof|tile|eave|ridge|gable|coping/i.test(key)&&!/light|glass|door|window|pane|joint|shadow|solar/i.test(key);let lastId=-1,palette,factor;for(let i=0;i<rows.length;
i+=28){if((key==='water3-bridge309-top-472'||key==='water3-bridge309-shell-472')&&rows[i+21]===472)rows.set(M.color('#bdb8aa'),i+16);if(key==='water-edge')rows.set(
M.color('#727467'),i+16);if(key.startsWith('water280-ground-section-'))rows.set(M.color('#73766a'),i+16);if(yannanColour)rows.set(yannanColour,i+16);if(key===
'site-walk-yannan-guide'||key==='site-walk-health-88-guide')rows[i+19]=15;if(key==='teaching-court-bridge')rows[i+19]=16;if(wallFinish)rows[i+19]=wallFinish===4&&
rows[i+20]===29?3:wallFinish;if(/^(?:studentcenter195-side-stairs-(?:north|south)-box|new-sun-court-(?:north|south)-risers)$/.test(key)&&rows[i+20]===24)rows[i+
19]=9;if(key==='site-walk-hall-stone-1')rows[i+19]=10;if(key==='site-walk-hall-stone-3')rows[i+19]=11;if(key==='site-walk-hall-stone-0'||key===
'site-walk-hall-stone-2')rows[i+19]=12;if(key==='alumni-spring-dish'||key==='alumni-spring-lip')rows[i+19]=13;if(key==='alumni-spring-nozzle')rows[i+19]=14;if(
key==='new-sun-tablet-wing-glass'&&rows[i+20]===5)rows[i+19]=6;if(key==='new-sun-tablet-wing-brick'&&rows[i+20]===31)rows[i+19]=8;if(key===
'nongyuan133-focus-north-door-fascia'&&rows[i+20]===31&&rows[i+21]===133)rows[i+19]=9;if(key==='new-sun-tablet-wing-sill'&&rows[i+20]===62)rows[i+19]=7;const id=
rows[i+21],mat=rows[i+20];if(id!==lastId){lastId=id;palette=finishes.get(id);factor=roof.get(id);}
if(!palette&&(!factor||(!namedRoof&&mat!==25)))continue;if(palette){const rgb=Math.round(rows[i+16]*255)*65536+Math.round(rows[i+17]*255)*256+Math.round(rows[i+
18]*255);const col=palette.get(mat*16777216+rgb);if(col){rows[i+16]=col[0];rows[i+17]=col[1];rows[i+18]=col[2];if(mat===5)rows[i+19]=5;}
if(sash&&sash[0]===id&&mat===5)rows[i+19]=6;}
if(factor&&(mat===25||namedRoof&&(mat===18||mat===19||mat===24||mat===35||mat===36))){for(let k=0;k<3;k++)rows[i+16+k]=Math.min(1,rows[i+16+k]*factor[k]);}}}
function trimRule(key){return rules.find(r=>r[1].test(key));}
function bevelSpec(key,rows){const rule=trimRule(key);if(!rule||!rows.length)return null;const max=[0,0,0];for(let i=0;i<rows.length;i+=28){if(rows[i+21]!==rule[
0]||![2,5,6,9,10,18,20,21,24,26,28,29,30,35].includes(rows[i+20]))return null;for(let k=0;k<3;k++){const a=i+4*k;max[k]=Math.max(max[k],Math.hypot(rows[a],rows[
a+1],rows[a+2]));}}
return max.every(v=>Number.isFinite(v)&&v>0)?max.map(v=>Math.min(.085,rule[2]/v)):null;}
function bevelBox(r){const g=new G.Geometry(),p=(s,flat)=>s.map((v,k)=>v*(.5-(flat.includes(k)?0:r[k])));function face(points,out){const n=M.cross(M.sub(points[
1],points[0]),M.sub(points[2],points[0]));if(M.dot(n,out)<0)points.reverse();const axis=out.map(Math.abs).indexOf(Math.max(...out.map(Math.abs)));function uv(v){
return axis===0?[.5-v[2]*Math.sign(out[0]),.5+v[1]]:axis===1?[.5+v[0],.5-v[2]*Math.sign(out[1])]:[.5+v[0]*Math.sign(out[2]),.5+v[1]];}
for(let j=1;j+1<points.length;j++){const tri=[points[0],points[j],points[j+1]];g.tri(...tri,tri.map(uv));}}
for(let a=0;a<3;a++)for(const s of [-1,1]){const b=(a+1)%3,c=(a+2)%3,out=[0,0,0];out[a]=s;face([[-1,-1],[1,-1],[1,1],[-1,1]].map(([i,j])=>{const v=out.slice();v[
b]=i;v[c]=j;return p(v,[a]);}),out);}
for(let free=0;free<3;free++)for(const a of [-1,1])for(const b of [-1,1]){const i=(free+1)%3,j=(free+2)%3,o=[0,0,0];o[i]=a;o[j]=b;const corner=(s,flat)=>{const v=
o.slice();v[free]=s;return p(v,[flat]);};face([corner(-1,i),corner(1,i),corner(1,j),corner(-1,j)],o);}
for(const x of [-1,1])for(const y of [-1,1])for(const z of [-1,1]){const s=[x,y,z];face([p(s,[0]),p(s,[1]),p(s,[2])],s);}
return g;}
function fitCrowns(key,rows,spatial,geometry){const survey=fitSurveyCrowns(key,rows,spatial,geometry);const fitted=Y.ZhaiCourtyardTrees?.fit(key,survey?.data||
rows,survey?.spatial||spatial,geometry)||survey;const west=Y.WestPathBroadleaf?.fit(key,fitted?.data||rows,fitted?.spatial||spatial)||fitted;const lawn=Y.ScienceTwoLawnTrees?.fit(
key,west?.data||rows,west?.spatial||spatial,geometry)||west;let fittedTrees=lawn;for(const trees of [Y.YingjiePlazaTrees,Y.JiayuanStreetTrees,Y.QiudebaLawnTree]){
fittedTrees=trees?.fit(key,fittedTrees?.data||rows,fittedTrees?.spatial||spatial,geometry)||fittedTrees;}
if(Y.LibraryPolish?.fitTrees)fittedTrees=Y.LibraryPolish.fitTrees(key,fittedTrees?.data||rows,fittedTrees?.spatial||spatial,geometry)||fittedTrees;if(Y.NewSunPolish?.fitTrees)fittedTrees=
Y.NewSunPolish.fitTrees(key,fittedTrees?.data||rows,fittedTrees?.spatial||spatial,geometry)||fittedTrees;if(Y.CampusRoadVegetationPolish?.fitTreeRows)fittedTrees=
Y.CampusRoadVegetationPolish.fitTreeRows(key,fittedTrees?.data||rows,fittedTrees?.spatial||spatial,geometry)||fittedTrees;return fittedTrees;}
function fitSurveyCrowns(key,rows,spatial,geometry){if(!key.startsWith('tree46-')||!crownShapes)return null;const whiteTrunks=key.endsWith('-wood')&&Y.YannanRoadside?.whiteTrunks;
const indices=[];for(let i=0;i<rows.length;i+=28)if((whiteTrunks&&whiteTrunks.has(rows[i+21]))||crownShapes.has(rows[i+21])||fittedPlantings.has(rows[i+21])||
rows[i+21]===islandBankTree.id||rows[i+21]===Y.LinhuCourt?.pineId||rows[i+21]===Y.KangqiaoBankPlants?.treeId)indices.push(i);if(!indices.length)return null;
const out=rows.slice(),bounds=spatial.slice(),changed=new Float32Array(indices.length*28);for(const [n,i]of indices.entries()){if(whiteTrunks&&whiteTrunks.has(
rows[i+21]))out[i+22]=6;const shape=crownShapes.get(rows[i+21]);if(shape){const [yaw,sx,sz]=shape,h=rows[i+5];out.set(M.transform([rows[i+12],rows[i+13],rows[i+
14]],[h*sx,h,h*sz],yaw),i);}
const planting=fittedPlantings.get(rows[i+21]);if(planting){const [x,z]=planting;out[i+12]=x;out[i+13]=Y.Landscape42.elevation(x,z);out[i+14]=z;}
if(rows[i+21]===islandBankTree.id){const [x,z]=islandBankTree.point,cos=Math.cos(islandBankTree.lean),sin=Math.sin(islandBankTree.lean);for(const j of [i,i+4,i+
8]){const dx=out[j],dy=out[j+1];out[j]=cos*dx+sin*dy;out[j+1]=cos*dy-sin*dx;}
out[i+12]=x;out[i+13]=Y.Landscape42.elevation(x,z);out[i+14]=z;}
if(rows[i+21]===Y.LinhuCourt?.pineId){const [x,z]=Y.LinhuCourt.pinePoint();out[i+12]=x;out[i+13]=Y.Landscape42.elevation(x,z);out[i+14]=z;}
if(rows[i+21]===Y.KangqiaoBankPlants?.treeId)Y.KangqiaoBankPlants.fitRow(key,out,i);if(shape||rows[i+21]===islandBankTree.id)out[i+19]=7;changed.set(out.subarray(
i,i+28),n*28);}
const updated=Y.Visibility.prepare(changed,geometry);indices.forEach((i,n)=>bounds.set(updated.subarray(n*5,n*5+5),i/28*5));return {data:out,spatial:bounds,
count:rows.length/28};}
function filterTrees(key,rows,spatial){if(!data||!key.startsWith('tree46-'))return null;const replace=id=>replacedTrees.has(id)||Y.LibraryPolish?.clearedTreeIds?.has(
id)||Y.NewSunPolish?.clearedTreeIds?.has(id)||(id===850266&&key==='tree46-broad-3-wood'&&crownShapes.has(id));let kept=0;for(let i=21;i<rows.length;i+=28)if(!replace(
rows[i]))kept++;if(kept===rows.length/28)return null;if(!kept)throw Error('Tree replacement emptied an original bucket');const out=new Float32Array(kept*28),
bounds=new Float32Array(kept*5);for(let i=0,j=0;i<rows.length/28;i++){if(replace(rows[i*28+21]))continue;out.set(rows.subarray(i*28,i*28+28),j*28);bounds.set(
spatial.subarray(i*5,i*5+5),j++*5);}
return {data:out,spatial:bounds,count:kept};}
function filterPosts(key,rows,spatial){if(key==='plane'||key==='cyl32_1'){const removed=[];for(let i=0;i<rows.length;i+=28)if(rows[i+21]===1116||Y.PavilionEaves?.legacyName(
key,rows,i))removed.push(i);const fit=withoutRows(rows,null,spatial,removed);return fit&&{data:fit.data,spatial:fit.spatial,count:fit.count};}
if(key==='cyl8_1'){if(!data)return null;const removed=[];for(let i=0;i<rows.length;i+=28)
if(rows[i+21]===289&&rows[i+20]===29&&Math.abs(Math.hypot(rows[i],rows[i+1],rows[i+2])-.008)<1e-5)removed.push(i);const fit=withoutRows(rows,null,spatial,
removed);return fit&&{data:fit.data,spatial:fit.spatial,count:fit.count};}
if(key!=='north336-rail-post'||rows.length<56)return null;const words=new Uint32Array(rows.buffer,rows.byteOffset,rows.length);const bounds=new Uint32Array(
spatial.buffer,spatial.byteOffset,spatial.length);const keep=[];for(let i=0;i<rows.length/28;i++){let same=i>0;for(let j=0;same&&j<28;j++)same=words[i*28+j]===
words[(i-1)*28+j];for(let j=0;same&&j<5;j++)same=bounds[i*5+j]===bounds[(i-1)*5+j];if(!same)keep.push(i);}
if(keep.length===rows.length/28)return null;const out=new Float32Array(keep.length*28),space=new Float32Array(keep.length*5);keep.forEach((i,n)=>{out.set(rows.subarray(
i*28,(i+1)*28),n*28);space.set(spatial.subarray(i*5,(i+1)*5),n*5);});return {data:out,spatial:space,count:keep.length};}
function bankWillowBoughs(tree,anchors,variant,tipHeight){const groups=[];for(const [root,c,s]of anchors){const group=groups.find(g=>Math.hypot(...M.sub(g.root,
root))<.038);if(group){group.dx+=c;group.dz+=s;}else groups.push({root,dx:c,dz:s});}
const broad=variant===4,island=variant===3;function stem(mesh,a,b,r0,r1,sides){const axis=M.norm(M.sub(b,a)),right=M.norm(M.cross(axis,Math.abs(axis[1])>.9?[1,0,
0]:[0,1,0])),up=M.cross(axis,right);const vertex=(p,r,i)=>{const ang=2*Math.PI*i/sides;return M.add(p,M.add(M.mul(right,r*Math.cos(ang)),M.mul(up,r*Math.sin(ang))));
};for(let i=0;i<sides;i++)mesh.quad(vertex(a,r0,i),vertex(a,r0,i+1),vertex(b,r1,i+1),vertex(b,r1,i));}
for(let k=0;k<groups.length;k++){const {root,dx,dz}=groups[k],size=Math.hypot(dx,dz),c=dx/size,s=dz/size;const rng=M.rng(41263+variant*719+k*517);const wet=M.clamp(
((island?c:-.165*c-.986*s)+.38)/1.20,0,1);const reach=.082+.085*rng()+wet*(island?.31:broad?.205:.158);const arch=.022+.040*rng(),sag=.039+.067*rng(),curve=(rng(
)-.5)*.135;const pos=(t,side=0,rise=0)=>{const u=reach*t,across=curve*t*t+side;return [root[0]+c*u-s*across,root[1]+arch*Math.sin(t*Math.PI)-sag*t*t+rise,root[2]+
s*u+c*across];};const stems=[],fans=[];const radius=.0032+.0023*rng();for(let j=0;j<4;j++)stems.push([pos(j*.135),pos((j+1)*.135),radius*(1-j*.185),radius*(.815-
j*.185)]);const spread=(broad?.132:island?.118:.095)*(.72+.45*rng());for(let j=0;j<9;j++){const tier=j%3,side=(Math.floor(j/3)-1)*spread+(rng()-.5)*spread*.40;
const t=.29+.25*tier+.12*rng(),start=pos(t*.36,side*.21);const forkT=Math.min(1,t+.15+.12*rng());const origin=pos(Math.min(1,forkT+.075),side*1.13,-.038-.038*
rng());const extra=.025+.053*rng(),sway=(rng()-.5)*.040+side*.17;const x=origin[0]+c*extra-s*sway,z=origin[2]+s*extra+c*sway;const terminal=tipHeight(x,z,j%5);
const layer=tier===2?1:tier===1?.83+.15*rng():.47+.27*rng();const short=Math.min(origin[1]-.095,.29+.21*rng());const floor=island&&wet<.35?Math.max(terminal,
.205):terminal;const waterward=M.clamp((wet-.05)*2.20,0,1);const y=Math.max(floor,short+(floor-short)*waterward*layer);const half=(broad?.097:island?.091:.081)*
(.83+.39*rng());const ang=(rng()-.5)*.83,twist=(rng()-.50)*.48;fans.push({origin:start,end:[x,y,z],sway,half,ang,twist,phase:.018+.11*rng(),band:.66+.18*rng(),j});
}
for(let lod=0;lod<3;lod++){const wood=lod?tree.wood.qualityLods[lod-1]:tree.wood,leaves=lod?tree.light.qualityLods[lod-1]:tree.light;function fineStem(a,b,r0,r1){
const by=M.norm(M.sub(b,a)),edge=M.norm(M.cross(by,Math.abs(by[1])>.90?[c,0,s]:[0,1,0]));wood.quad(M.add(a,M.mul(edge,-r0)),M.add(b,M.mul(edge,-r1)),M.add(b,M.mul(
edge,r1)),M.add(a,M.mul(edge,r0)));}
if(!lod){for(let j=0;j<4;j++)stem(wood,...stems[j],4);}else {for(let j=0;j<4;j+=2){const a=stems[j],b=stems[j+1];if(lod===1)stem(wood,a[0],b[1],a[2],b[3],3);
else fineStem(a[0],b[1],a[2],b[3]);}}
for(const fan of fans){const {origin,end,sway,half,ang,twist,phase,band,j}=fan;if(lod===1&&j%3===0||lod===2&&![1,2,5,8].includes(j))continue;const steps=lod===2?
2:lod===1?3:6;function section(t){const e=1-(1-t)**3,w=half*(.39+.79*Math.sin(Math.PI*(.11+.78*t)))*(1-.41*t+wet*.59*t);const az=ang+twist*t,sideX=-s*Math.cos(
az)+c*Math.sin(az),sideZ=c*Math.cos(az)+s*Math.sin(az);const curl=Math.sin(t*Math.PI*1.26)*sway*.28;const cx=origin[0]+(end[0]-origin[0])*e-s*curl,cz=origin[2]+
(end[2]-origin[2])*e+c*curl;const cy=origin[1]+(end[1]-origin[1])*(.14*t+.86*t*t)+.036*Math.sin(Math.PI*t);return [[cx-w*sideX,cy,cz-w*sideZ],[cx+w*sideX,cy,cz+
w*sideZ]];}
const pairs=Array.from({length:steps+1},(_,i)=>section(i/steps));const normals=pairs.map(([a,b],i)=>[0,1].map(j=>M.norm(M.cross(M.sub(b,a),M.sub(pairs[Math.min(
steps,i+1)][j],pairs[Math.max(0,i-1)][j])))));for(let i=0;i<steps;i++){const y=-8+(i/steps)**1.42,v=-8+((i+1)/steps)**1.42,[a,b]=pairs[i],[d,q]=pairs[i+1],right=
phase+band;leaves.tri(a,b,q,[[phase,y],[right,y],[right,v]],[...normals[i],normals[i+1][1]]);leaves.tri(a,q,d,[[phase,y],[right,v],[phase,v]],[normals[i][0],
normals[i+1][1],normals[i+1][0]]);}
if(lod===1?j!==5:j!==1&&j!==5&&j!==8)continue;const segments=lod===2?4:lod===1?6:9;let a=origin;for(let i=1;i<=segments;i++){const t=i/segments,edge=section(t),
b=M.lerp(edge[0],edge[1],j===5?.18:.83);if(!lod&&i>1)fineStem(a,b,.0008*(1-.56*(i-1)/segments),.0008*(1-.56*t));for(const sign of [-1,1]){const node=M.lerp(a,b,
sign<0?.29:.69),lean=sign*(.012+.008*Math.sin(i*1.45+j)**2);const mid=[node[0]-s*lean*.58,node[1]-.009,node[2]+c*lean*.58];const tip=[node[0]-s*lean,node[1]-
.031-.012*t,node[2]+c*lean];const w=.0031*(1-.33*t),l=[mid[0]+c*w,mid[1],mid[2]+s*w],r=[mid[0]-c*w,mid[1],mid[2]-s*w];const uv=[[0,-2],[.5,-1.4],[1,-2]];leaves.tri(
node,l,tip,uv);leaves.tri(node,tip,r,uv);}
a=b;}}}}
return tree;}
function westShoreWillow(id){const bank=Y.WillowWestShore?.profile(id);if(!bank)return null;const source=bank.gateTree||boatWillow;return willowRoots.has(source)&&
(!bank.gateTree||Y.CijiWillowBank?.profiles.has(source))?bank:null;}
function willowGeometry(variant,profile){const landing=variant===3&&willowRoots.get(boatWillow);const island=landing&&Y.CAMPUS.features.find(f=>f.properties.id===
'precinct/531')?.geometry;function terminalHeight(x,z,n){const h=landing.height,q=[landing.point[0]+x*h,landing.point[1]+z*h];const bank=island.coordinates[0],
onLand=Y.Footprints.inside(q,island);const distance=Math.min(...bank.slice(1).map((b,j)=>Y.Footprints.distSegment(q,bank[j],b)));const wet=M.clamp((.30+(onLand?
-distance:distance))/.75,0,1);const dry=.042+.014*n,water=(.5+.085+.048*n-Y.Landscape42.elevation(...landing.point))/h;return dry+(water-dry)*wet;}
const tree=Y.Trees46.geometry('willow',variant);if(profile)Y.CijiWillowBank.deform(tree,profile);const wood=tree.wood.v,anchors=[];for(let a=0;a<16;a++){const angle=
a*Math.PI/8,c=Math.cos(angle),s=Math.sin(angle);let best=-Infinity,pt;for(let i=0;i<wood.length;i+=8){const x=wood[i],y=wood[i+1],z=wood[i+2];if(y<.55||y>.91)continue;
const score=x*c+z*s-Math.abs(z*c-x*s)*.6;if(score>best){best=score;pt=[x,y,z];}}
if(pt)anchors.push([pt,c,s]);}
if(profile||island){const tip=profile?(x,z,n)=>Y.CijiWillowBank.tipHeight(profile,x,z,n):terminalHeight;return bankWillowBoughs(tree,anchors,variant,tip);}
for(let lod=0;lod<3;lod++){const leaves=lod?tree.light.qualityLods[lod-1]:tree.light,twigs=lod?tree.wood.qualityLods[lod-1]:tree.wood;const rand=M.rng(12791+
variant*137);for(const [p,c,s]of anchors)for(let n=0;n<4;n++){const reach=.032+rand()*.065,drop=.23+rand()*.23,fan=(rand()-.5)*.11;const at=t=>[p[0]+c*reach*
Math.sin(t*1.75)-s*fan*t,p[1]+.018*Math.sin(t*3)-drop*t*t,p[2]+s*reach*Math.sin(t*1.75)+c*fan*t];if(lod&&n%(lod+1))continue;const steps=lod?4:7;for(let j=0;j<
steps;j++){const a=at(j/steps),b=at((j+1)/steps),w=(1-j/steps*.7)*.0016;const edge=(v,k)=>[v[0]-s*k,v[1],v[2]+c*k];twigs.quad(edge(a,-w),edge(b,-w*.8),edge(b,w*
.8),edge(a,w));for(const side of [-1,1]){const tip=edge(b,side*(.016+.009*Math.sin(j*2+n))),mid=M.lerp(a,tip,.46);tip[1]-=.023;const u=[mid[0]-c*.005,mid[1],mid[
2]-s*.005],v=[mid[0]+c*.005,mid[1],mid[2]+s*.005];const sample=[[0,-2],[.5,-1.4],[1,-2]];leaves.tri(a,u,tip,sample);leaves.tri(a,tip,v,sample);}}}
const fanRand=M.rng(71033+variant*79);for(const [p,c,s]of anchors)for(let n=0;n<5;n++){const side=(n-2)*.043+(fanRand()-.5)*.033,reach=.064+fanRand()*.105,drop=
.24+fanRand()*.245;const width=.047+fanRand()*.052,twist=(fanRand()-.5)*1.3,offset=fanRand()*.035;const shore=profile?M.clamp((-.165*c-.986*s+.42)/1.20,0,1):
variant===3?Math.max(0,(c+.4)/1.4):0;const overhang=shore*(profile?.16+.012*n:.34+.035*n),tipReach=reach*Math.sin(Math.PI*.78)-offset+overhang;let fall=drop;if(
profile&&shore>.08){const fan=side*1.19,x=p[0]+c*tipReach-s*fan,z=p[2]+s*tipReach+c*fan;const terminal=Y.CijiWillowBank.tipHeight(profile,x,z,n);fall+=M.clamp((
shore-.08)*1.85,0,1)*Math.max(0,p[1]-drop-terminal);}else if(island&&shore>.12){const fan=side*1.19,x=p[0]+c*tipReach-s*fan,z=p[2]+s*tipReach+c*fan;fall+=Math.min(
1,shore*1.55)*Math.max(0,p[1]-drop-terminalHeight(x,z,n));}
if(lod&&n%(lod===1?2:3))continue;const count=lod===2?2:lod===1?3:5;function edge(t,sign){const bulge=Math.sin(Math.PI*t*.78),fan=side*(.25+.94*t),w=width*(.38+
.73*Math.sin(Math.PI*(.11+.74*t)));const cc=Math.cos(twist*t),ss=Math.sin(twist*t),run=reach*bulge-offset+overhang*(1-(1-t)**3);return [p[0]+c*run-s*fan+sign*w*
(-s*cc+c*ss),p[1]+.028*Math.sin(3*t)-fall*(.26*t+.74*t*t),p[2]+s*run+c*fan+sign*w*(c*cc+s*ss)];}
const pairs=Array.from({length:count+1},(_,j)=>[edge(j/count,-1),edge(j/count,1)]);const normals=profile&&pairs.map(([l,r],j)=>{const prior=pairs[Math.max(0,j-1)],
next=pairs[Math.min(count,j+1)],width=M.sub(r,l);return [0,1].map(k=>M.norm(M.cross(width,M.sub(next[k],prior[k]))));});for(let j=0;j<count;j++){const t=j/count,
u=(j+1)/count,[a,b]=pairs[j],[d,c0]=pairs[j+1];leaves.tri(a,b,c0,[[0,-8+t],[1,-8+t],[1,-8+u]],normals&&[...normals[j],normals[j+1][1]]);leaves.tri(a,c0,d,[[0,-8+
t],[1,-8+u],[0,-8+u]],normals&&[normals[j][0],normals[j+1][1],normals[j+1][0]]);}}}
return tree;}
function treadCount(id,length){return Math.max(1,Math.round(length/(id===438?.60:.34)));}
const apronSpans=8;const stairStreets=new Map([[506,205],[513,77],[621,77],[704,27],[714,158]]);function streetApron(id,width,segment){const street=Y.CAMPUS?.features?.find(
f=>f.properties.pickId===stairStreets.get(id));if(!street||street.properties.tags?.highway!=='service')return null;const {a,dx,dz,ux,uz,length,count}=segment,
points=street.geometry.coordinates;const node=points.findIndex(p=>Math.hypot(p[0]-a[0]-dx,p[1]-a[1]-dz)<.001);if(node<1||node>=points.length-1)return null;const ribbon=
G.ribbon(points,street.properties.width,.12).v;const local=i=>[(ribbon[i]-a[0])*ux+(ribbon[i+2]-a[1])*uz,-(ribbon[i]-a[0])*uz+(ribbon[i+2]-a[1])*ux];let first=
length;for(const j of [node-1,node])for(const [i,k]of [[0,8],[40,16]]){const p=local(j*48+i),q=local(j*48+k);if(Math.abs(p[1])<=width/2&&p[0]>0)first=Math.min(
first,p[0]);if(Math.abs(q[1])<=width/2&&q[0]>0)first=Math.min(first,q[0]);for(const side of [-width/2,width/2]){const f=(side-p[1])/(q[1]-p[1]),s=p[0]+(q[0]-p[0])*
f;if(f>=0&&f<=1&&s>0)first=Math.min(first,s);}}
const stop=Math.floor(first*count/length);if(stop<2||stop>=count)return null;return {stop,road:street.properties.pickId,node};}
function prepareSteps(id,width,line){const halfWidth=id===704?width*.5:width*.5-.035,segments=[];for(let i=1;i<line.length;i++){const a=line[i-1],b=line[i],dx=b[
0]-a[0],dz=b[1]-a[1],length=Math.hypot(dx,dz);if(length<.1)continue;const ux=dx/length,uz=dz/length,count=treadCount(id,length);const segment={a,dx,dz,length,ux,
uz,count,startOffset:0,endOffset:0};const prior=segments.at(-1);if(prior){const cross=prior.ux*uz-prior.uz*ux,dot=prior.ux*ux+prior.uz*uz;const offset=halfWidth*
cross/(1+dot);if(Math.abs(offset)<Math.min(prior.length/prior.count,length/count)){prior.endOffset=-offset;segment.startOffset=offset;}}
segments.push(segment);}
const apron=segments.length===1&&stairStreets.has(id)?streetApron(id,width,segments[0]):null;return {id,halfWidth,segments,apron};}
function stepSurface(run,grade=null){const g=new G.Geometry(),original=Y.Landscape42.walkElevation||Y.Landscape42.elevation;const level=grade?(x,z)=>original(x,
z)+grade(x,z):original;let previous=null;for(const {a,dx,dz,ux,uz,count,startOffset,endOffset}of run.segments){const point=(j,side,h)=>{const shift=j===0?
startOffset:j===count?endOffset:0,t=j/count;return [a[0]+t*dx+side*(ux*shift-uz*run.halfWidth),h,a[1]+t*dz+side*(uz*shift+ux*run.halfWidth)];};const stop=run.apron?.stop??
count;for(let j=0;j<stop;j++){const t=j/count,u=(j+1)/count;const start=level(a[0]+t*dx,a[1]+t*dz),end=level(a[0]+u*dx,a[1]+u*dz);const h=Math.max(start,end)+
.139;const left=point(j,1,h),right=point(j,-1,h),endLeft=point(j+1,1,h),endRight=point(j+1,-1,h);if(run.apron&&j===stop-1){for(let k=0;k<apronSpans;k++){const lo=
2*k/apronSpans-1,hi=2*(k+1)/apronSpans-1;const near=point(j+1,lo,0),far=point(j+1,hi,0);near[1]=level(near[0],near[2])+.12;far[1]=level(far[0],far[2])+.12;g.quad(
point(j,lo,previous),point(j,hi,previous),far,near);}
break;}
if(end<start)g.quad(endLeft,endRight,right,left);else g.quad(right,left,endLeft,endRight);if(previous!==null&&Math.abs(h-previous)>.002){const otherRight=[right[
0],previous,right[2]],otherLeft=[left[0],previous,left[2]];if(h>previous)g.quad(left,right,otherRight,otherLeft);else g.quad(otherRight,otherLeft,left,right);}
previous=h;}}
return g;}
function gradedSteps(key,grade){const run=stepRuns?.[Number(key.slice('site-steps-'.length))];return run&&stepSurface(run,grade);}
function straightTreadCut(id){const run=stepRuns?.find(run=>run?.id===id);if(run?.segments.length!==1)return null;const {a,dx,dz,ux,uz}=run.segments[0],nx=-uz*
run.halfWidth,nz=ux*run.halfWidth;const t=run.apron?run.apron.stop/run.segments[0].count:1;const x0=a[0]-.001*ux,z0=a[1]-.001*uz,x1=a[0]+t*dx,z1=a[1]+t*dz;const extra=
run.id===704?.001:0,sideX=nx-uz*extra,sideZ=nz+ux*extra;const pad=run.apron?0:.001;return [[x0-sideX,z0-sideZ],[x1+pad*ux-sideX,z1+pad*uz-sideZ],[x1+pad*ux+
sideX,z1+pad*uz+sideZ],[x0+sideX,z0+sideZ]];}
function treadHeight(x,z){if(!data||!Y.CampusTerrain?.ready)return null;let best=null;const ground=(a,b)=>(Y.Landscape42.walkElevation||Y.Landscape42.elevation)(
a,b)+Y.CampusTerrain.height(a,b);for(const run of stepRuns){if(!run)continue;for(const {a,dx,dz,length,ux,uz,count,startOffset,endOffset}of run.segments){const px=
x-a[0],pz=z-a[1],side=(-px*uz+pz*ux)/run.halfWidth,along=px*ux+pz*uz;if(Math.abs(side)>1||along<side*startOffset||along>length+side*endOffset)continue;const j=M.clamp(
Math.floor(along*count/length),0,count-1),t=j/count,u=(j+1)/count;if(run.apron&&j>=run.apron.stop)continue;let h=Math.max(ground(a[0]+t*dx,a[1]+t*dz),ground(a[0]+
u*dx,a[1]+u*dz))+.139;if(run.apron&&j===run.apron.stop-1){const p=(j-1)/count,prev=Math.max(ground(a[0]+p*dx,a[1]+p*dz),ground(a[0]+t*dx,a[1]+t*dz))+.139;const ex=
a[0]+u*dx,ez=a[1]+u*dz,nx=-uz*run.halfWidth,nz=ux*run.halfWidth;const across=(side+1)*apronSpans/2,k=Math.min(apronSpans-1,Math.floor(across));const lo=2*k/
apronSpans-1,hi=2*(k+1)/apronSpans-1;const left=ground(ex+hi*nx,ez+hi*nz)+.12,right=ground(ex+lo*nx,ez+lo*nz)+.12;const f=along*count/length-j,w=Math.min(f,
across-k);h=(1-f)*prev+w*left+(f-w)*right;}
best=Math.max(best??-Infinity,h);}}
return best;}
function courtHeight(x,z){const court=data?.court;if(!court||x<11||x>35||z<-108||z>-87)return null;if(!Y.Footprints.insideRing([x,z],court.edge.concat(court.rear,
[court.edge[0]])))return null;return (Y.CampusTerrain?.objectHeight(court.id,x,z)||0)+court.surface;}
function emitIslandBridge(engine){const feature=Y.CAMPUS.features.find(f=>f.properties.id==='heritage/lake-flat-bridge');if(!feature)return;const [x,z]=feature.properties.centre,
id=feature.properties.pickId,length=7.15;const add=(key,g,position,scale,colour)=>engine.add('site-flat-bridge-'+key,g,M.transform(position,scale,0),colour,[10,
id,0,0]);Y.IslandBridgeStonework?.emit(engine,x,z,id);const stone=new G.Geometry(),bankSoil=new G.Geometry(),random=M.rng(1110);for(const bank of [-1,1])for(
const side of [-1,1]){const grid=[];for(const u of [1.37,2.1,3.2,4.45,5.22,5.95]){const taper=M.clamp((5.95-u)/1.35,0,1);grid.push([[-.44,.28],[-.08,.60],[.34,
.79],[.78,.91],[1.54,.78],[3.3,0]].map(([d,cap],i)=>{const px=x+side*u,pz=z+bank*(length/2+d),land=Y.Landscape42.elevation(px,pz)+.022;const shoulder=i===5?land:
Math.max(land,cap+.055*Math.sin(u*2.1+bank));return [px,land+taper*(shoulder-land),pz];}));}
for(let i=1;i<grid.length;i++)for(let j=1;j<grid[i].length;j++){const a=grid[i-1],b=grid[i],quad=[a[j-1],a[j],b[j],b[j-1]];if(side*bank<0)quad.reverse();
bankSoil.quad(...quad);}}
engine.add('site-walk-island-abutments',bankSoil,M.identity(),'#a6ad93',[0,id,0,0]);for(const bank of [-1,1])for(const side of [-1,1])for(let row=0;row<2;row++){
let offset=1.5+.17*row;while(offset<5.1){const width=Math.min(5.24-offset,.63+random()*.73),cx=side*(offset+width*.5),cz=bank*(length/2-.10+.42*row+(random()-.5)*
.28),base=.17+row*.36,height=.42+random()*.20;const ring=Array.from({length:8},(_,i)=>{const a=i*Math.PI/4+(random()-.5)*.21;return [Math.cos(a)*width*(.52+
random()*.06),Math.sin(a)*(.36+random()*.12)];});const lower=ring.map(([u,v])=>[cx+u*.86,base,cz+v*.85]);const waist=ring.map(([u,v])=>[cx+u,base+height*(.49+
random()*.15),cz+v]);const top=ring.map(([u,v])=>[cx+u*.83,base+height*(.87+random()*.13),cz+v*.78]);for(let i=0;i<8;i++){const j=(i+1)%8;stone.quad(lower[i],
waist[i],waist[j],lower[j]);stone.quad(waist[i],top[i],top[j],waist[j]);stone.tri([cx,base+height,cz],top[j],top[i]);}
offset+=width*.93;}}
add('banks',stone,[x,0,z],[1,1,1],'#a5a69a');const island=Y.CAMPUS.features.find(f=>f.properties.id==='precinct/531');if(island)emitBridgeForsythia(engine,x,z,
island.properties.pickId);}
function emitBridgeForsythia(engine,bridgeX,bridgeZ,owner){const wood=new G.Geometry(),leaves=new G.Geometry(),flowers=new G.Geometry(),random=M.rng(1110849);
wood.plantSeasons=15;leaves.plantSeasons=6;flowers.plantSeasons=1;function cane(a,b,r,s){const dir=M.norm(M.sub(b,a)),u=M.norm(M.cross(dir,[0,0,1])),v=M.cross(
dir,u);const sides=[u,v,M.mul(u,-1),M.mul(v,-1)];for(let i=0;i<4;i++){const c=sides[i],d=sides[(i+1)%4];wood.quad(M.add(a,M.mul(c,r)),M.add(a,M.mul(d,r)),M.add(
b,M.mul(d,s)),M.add(b,M.mul(c,s)));}}
function node(p,angle){const out=[Math.cos(angle),.22,Math.sin(angle)],side=[-out[2],0,out[0]];for(const sign of [-1,1]){const length=.068+.025*random(),axis=M.norm(
M.add(M.mul(side,sign),M.mul(out,.5)));const point=(lengthwise,width,rise)=>M.add(p,M.add(M.mul(axis,lengthwise),M.add(M.mul(out,width),[0,rise,0])));const tip=
point(length,0,.006),a=point(length*.43,-.017,.012),b=point(length*.43,.017,.014);leaves.tri(p,a,tip);leaves.tri(p,tip,b);}
bloom(p,out,side);if(random()<.72){const back=M.mul(side,-1),across=[-back[2],0,back[0]];bloom(M.add(p,M.mul(out,.019)),back,across);}}
function bloom(p,out,side){const bell=M.add(p,M.mul(out,.014)),up=M.norm(M.cross(side,out)),roll=random()*Math.PI;for(let i=0;i<4;i++){const a=roll+i*Math.PI/2,
axis=M.add(M.mul(up,Math.cos(a)),M.mul(side,Math.sin(a)));const across=M.cross(axis,out),lip=M.add(bell,M.mul(axis,.009));const tip=M.add(M.add(bell,M.mul(axis,
.016)),M.mul(out,.004));const left=M.add(lip,M.mul(across,.0036)),right=M.add(lip,M.mul(across,-.0036));flowers.tri(p,left,tip);flowers.tri(p,tip,right);}}
for(let i=0;i<15;i++){const angle=i*2.399+.35*random(),out=[Math.cos(angle),0,Math.sin(angle)],side=[-out[2],0,out[0]];const height=.71+.70*random(),reach=.46+
.67*random(),bend=(random()-.5)*.39;const root=.07+.26*random(),fall=.27+.52*random();const at=t=>M.add(M.mul(out,root+reach*t*(.26+.74*t)),M.add(M.mul(side,
bend*t),[0,height*Math.sin(Math.PI*t*.62)-fall*t*t*t,0]));let lower=at(0);for(let j=1;j<=9;j++){const t=j/9,upper=at(t);cane(lower,upper,.015-.010*(j-1)/9,.015-
.010*t);lower=upper;if(j<3)continue;node(upper,angle+j*.87);const sign=j%2?-1:1,twig=M.add(M.mul(side,sign*(.19+.16*random())),M.mul(out,.14));let last=upper;
for(let k=1;k<=4;k++){const s=k/4,p=M.add(upper,M.add(M.mul(twig,s),[0,.21*s-.11*s*s,0]));cane(last,p,.005-.002*(k-1)/4,.005-.002*s);node(p,angle+sign*(.72+.27*
k));last=p;}}}
for(const [dx,dz,scale,yaw]of [[2.7,5.8,.93,.4],[3.9,6.6,1.07,2.7],[4.1,4.8,1.03,.9],[5.7,6.0,1.2,4.1],[6.7,5.8,.87,1.8]]){const x=bridgeX+dx,z=bridgeZ+dz;const matrix=
M.transform([x,Y.Landscape42.elevation(x,z)+.018,z],[scale,scale,scale],yaw);engine.add('site-forsythia-canes',wood,matrix,'#77664b',[6,owner,0,0]);engine.add(
'site-forsythia-leaves',leaves,matrix,'#64843f',[45,owner,0,0],[0,-2,1,1]);engine.add('site-forsythia-flowers',flowers,matrix,'#efbc32',[38,owner,0,0]);}}
function shoreShrub(variant){const wood=new G.Geometry(),leaves=new G.Geometry(),grass=new G.Geometry(),litter=new G.Geometry(),r=M.rng(84977+variant*71);
function stem(a,b,lo,hi){const axis=M.norm(M.sub(b,a)),u=M.norm(M.cross(axis,[0,0,1])),v=M.cross(axis,u);const offsets=[u,v,M.mul(u,-1),M.mul(v,-1)];const at=(p,
d,w)=>M.add(p,M.mul(d,w));for(let k=0;k<4;k++){const c=offsets[k],d=offsets[(k+1)%4];wood.quad(at(a,c,lo),at(a,d,lo),at(b,d,hi),at(b,c,hi));}}
function spray(p,angle,span){const along=[Math.cos(angle),.29,Math.sin(angle)],across=[-Math.sin(angle),.22,Math.cos(angle)];for(let k=0;k<7;k++){const sign=k%2?
1:-1,t=.13+k*.12,base=M.add(p,M.mul(along,span*(t-.52)*1.5));const axis=M.norm(M.add(M.mul(along,.49+t*.25),M.mul(across,sign*(1-t*.43))));const width=M.norm(M.cross(
axis,[0,1,0])),len=span*(.34+.13*r()),w=len*(.16+.047*r());const tip=M.add(base,M.mul(axis,len)),mid=M.add(base,M.mul(axis,len*.47)),ridge=M.add(mid,[0,w*.28,0]);
const left=M.add(mid,M.mul(width,w)),right=M.add(mid,M.mul(width,-w));const fore=M.add(base,M.mul(axis,len*.78)),fl=M.add(fore,M.mul(width,w*.51)),fr=M.add(fore,
M.mul(width,-w*.51));const nl=M.norm(M.cross(M.sub(left,base),M.sub(ridge,base))),nr=M.norm(M.cross(M.sub(ridge,base),M.sub(right,base)));const nm=M.norm(M.add(
nl,nr)),edge=[base,left,fl,tip,fr,right],uv=[[.5,0],[0,.47],[.24,.78],[.5,1],[.76,.78],[1,.47]],normals=[nm,nl,nl,nm,nr,nr];for(let j=0;j<edge.length;j++){const l=
(j+1)%edge.length;leaves.tri(edge[j],edge[l],ridge,[uv[j],uv[l],[.5,.47]],[normals[j],normals[l],nm]);}}}
for(let j=0;j<11;j++){const a=j*2.39996+r()*.7,dx=Math.cos(a),dz=Math.sin(a),h=.58+r()*.5,reach=.20+r()*.39;const root=[dx*(.08+r()*.13),0,dz*(.08+r()*.13)],
joint=[dx*reach*.75,h*.52,dz*reach*.75],tip=[dx*reach,h,dz*reach];stem(root,joint,.013,.006);stem(joint,tip,.006,.0018);for(let k=0;k<5;k++){const side=j%2===k%
2?1:-1,t=.13+k*.173,start=M.lerp(joint,tip,t),angle=a+side*(.62+r()*.66),d=.14+r()*.16;const end=[start[0]+Math.cos(angle)*d,start[1]+.11+.12*r(),start[2]+Math.sin(
angle)*d];stem(start,end,.0033,.0010);spray(end,angle,.12+r()*.055);spray(M.lerp(start,end,.61),angle+side*.95,.085+r()*.052);}}
for(let j=0;j<32;j++){const a=r()*Math.PI*2,dx=Math.cos(a),dz=Math.sin(a),length=.43+r()*.70,reach=.09+r()*.36;const x=(r()-.5)*.40,z=(r()-.5)*.37,w=.011+r()*
.016;const pair=(t,h,size)=>[[x+dx*t+dz*size,h,z+dz*t-dx*size],[x+dx*t-dz*size,h,z+dz*t+dx*size]];const root=pair(0,0,w*.67),mid=pair(reach*.36,length*.60,w),
bend=pair(reach*.76,length*.86,w*.51);grass.quad(root[0],root[1],mid[1],mid[0]);grass.quad(mid[0],mid[1],bend[1],bend[0]);grass.tri(bend[0],bend[1],[x+dx*reach,
length*.88,z+dz*reach]);}
for(let i=0;i<34;i++){const x=(r()-.5)*.85,z=(r()-.5)*.8,a=r()*Math.PI*2,l=.025+r()*.065,w=.014+r()*.028,dx=Math.cos(a),dz=Math.sin(a),y=.004+r()*.006;const start=
[x-dx*l,y,z-dz*l],end=[x+dx*l,y*.56,z+dz*l],crease=[x,y+.013,z];const lft=[x-dz*w,y*.75,z+dx*w],rgt=[x+dz*w,y*.5,z-dx*w];litter.tri(start,lft,crease);litter.tri(
lft,end,crease);litter.tri(end,rgt,crease);litter.tri(rgt,start,crease);}
return {wood,leaves,grass,litter};}
function emitIslandPath(engine,clusters,broadLeaves){const road=Y.CAMPUS.features.find(f=>f.properties.id==='way/304218700');if(!road)return;const coordinates=
road.geometry.coordinates,half=road.properties.width/2;const locate=(x,z)=>coordinates.findIndex(p=>Math.hypot(p[0]-x,p[1]-z)<.75);const start=locate(-20.685,-
149.830),finish=locate(-18.849,-179.754);if(start<0||finish<0||start===finish||!(half>0))return;const line=coordinates.slice(Math.min(start,finish),Math.max(
start,finish)+1);if(start>finish)line.reverse();const lengths=[0],directions=[];for(let i=1;i<line.length;i++){const dx=line[i][0]-line[i-1][0],dz=line[i][1]-
line[i-1][1],n=Math.hypot(dx,dz);if(!n)return;lengths.push(lengths[i-1]+n);directions.push([dx/n,dz/n]);}
const total=lengths[lengths.length-1];const normals=line.map((_,i)=>{const a=directions[Math.max(0,i-1)],b=directions[Math.min(i,directions.length-1)];const d=M.norm(
[a[0]+b[0],0,a[1]+b[1]]);return [-d[2],d[0]];});function vertex(s,u,above){let j=0;while(j<line.length-2&&s>lengths[j+1])j++;const t=(s-lengths[j])/(lengths[j+1]-
lengths[j]);const x=line[j][0]+(line[j+1][0]-line[j][0])*t+(normals[j][0]*(1-t)+normals[j+1][0]*t)*u;const z=line[j][1]+(line[j+1][1]-line[j][1])*t+(normals[j][
1]*(1-t)+normals[j+1][1]*t)*u;return [x,Y.Landscape42.elevation(x,z)+above,z];}
const mortar=new G.Geometry(),stones=[new G.Geometry(),new G.Geometry(),new G.Geometry()];for(let j=1;j<lengths.length;j++){const a=lengths[j-1],b=lengths[j];
mortar.quad(vertex(a,-half,.128),vertex(a,half,.128),vertex(b,half,.128),vertex(b,-half,.128));}
const random=M.rng(175),seeds=[],rows=Math.max(1,Math.round(total/.53)),columns=4;for(let row=0;row<rows;row++)for(let col=0;col<columns;col++)seeds.push([(row+
.5+(random()-.5)*.63)*total/rows,(col+.5+(random()-.5)*.63)*2*(half-.025)/columns-half+.025]);function nearer(poly,a,b){const ds=b[0]-a[0],du=b[1]-a[1],mid=(ds*
(a[0]+b[0])+du*(a[1]+b[1]))*.5,out=[];let prev=poly[poly.length-1],old=prev[0]*ds+prev[1]*du-mid;for(const q of poly){const d=q[0]*ds+q[1]*du-mid;if((d<0)!==(
old<0)){const t=old/(old-d);out.push([prev[0]+t*(q[0]-prev[0]),prev[1]+t*(q[1]-prev[1])]);}
if(d<=0)out.push(q);prev=q;old=d;}
return out;}
for(const [i,seed]of seeds.entries()){let poly=[[0,-half+.025],[total,-half+.025],[total,half-.025],[0,half-.025]];const row=Math.floor(i/columns),first=Math.max(
0,row-2)*columns,last=Math.min(rows,row+3)*columns;for(let j=first;j<last;j++)if(j!==i)poly=nearer(poly,seed,seeds[j]);const g=stones[Math.floor(random()*stones.length)],
height=.142+random()*.005;const ring=(fraction,y)=>poly.map(p=>vertex(seed[0]+(p[0]-seed[0])*fraction,seed[1]+(p[1]-seed[1])*fraction,y));const edge=ring(.978,
.128),top=ring(.95,height),center=vertex(...seed,height);for(let j=0;j<poly.length;j++){const k=(j+1)%poly.length;g.tri(center,top[k],top[j]);g.quad(edge[j],top[
j],top[k],edge[k]);}}
const add=(name,g,color)=>engine.add('site-walk-island-path-'+name,g,M.identity(),color,[10,road.properties.pickId,0,0]);add('joints',mortar,'#787d71');for(
const [i,g]of stones.entries())add(String(i),g,['#a9aca2','#939e97','#a7a69a'][i]);emitIslandVerge(engine,vertex,total,half,clusters,broadLeaves);}
function emitIslandVerge(engine,vertex,total,half,clusters,broadLeaves){const island=Y.CAMPUS.features.find(f=>f.properties.id==='precinct/531');const boat=Y.CAMPUS.features.find(
f=>f.properties.id==='way/272349094');if(!island||!boat)return;const id=island.properties.pickId,random=M.rng(8491116),elevation=Y.Landscape42.elevation;const boatZ=
boat.properties.centre[1];const inside=(x,z)=>Y.Footprints.inside([x,z],island.geometry);const landing=(side,z)=>side>0&&Math.abs(z-boatZ)<2.45;const floor=new G.Geometry(
);for(const side of [-1,1]){let previous=null;const count=Math.ceil(total/.48);for(let i=0;i<=count;i++){const s=total*i/count,edge=half+.012+.055*random();
const width=side>0?2.26+.39*Math.sin(.58*s):4.25+.78*Math.sin(.41*s);const right=side>0?[edge,width+edge]:[-width-edge,-edge];const row=Array.from({length:9},(_,
k)=>vertex(s,right[0]+(right[1]-right[0])*k/8,.074));const strength=k=>{const outward=side>0?k/8:1-k/8;return 1-M.clamp((outward-.45)/.55,0,1);};if(landing(side,
row[2][2])||row.some(([x,,z])=>!inside(x,z))){previous=null;continue;}
if(previous)for(let k=1;k<row.length;k++){const a=previous[k-1],b=previous[k],c=row[k],d=row[k-1],u=[strength(k-1),0],v=[strength(k),0];floor.tri(a,b,c,[u,v,v]);
floor.tri(a,c,d,[u,v,u]);}
previous=row;}}
engine.add('site-verge-island-soil',floor,M.identity(),'#a5b68d',[0,id,0,0],[0,-16,1,1]);const instance=(key,g,p,scale,yaw,colour,mat,uv)=>{engine.add(
'site-island-'+key,g,M.transform(p,scale,yaw),colour,[mat,id,0,0],uv);};function rock(i){const g=new G.Geometry(),r=M.rng(14349+i*147),n=13+i;const outline=
Array.from({length:n},(_,j)=>{const a=(j+(r()-.5)*.45)*Math.PI*2/n;const cleft=(j+i*2)%n,radial=cleft===2?.61:cleft===3?.75:1;return [Math.cos(a)*radial*(.45+
.16*r()),Math.sin(a)*radial*(.45+.14*r()),r()];});const rings=[[-.34,.72,-.08],[-.04,1,.01],[.22,.90,.06],[.34,.99,.10],[.38,.76,.09],[.44,.79,.07],[.47,.97,.02],
[.69,.83,-.01],[.84,.74,-.09],[.93,.48,-.17]].map(([h,w,shift],k)=>outline.map(([x,z,split])=>[x*w+shift+(split-.5)*.12*Math.sin(k*1.7),h+.24*x+.13*(split-.5),z*
w+.045*Math.sin(k+i)]));for(let k=1;k<rings.length;k++)for(let j=0;j<n;j++){const l=(j+1)%n,a=rings[k-1],b=rings[k],normal=M.norm(M.cross(M.sub(b[j],a[j]),M.sub(
b[l],a[j])));const corner=q=>M.norm(M.lerp(normal,M.norm([q[0],normal[1]*.66,q[2]]),.28));const nj=corner(a[j]),nl=corner(a[l]);g.tri(a[j],b[j],b[l],undefined,[
nj,nj,nl]);g.tri(a[j],b[l],a[l],undefined,[nj,nl,nl]);}
const crown=rings[rings.length-1];for(let j=0;j<n;j++)g.tri([-.12,.99,0],crown[(j+1)%n],crown[j]);return g;}
const rocks=[rock(0),rock(1),rock(2)],rockColours=['#747b75','#8a8d80','#606c69','#939281'];for(const [first,last,relief]of [[3.6,5.7,.53],[10.1,19.4,1.31],[
22.7,25.3,.61]]){for(let s=first;s<last;s+=.65+random()*.63){for(let row=0;row<2;row++){const lateral=half+1.10+row*(.72+.45*random())+.61*random()+.28*Math.sin(
s*1.53);const p=vertex(s+(random()-.5)*.68,-lateral,-.16);const variant=Math.floor(random()*3),size=.72+random()*.53;instance('outcrop-'+variant,rocks[variant],
p,[1.24*size,relief*size*(row?.83:1),1.63*size],(random()-.5)*1.2,rockColours[Math.floor(random()*4)],10);}}}
const shore=island.geometry.coordinates[0],bankRand=M.rng(1431124);for(const [first,last]of [[boatZ-27.5,boatZ-11.65],[boatZ+11.6,boatZ+18.2]]){for(let z=first;
z<last;z+=.70+.69*bankRand()){let x=-Infinity;for(let j=1;j<shore.length;j++){const a=shore[j-1],b=shore[j];if((a[1]<=z)===(b[1]<=z))continue;x=Math.max(x,a[0]+
(b[0]-a[0])*(z-a[1])/(b[1]-a[1]));}
if(!Number.isFinite(x))continue;x-=.09+.23*bankRand();const variant=Math.floor(bankRand()*3),size=.66+.65*bankRand();instance('outcrop-'+variant,rocks[variant],
[x,.48+.05*bankRand(),z],[1.20*size,.59*size,1.50*size],bankRand()*Math.PI,rockColours[Math.floor(bankRand()*4)],10);}}
Y.LangrunGarden?.plantShoulder(engine,clusters,rocks,broadLeaves);Y.LangrunCrossings?.dressBanks(engine,clusters);Y.QianlongStele?.plantHill(engine,clusters,
broadLeaves);for(let s=.45;s<total-.4;s+=.27+random()*.34){for(const side of [-1,1]){const variant=Math.floor(random()*3),g=clusters[variant],yaw=random()*Math.PI*
2;const p=vertex(s,side*(half+.43+random()*.65),.078);if(!inside(p[0],p[2])||landing(side,p[2]))continue;const size=.61+random()*.53,m=M.transform(p,[size,1,
size],yaw),dx=(elevation(p[0]+.14,p[2])-elevation(p[0]-.14,p[2]))/.28,dz=(elevation(p[0],p[2]+.14)-elevation(p[0],p[2]-.14))/.28;m[1]=dx*m[0]+dz*m[2];m[9]=dx*m[
8]+dz*m[10];engine.add('site-island-litter-'+variant,g.litter,m,side>0?'#817356':'#8c7955',[3,id,0,0],[0,-8,1,1]);}
const variant=Math.floor(random()*3),g=clusters[variant],side=random()<.80?1:-1;const u=half+1.03+random()*.75,p=vertex(s,side*u,.061);if(!inside(p[0],p[2])||
landing(side,p[2])||side<0&&s>9&&s<21)continue;const yaw=random()*Math.PI*2,scale=.84+.64*random(),height=.83+.75*random();if(side>0&&(s<3.2||s>21.2&&s<25.5)||
random()<.28){instance('shore-grass-'+variant,g.grass,p,[scale,height*.89,scale],yaw,'#88915b',3,[0,-4,1,1]);}else {instance('shore-twigs-'+variant,g.wood,p,[
scale,height,scale],yaw,'#6e6555',6);instance('shore-leaves-'+variant,g.leaves,p,[scale,height,scale],yaw,'#83934d',45,[2,-2,1,1]);}}}
function emitShaohaiBankShrubs(engine,cluster){if(!Y.CAMPUS.features.some(f=>f.properties.id==='way/679485582'))return;const groups=[[-425.25,92.75,.73,.38,-.62],
[-424.55,93.25,.84,.47,1.25],[-422.42,95.41,1.02,.54,2.08],[-420.94,96.53,.79,.40,-1.16]];for(const [x,z,width,h,yaw]of groups){const m=M.transform([x,-.008,z],
[width,h,width],yaw);engine.add('site-island-shore-twigs-0',cluster.wood,m,'#665d49',[6,0,0,0]);engine.add('site-island-shore-leaves-0',cluster.leaves,m,
'#778946',[45,0,0,0],[2,-2,1,1]);}}
function emitIslandBough(engine,tree){if(!tree)return;const wood=new G.Geometry(),leaves=new G.Geometry(),r=M.rng(800001);function limb(points,radii,sides){
const rings=points.map((p,k)=>{const d=M.norm(M.sub(points[Math.min(k+1,points.length-1)],points[Math.max(0,k-1)]));const u=M.norm(M.cross(d,[0,1,0])),v=M.cross(
d,u);return Array.from({length:sides},(_,i)=>{const angle=i*Math.PI*2/sides,n=M.add(M.mul(u,Math.cos(angle)),M.mul(v,Math.sin(angle)));return {p:M.add(p,M.mul(n,
radii[k])),n};});});for(let j=1;j<rings.length;j++)for(let i=0;i<sides;i++){const next=(i+1)%sides,a=rings[j-1][i],b=rings[j-1][next],c=rings[j][next],d=rings[j][
i];wood.tri(a.p,b.p,c.p,undefined,[a.n,b.n,c.n]);wood.tri(a.p,c.p,d.p,undefined,[a.n,c.n,d.n]);}}
function spray(p,a,size){const dx=Math.cos(a),dz=Math.sin(a),h=(r()-.5)*size;const base=[p[0]-dx*size*.2,p[1],p[2]-dz*size*.2],tip=[p[0]+dx*size*1.6,p[1]+h,p[2]+
dz*size*1.6];const side=M.mul([-dz,.46,dx],size*.46),left=M.add(base,side),right=M.sub(base,side);leaves.tri(left,right,M.sub(tip,side),[[0,0],[1,0],[1,1]]);
leaves.tri(left,M.sub(tip,side),M.add(tip,side),[[0,0],[1,1],[0,1]]);}
const backbone=[[.94,2.62,-.01],[1.45,2.97,-.10],[2.05,3.40,-.40],[2.75,3.75,-.75],[3.65,3.89,-.94],[4.56,4.06,-1.21]];limb(backbone,[.174,.146,.122,.092,.059,
.029],9);for(let j=0;j<9;j++){const i=1+Math.floor(j/2),a0=backbone[i],t=(j%2?.62:.23),p=M.lerp(a0,backbone[Math.min(i+1,5)],t);const side=j%2?1:-1,reach=1.09+r(
)*.76;const bend=[p[0]+.41,p[1]+.26+r()*.32,p[2]+side*reach*.47],end=[p[0]+.58+r()*.56,p[1]+.46+r()*.54,p[2]+side*reach];limb([p,bend,end],[.058-j*.0037,.031-j*
.0020,.012-j*.0007],6);for(let k=0;k<5;k++){const q=M.lerp(bend,end,.11+k*.18),angle=Math.atan2(end[2]-bend[2],end[0]-bend[0])+(k%2?.85:-.85),tip=[q[0]+Math.cos(
angle)*.59,q[1]+.14+r()*.17,q[2]+Math.sin(angle)*.59];limb([q,tip],[.011,.0021],4);for(let l=0;l<6;l++)spray(M.lerp(q,tip,l/5),angle+(l%2?.95:-.95),.27+r()*.16);
}}
const [x,z]=islandBankTree.point,scale=tree.height/10.89,matrix=M.transform([x,Y.Landscape42.elevation(x,z),z],[scale,scale,scale],0);engine.add(
'site-island-bank-bough',wood,matrix,'#685e4d',[6,tree.id,0,0]);engine.add('site-island-bank-sprays',leaves,matrix,'#81934f',[45,tree.id,0,0],[18,0,1,1]);}
function emitNorthBankReeds(engine){const lake=Y.CAMPUS.features.find(f=>f.properties.id==='way/838526031');if(!lake)return;const ring=lake.geometry.coordinates[
0],id=lake.properties.pickId;function northBank(x){let z=Infinity;for(let j=1;j<ring.length;j++){const a=ring[j-1],b=ring[j];if((a[0]<=x)===(b[0]<=x))continue;z=
Math.min(z,a[1]+(x-a[0])*(b[1]-a[1])/(b[0]-a[0]));}
return z;}
function tuft(variant){const g=new G.Geometry(),r=M.rng(60261106+variant*137);function face(a,b,c,band){g.tri(a,b,c,[[a[1]+.5,band],[b[1]+.5,band],[c[1]+.5,band]]);
}
function stem(a,b,lo,hi,band){const side=M.norm(M.cross(M.sub(b,a),[0,0,1])),across=M.norm(M.cross(M.sub(b,a),side));const dirs=[side,M.add(M.mul(side,-.5),M.mul(
across,.8660254)),M.add(M.mul(side,-.5),M.mul(across,-.8660254))];for(let j=0;j<3;j++){const d=dirs[j],e=dirs[(j+1)%3],p=M.add(a,M.mul(d,lo)),q=M.add(a,M.mul(e,
lo)),s=M.add(b,M.mul(e,hi));if(a[1]===-.5)p[1]=q[1]=a[1];face(p,q,s,band);face(p,s,M.add(b,M.mul(d,hi)),band);}}
function blade(root,angle,length,rise,drop,width,band){const dx=Math.cos(angle),dz=Math.sin(angle);const point=(t,offset,fold)=>[root[0]+dx*length*t-dz*offset,
root[1]+(rise-drop)*t+rise*Math.sin(t*Math.PI)+fold,root[2]+dz*length*t+dx*offset];let prev=[root,root,root];for(const [t,w]of [[.34,width],[.66,width*.79],[.86,
width*.39],[1,0]]){const row=[point(t,w,0),point(t,0,w*.34),point(t,-w,0)];for(let j=0;j<2;j++){if(prev[0]!==root)face(prev[j],prev[j+1],row[j+1],band);if(w)face(
prev[j],row[j+1],row[j],band);}
prev=row;}}
function spikelet(root,angle,reach,dy,width,band){const dx=Math.cos(angle),dz=Math.sin(angle),mx=root[0]+dx*reach*.46,mz=root[2]+dz*reach*.46;const l=[mx-dz*
width,root[1]+dy*.46+width*.40,mz+dx*width],h=[mx+dz*width,root[1]+dy*.46-width*.40,mz-dx*width];const tip=[root[0]+dx*reach,root[1]+dy,root[2]+dz*reach];face(
root,l,h,band);face(l,tip,h,band);}
for(let k=0;k<10;k++){const a=k*2.39996+r()*.67,dx=Math.cos(a),dz=Math.sin(a),radius=.47*Math.sqrt(r());const x=dx*radius,z=dz*radius,h=.74+.32*r(),lean=.13+.49*
r(),foot=[x,-.5,z];const at=t=>[x+dx*lean*t*t,-.5+h*t,z+dz*lean*t*t];const neck=at(.85),tip=at(1);stem(foot,neck,.0068,.0039,-12);stem(neck,tip,.0039,.0018,-12);
for(let j=0;j<5;j++){const t=.23+j*.119,angle=a+j*2.38+r()*.36;blade(at(t),angle,.24+.20*r(),.037+.077*r(),.06+.18*r(),.011+.010*r(),-8);}
const plume=.20+.097*r(),fall=.15+.21*r(),bend=.27+.48*r();const rachis=t=>[tip[0]+dx*fall*t*(.26+.74*t),tip[1]+plume*t*(1-bend*t),tip[2]+dz*fall*t*(.26+.74*t)];
for(let j=0;j<3;j++)stem(rachis(j/3),rachis((j+1)/3),.0028-j*.00065,.00215-j*.00065,-4);for(let j=0;j<12;j++){const t=.08+j*.072,start=rachis(t),angle=a+j*
2.39996,reach=(.10+.073*r())*(1-.54*t);const lift=.046+.036*r(),ax=Math.cos(angle),az=Math.sin(angle);const panicle=u=>[start[0]+ax*reach*u+dx*.038*u*u,start[1]+
lift*u*(1-.87*u),start[2]+az*reach*u+dz*.038*u*u];const fork=panicle(.52);stem(start,fork,.0024,.0017,-5);stem(fork,panicle(1),.0017,.00065,-5);for(let k=0;k<6;
k++){const u=.17+k*.145,side=k%2?1:-1;spikelet(panicle(u),angle+side*(.32+.38*r()),.032+.034*r(),.016+.023*r()-.022*u,.0045+.004*r(),k%3?-4:-4.7);}}}
return g;}
const clumps=[tuft(0),tuft(1),tuft(2)],r=M.rng(6110626);for(const [west,east]of [[-20,-10.5],[-9.2,5.8],[8.1,19.5]]){for(let x=west+.3;x<east;x+=.76+.36*r()){
const edge=Math.min(1,(x-west)/1.8,(east-x)/1.8);const rows=edge>.47&&r()<.66?2:1;for(let j=0;j<rows;j++){const px=x+(r()-.5)*.42,z=northBank(px)+.52+.28*r()+j*
(.58+.32*r());const width=.75+.39*r(),height=1.83+.55*r()-.18*(1-edge),variant=Math.floor(r()*clumps.length);const m=M.transform([px,.5-.34+height*.5,z],[width,
height,width],r()*Math.PI*2);engine.add('site-north-reeds-'+variant,clumps[variant],m,'#82965b',[3,id,1,0]);}}}
return clumps;}
function emitBoyaPaving(engine){const paving=data.boyaPaving;if(!paving)return;const add=(key,rings,y,colour,material,owner)=>{const mesh=new G.Geometry();for(
const ring of rings){for(const tri of Y.Footprints.capTriangles([ring.concat([ring[0]])])){mesh.tri(...tri.map(([x,z])=>[x,y,z]),tri);}}
if(mesh.v.length)engine.add('site-walk-boya-'+key,mesh,M.identity(),colour,[material,owner,0,0]);};add('junction',paving.asphalt,.129,'#9a9f96',15,33);add(
'bedding',[paving.bed],.131,'#8c9085',10,0);const shades=['#b6b8ad','#a8aea5','#bfc0b3'];for(const [i,colour]of shades.entries()){add('flagstone-'+i,paving.flags.filter(
(_,n)=>n%shades.length===i),.14,colour,10,0);}}
function addSubdividedQuad(mesh,x0,z0,x1,z1,y,step=3){const nx=Math.max(1,Math.ceil(Math.abs(x1-x0)/step)),nz=Math.max(1,Math.ceil(Math.abs(z1-z0)/step));for(
let ix=0;ix<nx;ix++){const xa=x0+(x1-x0)*ix/nx,xb=x0+(x1-x0)*(ix+1)/nx;for(let iz=0;iz<nz;iz++){const zc=z0+(z1-z0)*iz/nz,zd=z0+(z1-z0)*(iz+1)/nz;mesh.quad([xa,
y,zc],[xa,y,zd],[xb,y,zd],[xb,y,zc]);}}}
function addSubdividedBox(mesh,x0,z0,x1,z1,y0,y1,step=3){addSubdividedQuad(mesh,x0,z0,x1,z1,y1,step);const nx=Math.max(1,Math.ceil(Math.abs(x1-x0)/step)),nz=
Math.max(1,Math.ceil(Math.abs(z1-z0)/step));for(let ix=0;ix<nx;ix++){const xa=x0+(x1-x0)*ix/nx,xb=x0+(x1-x0)*(ix+1)/nx;mesh.quad([xa,y0,z0],[xa,y1,z0],[xb,y1,z0],
[xb,y0,z0]);mesh.quad([xb,y0,z1],[xb,y1,z1],[xa,y1,z1],[xa,y0,z1]);}
for(let iz=0;iz<nz;iz++){const zc=z0+(z1-z0)*iz/nz,zd=z0+(z1-z0)*(iz+1)/nz;mesh.quad([x0,y0,zd],[x0,y1,zd],[x0,y1,zc],[x0,y0,zc]);mesh.quad([x1,y0,zc],[x1,y1,zc],
[x1,y1,zd],[x1,y0,zd]);}}
function addCurbedBed(engine,prefix,x0,z0,x1,z1,yBase){const kerb=new G.Geometry(),soil=new G.Geometry(),green=new G.Geometry(),t=.18;addSubdividedBox(kerb,x0,
z0,x1,z0+t,yBase,yBase+.12);addSubdividedBox(kerb,x0,z1-t,x1,z1,yBase,yBase+.12);addSubdividedBox(kerb,x0,z0+t,x0+t,z1-t,yBase,yBase+.12);addSubdividedBox(kerb,
x1-t,z0+t,x1,z1-t,yBase,yBase+.12);addSubdividedQuad(soil,x0+t,z0+t,x1-t,z1-t,yBase+.07);addSubdividedQuad(green,x0+.30,z0+.30,x1-.30,z1-.30,yBase+.10);engine.add(
prefix+'-kerb',kerb,M.identity(),'#9a988e',[21,0,0,0]);engine.add(prefix+'-soil',soil,M.identity(),'#6f6653',[38,0,0,0]);engine.add(prefix+'-green',green,M.identity(
),'#5c7749',[0,0,0,0]);}
function addSubdividedRibbon(mesh,pts,halfW,y,step=2.8){if(!pts||pts.length<2)return;const sampled=[pts[0]];for(let i=1;i<pts.length;i++){const a=pts[i-1],b=pts[
i],d=Math.hypot(b[0]-a[0],b[1]-a[1]);if(d<1e-4)continue;const n=Math.max(1,Math.ceil(d/step));for(let k=1;k<=n;k++)sampled.push([a[0]+(b[0]-a[0])*k/n,a[1]+(b[1]-
a[1])*k/n]);}
if(sampled.length<2)return;const perps=sampled.map((p,i)=>{const prev=sampled[Math.max(0,i-1)],next=sampled[Math.min(sampled.length-1,i+1)];const dx=next[0]-
prev[0],dz=next[1]-prev[1],len=Math.hypot(dx,dz)||1;return [-dz/len,dx/len];});for(let i=1;i<sampled.length;i++){const p0=sampled[i-1],p1=sampled[i],n0=perps[i-
1],n1=perps[i];const l0=[p0[0]-n0[0]*halfW,y,p0[1]-n0[1]*halfW],r0=[p0[0]+n0[0]*halfW,y,p0[1]+n0[1]*halfW];const l1=[p1[0]-n1[0]*halfW,y,p1[1]-n1[1]*halfW],r1=[
p1[0]+n1[0]*halfW,y,p1[1]+n1[1]*halfW];mesh.quad(l0,r0,r1,l1);}}
function addOffsetStrip(mesh,pts,nSign,d0,d1,y0,y1=y0,step=8){if(!pts||pts.length<2)return;const sampled=[pts[0]];for(let i=1;i<pts.length;i++){const a=pts[i-1],
b=pts[i],d=Math.hypot(b[0]-a[0],b[1]-a[1]);if(d<1e-4)continue;const n=Math.max(1,Math.ceil(d/step));for(let k=1;k<=n;k++)sampled.push([a[0]+(b[0]-a[0])*k/n,a[1]+
(b[1]-a[1])*k/n]);}
if(sampled.length<2)return;const normals=sampled.map((p,i)=>{const prev=sampled[Math.max(0,i-1)],next=sampled[Math.min(sampled.length-1,i+1)];const dx=next[0]-
prev[0],dz=next[1]-prev[1],len=Math.hypot(dx,dz)||1;return [nSign*(-dz/len),nSign*(dx/len)];});for(let i=1;i<sampled.length;i++){const p0=sampled[i-1],p1=
sampled[i],n0=normals[i-1],n1=normals[i];const a=[p0[0]+n0[0]*d0,y0,p0[1]+n0[1]*d0],b=[p0[0]+n0[0]*d1,y1,p0[1]+n0[1]*d1];const c=[p1[0]+n1[0]*d1,y1,p1[1]+n1[1]*
d1],d=[p1[0]+n1[0]*d0,y0,p1[1]+n1[1]*d0];mesh.quad(a,b,c,d);}}
function addRingSkirt(mesh,pts,yTop,yBot,step=12){for(let i=1;i<pts.length;i++){const p=pts[i-1],q=pts[i],d=Math.hypot(q[0]-p[0],q[1]-p[1]);if(d<0.1)continue;
const n=Math.max(1,Math.ceil(d/step));for(let k=0;k<n;k++){const t0=k/n,t1=(k+1)/n;const x0=p[0]+(q[0]-p[0])*t0,z0=p[1]+(q[1]-p[1])*t0;const x1=p[0]+(q[0]-p[0])*
t1,z1=p[1]+(q[1]-p[1])*t1;mesh.quad([x0,yTop,z0],[x0,yBot,z0],[x1,yBot,z1],[x1,yTop,z1]);}}}
function emitTightCampusFringeGround(engine){const F=Y.Footprints;if(!Y.CAMPUS?.features?.some(f=>f.properties?.kind==='boundary')||!F?.surface)return;let nePoly=
{type:'Polygon',coordinates:[[[158,-726],[430,-726],[430,-522],[446,-433],[446,-344],[248,-344],[248,-416],[230,-562],[182,-558],[158,-726]]]};const neCuts=[Y.Building080].filter(
Boolean).map(q=>q.groundCut).filter(Boolean);if(Y.GroundCuts46&&neCuts.length)nePoly=Y.GroundCuts46.geometry(nePoly,neCuts);const neMesh=F.surface(nePoly,.015);
if(neMesh?.v?.length)engine.add('site-verge-ne-cluster-ground',neMesh,M.identity(),'#c2cfa9',[0,0,0,0]);let westPoly={type:'Polygon',coordinates:[[[-1212,-142],
[-1110,-266],[-926,-324],[-816,-422],[-484,-426],[-484,78],[-895,78],[-1000,52],[-1100,14],[-1212,-40],[-1212,-142]]]};const westWaterCuts=Y.CAMPUS.features.filter(
f=>f.properties?.kind==='water'&&(f.properties.pickId===866||f.properties.pickId===1354)&&f.geometry?.coordinates?.[0]).map(f=>({ring:f.geometry.coordinates[0]}));
if(Y.GroundCuts46&&westWaterCuts.length)westPoly=Y.GroundCuts46.geometry(westPoly,westWaterCuts);const westMesh=F.surface(westPoly,.012);if(westMesh?.v?.length)engine.add(
'site-verge-west-enclave-ground',westMesh,M.identity(),'#b9c99e',[0,0,0,0]);const swMesh=new G.Geometry();addSubdividedQuad(swMesh,-398,616,-298,760,.015,8);if(
swMesh.v.length)engine.add('site-verge-sw-hotel-ground',swMesh,M.identity(),'#c2cfa9',[0,0,0,0]);const southLine=[[-312.0,757.59],[-302.18,757.36],[-120.0,753.0],
[76.0,748.44]];const southWalk=new G.Geometry(),southKerb=new G.Geometry(),southStreet=new G.Geometry();addOffsetStrip(southWalk,southLine,1,-0.4,7.65,.120,.120,
10);addOffsetStrip(southKerb,southLine,1,7.65,7.90,.175,.175,10);addOffsetStrip(southKerb,southLine,1,7.90,7.96,.175,.097,10);addOffsetStrip(southStreet,
southLine,1,7.96,17.65,.097,.097,10);addOffsetStrip(southKerb,southLine,1,17.65,19.1,.120,.120,10);southWalk.quad([75.991,.120,748.040],[76.180,.120,756.088],[
81.543,.120,755.966],[81.140,.120,747.920]);southKerb.quad([76.180,.175,756.088],[76.186,.175,756.338],[81.550,.175,756.182],[81.543,.175,755.966]);southKerb.quad(
[76.186,.175,756.338],[76.188,.097,756.398],[81.551,.097,756.206],[81.550,.175,756.182]);southStreet.quad([76.188,.097,756.398],[76.416,.097,766.085],[81.883,
.097,765.921],[81.551,.097,756.206]);southKerb.quad([76.416,.120,766.085],[76.450,.120,767.535],[81.933,.120,767.380],[81.883,.120,765.921]);const bx0=81.14,bz0=
747.92,bx1=110.95,bz1=747.22,bw0=753.02,bw1=752.00;for(let ix=0;ix<6;ix++){const t0=ix/6,t1=(ix+1)/6,xa=bx0+(bx1-bx0)*t0,xb=bx0+(bx1-bx0)*t1;const za0=bz0+(bz1-
bz0)*t0,zb0=bz0+(bz1-bz0)*t1,za1=bw0+(bw1-bw0)*t0,zb1=bw0+(bw1-bw0)*t1;southWalk.quad([xa,.120,za0],[xa,.120,za1],[xb,.120,zb1],[xb,.120,zb0]);}
if(southWalk.v.length)engine.add('site-walk-south-perim-walk',southWalk,M.identity(),'#afa99f',[55,0,0,0]);if(southKerb.v.length)engine.add(
'site-walk-south-perim-kerb',southKerb,M.identity(),'#b8b4a8',[21,0,0,0]);if(southStreet.v.length)engine.add('site-walk-south-perim-street',southStreet,M.identity(
),'#5f6262',[15,0,0,0]);const eastLine=[[426,-433],[444,-101],[459,141],[471,348],[477,445],[482,571],[482,657],[463,741],[460,765]];const eastOuter=[[458,-433],
[476,-101],[491,141],[503,348],[510,445],[515,571],[516,657],[518,741],[518,765]];const eastMesh=new G.Geometry(),eastWalk=new G.Geometry(),eastKerb=new G.Geometry(
),eastStreet=new G.Geometry();addSubdividedRibbon(eastMesh,eastLine.slice(0,-1),10,.012,10);const seGap=F.surface({type:'Polygon',coordinates:[[[476.9,656.6],[456.5,697.7],[457.5,741.5],[468,741.5],[484,656.6],[476.9,656.6]]]},.012);if(seGap?.v?.length)for(const val of seGap.v)eastMesh.v.push(val);addOffsetStrip(eastWalk,eastLine,-1,-0.3,4.2,.082,.082,10);
addOffsetStrip(eastKerb,eastLine,-1,4.2,4.55,.090,.090,10);for(let i=1;i<eastLine.length;i++){const a=eastLine[i-1],b=eastLine[i],oa=eastOuter[i-1],ob=eastOuter[
i];const n=Math.max(1,Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/12));for(let k=0;k<n;k++){const t0=k/n,t1=(k+1)/n;const x0=a[0]+(b[0]-a[0])*t0+4.45,z0=a[1]+(b[1]-
a[1])*t0,x1=a[0]+(b[0]-a[0])*t1+4.45,z1=a[1]+(b[1]-a[1])*t1;const ox0=oa[0]+(ob[0]-oa[0])*t0,oz0=oa[1]+(ob[1]-oa[1])*t0,ox1=oa[0]+(ob[0]-oa[0])*t1,oz1=oa[1]+(ob[
1]-oa[1])*t1;eastStreet.quad([x0,.088,z0],[ox0,.088,oz0],[ox1,.088,oz1],[x1,.088,z1]);eastKerb.quad([ox0,.090,oz0],[ox0+1.4,.090,oz0],[ox1+1.4,.090,oz1],[ox1,
.090,oz1]);}}
if(eastMesh.v.length)engine.add('site-verge-east-wall-strip',eastMesh,M.identity(),'#b8c4a6',[0,0,0,0]);if(eastWalk.v.length)engine.add(
'site-walk-east-perim-walk',eastWalk,M.identity(),'#afa99f',[55,0,0,0]);if(eastKerb.v.length)engine.add('site-walk-east-perim-kerb',eastKerb,M.identity(),
'#b8b4a8',[21,0,0,0]);if(eastStreet.v.length)engine.add('site-walk-east-perim-street',eastStreet,M.identity(),'#6c6f6d',[15,0,0,0]);const wgMesh=new G.Geometry(
);addSubdividedQuad(wgMesh,-496,-160,-460,-124,.015,4);if(wgMesh.v.length)engine.add('site-verge-westgate-apron',wgMesh,M.identity(),'#cbc7b7',[7,0,0,0]);const wrMesh=
new G.Geometry(),westWalk=new G.Geometry(),westKerb=new G.Geometry(),westStreet=new G.Geometry();const wWallX=z=>z<-128?-472.2:(-472.8+(-384.6+472.8)*(z+128.2)/
(622.9+128.2));const wRoadX=z=>z<=105?(-479.755+(-457.945+479.755)*(z+195)/300):z<=555?(-457.945+(-407.273+457.945)*(z-105)/450):(-407.273+(-393.061+407.273)*(z-
555)/123);const wHalf=z=>z<=105?4.05:z>=555?5.36:4.05+(5.36-4.05)*(z-105)/450;for(const [z0,z1,steps]of [[-426,-160,10],[-128,78,8],[78,632,22]]){for(let k=0;k<
steps;k++){const za=z0+(z1-z0)*k/steps,zb=z0+(z1-z0)*(k+1)/steps;const xa0=z1<=78?-484:(za<84?-484:wRoadX(za)-16),xa1=z1<=78?-484:wRoadX(zb)-16;const xb0=wWallX(
za)+1.5,xb1=wWallX(zb)+1.5;wrMesh.quad([xa0,.010,za],[xa1,.010,zb],[xb1,.010,zb],[xb0,.010,za]);}}
for(let k=0;k<22;k++){const za=104.5+(555.5-104.5)*k/22,zb=104.5+(555.5-104.5)*(k+1)/22;const rx0=wRoadX(za),rx1=wRoadX(zb),hw0=wHalf(za),hw1=wHalf(zb);
westStreet.quad([rx0-hw0,.097,za],[rx1-hw1,.097,zb],[rx1+hw1,.097,zb],[rx0+hw0,.097,za]);westKerb.quad([rx0+hw0,.097,za],[rx1+hw1,.097,zb],[rx1+hw1+.04,.152,zb],
[rx0+hw0+.04,.152,za]);westKerb.quad([rx0+hw0+.04,.152,za],[rx1+hw1+.04,.152,zb],[rx1+hw1+.24,.152,zb],[rx0+hw0+.24,.152,za]);westWalk.quad([rx0+hw0+.24,.120,za],
[rx1+hw1+.24,.120,zb],[wWallX(zb)+0.3,.120,zb],[wWallX(za)+0.3,.120,za]);}
for(const [z0,z1,off0,off1,steps]of [[-128,105,6.35,6.35,8],[555,623,9.20,9.20,4]]){for(let k=0;k<steps;k++){const za=z0+(z1-z0)*k/steps,zb=z0+(z1-z0)*(k+1)/
steps;const xa=wRoadX(za)+off0,xb=wRoadX(zb)+off1,wa=wWallX(za)+0.3,wb=wWallX(zb)+0.3;if(wa>xa+0.2&&wb>xb+0.2)westWalk.quad([xa,.115,za],[xb,.115,zb],[wb,.115,
zb],[wa,.115,za]);}}
addSubdividedQuad(wrMesh,-495,195,-425,275,.011,4);if(wrMesh.v.length)engine.add('site-verge-west-road-verge',wrMesh,M.identity(),'#b8c4a6',[0,0,0,0]);if(
westWalk.v.length)engine.add('site-walk-west-perim-walk',westWalk,M.identity(),'#afa99f',[55,0,0,0]);if(westKerb.v.length)engine.add('site-walk-west-perim-kerb',
westKerb,M.identity(),'#b5b1a5',[21,0,0,0]);if(westStreet.v.length)engine.add('site-walk-west-perim-street',westStreet,M.identity(),'#5f6262',[15,0,0,0]);const mlMesh=
new G.Geometry();addSubdividedQuad(mlMesh,-826,-182,-795,-122,.016,4);if(mlMesh.v.length)engine.add('site-verge-weixiu-market-link',mlMesh,M.identity(),
'#cbc7b7',[7,0,0,0]);const northWallLine=[[-479,-428],[-269.1,-465.3],[-242.3,-471.9],[-227.8,-481.5],[-206,-506.6],[-179.8,-539],[-133,-596.7],[-102.1,-618.4],
[-63.5,-639.3],[-16.1,-652.2],[117.8,-688.7],[170.6,-692.9]];const ngMesh=new G.Geometry();addOffsetStrip(ngMesh,northWallLine,-1,-1.5,6.5,.010,.010,5);
addOffsetStrip(ngMesh,northWallLine,-1,6.5,15.5,.010,.010,5);addOffsetStrip(ngMesh,northWallLine,-1,15.5,24.5,.010,.010,5);const neWedge=F.surface({type:'Polygon',coordinates:[[[112.6,-712.6],[166,-726],[172,-726],[172,-691],[117,-687],[112.6,-712.6]]]},.010);if(neWedge?.v?.length)for(const val of neWedge.v)ngMesh.v.push(val);if(ngMesh.v.length)engine.add(
'site-verge-north-greenway-strip',ngMesh,M.identity(),'#b8c4a6',[0,0,0,0]);const rim=new G.Geometry();addRingSkirt(rim,[[-1212,-142],[-1110,-266],[-926,-324],[-
816,-422],[-484,-426]],.02,-0.52,14);addRingSkirt(rim,[[-484,78],[-895,78],[-1000,52],[-1100,14],[-1212,-40],[-1212,-142]],.02,-0.52,14);addRingSkirt(rim,[[-484,
78],[-474,105],[-423,555],[-409,632]],.02,-0.52,14);addRingSkirt(rim,[[-483.3,-452.1],[-273.6,-489.4],[-251.2,-494.7],[-244.7,-499.2],[-224.8,-522.3],[-198.8,-
554.4],[-150.5,-613.8],[-114.9,-639.3],[-72.5,-662.1],[-22.5,-675.8],[112.6,-712.6],[166,-726]],.02,-0.52,14);addRingSkirt(rim,[[-312,776.7],[-120,772.1],[81.9,
767.4]],.12,-0.52,14);addRingSkirt(rim,eastOuter.map(p=>[p[0]+1.4,p[1]]),.08,-0.52,14);addRingSkirt(rim,[[166,-726],[430,-726],[430,-522],[446,-433]],.02,-0.52,
14);if(rim.v.length)engine.add('site-verge-perimeter-rim',rim,M.identity(),'#6b7068',[21,0,0,0]);}
function emitPondBank(engine,pickId,key,outDist,outY,midY,inDist,inY){const pond=Y.CAMPUS?.features?.find(f=>f.properties?.pickId===pickId&&f.properties?.kind===
'water');const ring=pond?.geometry?.coordinates?.[0];if(!ring||ring.length<4)return;const pts=(ring[0][0]===ring.at(-1)[0]&&ring[0][1]===ring.at(-1)[1])?ring.slice(
0,-1):ring.slice();const n=pts.length;let area2=0;for(let i=0;i<n;i++){const j=(i+1)%n;area2+=pts[i][0]*pts[j][1]-pts[j][0]*pts[i][1];}
if(area2<0)pts.reverse();const outer=[],mid=[],inner=[];for(let i=0;i<n;i++){const prev=pts[(i-1+n)%n],curr=pts[i],next=pts[(i+1)%n];const dx=next[0]-prev[0],dz=
next[1]-prev[1],len=Math.hypot(dx,dz)||1;const nx=dz/len,nz=-dx/len;outer.push([curr[0]+nx*outDist,outY,curr[1]+nz*outDist]);mid.push([curr[0],midY,curr[1]]);
inner.push([curr[0]-nx*inDist,inY,curr[1]-nz*inDist]);}
const mesh=new G.Geometry();for(let i=0;i<n;i++){const j=(i+1)%n;mesh.tri(outer[i],mid[i],mid[j],[[0,1],[0,0],[0,0]]);mesh.tri(outer[i],mid[j],outer[j],[[0,1],[
0,0],[0,1]]);mesh.tri(mid[i],inner[i],inner[j],[[0,0],[0,0],[0,0]]);mesh.tri(mid[i],inner[j],mid[j],[[0,0],[0,0],[0,0]]);}
engine.add(key,mesh,M.identity(),'#7d846c',[0,0,0,0]);}
function emitLotusPondBank(engine){emitPondBank(engine,238,'site-verge-water238-bank',1.6,.058,-.20,.75,-.45);emitPondBank(engine,1354,'site-verge-chengze-bank',
2.2,.085,.50,.75,.22);}
function emitEastWalkway102South(engine){const features=Y.CAMPUS?.features;if(!features?.some(f=>f.properties?.pickId===102)||!features.some(f=>f.properties?.pickId===
6))return;const mesh=new G.Geometry();addSubdividedRibbon(mesh,[[325.0,-94.0],[331.5,-91.2],[374.0,-95.2],[384.2,-94.5]],1.05,.123,2.8);engine.add(
'site-walk-kaiyuan-micro-south',mesh,M.identity(),'#bcbab1',[7,0,0,0]);}
function emitAcademicAndHotelCourts(engine){const features=Y.CAMPUS?.features;if(!features)return;if(features.some(f=>f.properties?.pickId===7)){const paving=
new G.Geometry();addSubdividedQuad(paving,414.3,-152.5,417.2,-134.5,.06);addSubdividedQuad(paving,393.8,-148.6,404.8,-132.2,.06);engine.add(
'site-walk-liushui-east-court',paving,M.identity(),'#b3b0a4',[55,0,0,0]);addCurbedBed(engine,'site-walk-liushui-east-bed-a',414.6,-151.0,416.8,-145.5,.06);
addCurbedBed(engine,'site-walk-liushui-east-bed-b',395.8,-145.5,403.0,-135.8,.06);}
if(features.some(f=>f.properties?.pickId===405)){const paving=new G.Geometry();addSubdividedQuad(paving,186.8,-111.5,199.3,-82.4,.123);paving.quad([186.8,.123,-
115.5],[186.8,.123,-111.5],[199.3,.123,-111.5],[205.0,.123,-117.4]);engine.add('site-walk-teacher405-west-court',paving,M.identity(),'#b4b1a6',[55,0,0,0]);
addCurbedBed(engine,'site-walk-teacher405-west-bed-a',189.0,-108.5,194.0,-100.5,.123);addCurbedBed(engine,'site-walk-teacher405-west-bed-b',189.0,-94.0,194.0,-
86.0,.123);}
if(features.some(f=>f.properties?.pickId===1338)){const asphalt=new G.Geometry(),paving=new G.Geometry();addSubdividedQuad(asphalt,-337.0,648.0,-309.0,708.0,
.055);addSubdividedQuad(paving,-341.2,648.0,-337.0,714.2,.115);addSubdividedQuad(paving,-337.0,708.0,-308.0,714.2,.115);engine.add(
'site-walk-hotel1338-court-asphalt',asphalt,M.identity(),'#686b6a',[15,0,0,0]);engine.add('site-walk-hotel1338-court-paving',paving,M.identity(),'#b2afa3',[55,0,
0,0]);addCurbedBed(engine,'site-walk-hotel1338-court-bed-a',-331.0,660.0,-323.5,672.0,.055);addCurbedBed(engine,'site-walk-hotel1338-court-bed-b',-331.0,684.0,-
323.5,696.0,.055);}}
function emitYannanGardenFlags(engine){const features=Y.CAMPUS?.features;const southGate1339=features?.find(f=>f.properties?.pickId===1339);if(!features?.some(f=>
f.properties?.pickId===255)||!southGate1339)return;const yannanIds=new Set([255,256,257,460,461,465,516,543,547,751,752]);const southCut=southGate1339.properties.bounds[
1]-2.4;const mesh=new G.Geometry();for(const f of features){const pid=f.properties?.pickId;if(!yannanIds.has(pid))continue;let pts=f.properties?.modelPlan?.coordinates||
f.geometry?.coordinates;if(!Array.isArray(pts)||pts.length<2||!Array.isArray(pts[0]))continue;if(pid===465){const clipped=[];for(let i=0;i<pts.length;i++){const p=
pts[i];if(p[1]<=southCut)clipped.push(p);else if(clipped.length){const prev=clipped.at(-1),t=(southCut-prev[1])/((p[1]-prev[1])||1);clipped.push([prev[0]+(p[0]-
prev[0])*t,southCut]);break;}}
pts=clipped;}
const halfW=Math.min(1.25,Math.max(.75,(f.properties?.width||1.8)*.48));addSubdividedRibbon(mesh,pts,halfW,.128,2.5);}
if(mesh.v.length)engine.add('site-walk-yannan-garden-flags',mesh,M.identity(),'#a49884',[55,0,0,0]);}
function metricWorldUV(g){for(let i=0;i<g.v.length;i+=8){g.v[i+6]=g.v[i];g.v[i+7]=g.v[i+2];}}
function emitLibraryToGeologySlope(engine){const feats=Y.CAMPUS?.features;if(!feats||!feats.some(f=>f?.properties?.pickId===185))return;const landings=new G.Geometry(
);addSubdividedQuad(landings,94.4,146.5,99.7,155.0,.132,1.8);addSubdividedQuad(landings,103.9,146.2,109.2,155.2,.132,1.8);metricWorldUV(landings);engine.add(
'site-walk-geology-slope-landings',landings,M.identity(),'#c2bfb4',[55,0,0,0]);const aprons=new G.Geometry();addSubdividedQuad(aprons,116.5,184.2,181.0,194.2,
.132,2.4);addSubdividedQuad(aprons,113.4,162.5,117.0,194.2,.132,2.4);addSubdividedQuad(aprons,141.5,149.8,155.5,163.2,.132,2.2);addSubdividedQuad(aprons,140.5,
134.1,154.0,147.2,.132,2.2);addSubdividedQuad(aprons,139.0,108.5,152.0,111.5,.132,2.2);metricWorldUV(aprons);engine.add('site-walk-geology-wenshi-aprons',aprons,
M.identity(),'#bfbcae',[55,0,0,0]);const stub=new G.Geometry();addSubdividedBox(stub,99.7,146.5,100.1,155.0,.12,.14,4);engine.add(
'site-walk-geology-slope-steps',stub,M.identity(),'#c4c1b7',[56,0,0,0]);}
function buildGeologySlopeSteps(heightFn){const g=new G.Geometry();const q=(a,b,c,d)=>{g.tri(a,b,c,[[0,0],[1,0],[1,1]]);g.tri(a,c,d,[[0,0],[1,1],[0,1]]);};const box=
(x0,x1,y0,y1,z0,z1)=>{const loX=Math.min(x0,x1),hiX=Math.max(x0,x1),loY=Math.min(y0,y1),hiY=Math.max(y0,y1),loZ=Math.min(z0,z1),hiZ=Math.max(z0,z1);q([loX,hiY,
loZ],[loX,hiY,hiZ],[hiX,hiY,hiZ],[hiX,hiY,loZ]);q([loX,loY,loZ],[hiX,loY,loZ],[hiX,loY,hiZ],[loX,loY,hiZ]);q([loX,loY,loZ],[loX,hiY,loZ],[hiX,hiY,loZ],[hiX,loY,
loZ]);q([hiX,loY,hiZ],[hiX,hiY,hiZ],[loX,hiY,hiZ],[loX,loY,hiZ]);q([loX,loY,hiZ],[loX,hiY,hiZ],[loX,hiY,loZ],[loX,loY,loZ]);q([hiX,loY,loZ],[hiX,hiY,loZ],[hiX,
hiY,hiZ],[hiX,loY,hiZ]);};const x0=99.7,x1=104.2,z0=146.5,z1=155.0,count=13;const startY=heightFn(x0,150.8)+.132,endY=heightFn(x1,150.8)+.132,dx=(x1-x0)/count;
for(let i=0;i<count;i++){const xa=x0+i*dx,xb=x0+(i+1)*dx,t0=i/count,t1=(i+1)/count;const yTop=startY+(endY-startY)*t0,yNext=startY+(endY-startY)*t1;const yBot=
Math.min(heightFn(xa,150.8),heightFn(xb,150.8),yNext)-.05;q([xa,yTop,z0],[xa,yTop,z1],[xb,yTop,z1],[xb,yTop,z0]);q([xb,yTop,z1],[xb,yTop,z0],[xb,yBot,z0],[xb,
yBot,z1]);q([xa,yBot,z0],[xa,yTop,z0],[xb,yTop,z0],[xb,yBot,z0]);q([xb,yBot,z1],[xb,yTop,z1],[xa,yTop,z1],[xa,yBot,z1]);}
const yMin=Math.min(startY,endY)-.08,yMax=Math.max(startY,endY)+.10;box(x0,x1,yMin,yMax,z0-.40,z0);box(x0,x1,yMin,yMax,z1,z1+.40);for(const [za,zb]of [[114.0,
146.1],[155.4,193.5]]){const segs=Math.max(4,Math.round((zb-za)/2.5));for(let k=0;k<segs;k++){const s0=za+(zb-za)*k/segs,s1=za+(zb-za)*(k+1)/segs,sm=(s0+s1)*.5;
const hWest=heightFn(101.6,sm),hEast=heightFn(102.2,sm);const yLo=hEast-.35,yHi=Math.max(hWest,hEast)+.42;box(101.60,102.08,yLo,yHi,s0,s1);box(101.56,102.12,yHi,
yHi+.06,s0,s1);}}
return {v:new Float32Array(g.v),detailWidth:0};}
function emitLakeHeritage(engine){const court=data.court;Y.SnowMemorial?.emit(engine);Y.CijiGate?.emit(engine);Y.CijiWillowBank?.emit(engine);if(court){const ring=
court.edge.concat(court.rear),top=new G.Geometry(),wall=new G.Geometry(),cap=new G.Geometry();const pt=(p,h)=>[p[0],h,p[1]],h=court.surface;for(const tri of Y.Footprints.capTriangles(
[ring.concat([ring[0]])]))top.tri(...tri.map(p=>pt(p,h)),tri.map(([x,z])=>[x,z]));for(const [i,a]of ring.entries()){const b=ring[(i+1)%ring.length],dx=b[0]-a[0],
dz=b[1]-a[1],l=Math.hypot(dx,dz),nx=-dz/l,nz=dx/l;if(i===court.edge.length||Y.CijiWillowBank&&i<court.edge.length-1)continue;const at=(s,y,inset=0)=>[a[0]+dx*s+
nx*inset,y,a[1]+dz*s+nz*inset];for(let course=0;course<5;course++){const y=h-.105-.275*course,count=Math.max(1,Math.ceil(l/1.1)),shift=course%2?.5:0;for(let n=-
1;n<count;n++){const t=Math.max(0,(n+shift)/count)+.004/l,u=Math.min(1,(n+1+shift)/count)-.004/l;if(u<=t)continue;wall.quad(at(t,y),at(u,y),at(u,y-.266),at(t,y-
.266));}}
cap.quad(at(0,h-.002,.19),at(1,h-.002,.19),at(1,h+.005,-.028),at(0,h+.005,-.028));cap.quad(at(0,h+.005,-.028),at(1,h+.005,-.028),at(1,h-.104,-.009),at(0,h-.104,
-.009));}
for(const [name,g,color,mat]of [['court',top,'#aaa99f',55],['facing',wall,'#837f71',21],['coping',cap,'#a6a599',21]])
engine.add('site-temple-'+name,g,M.identity(),color,[mat,court.id,0,0]);}
const f=Y.CAMPUS.features.find(f=>f.properties.pickId===1109);if(!f)return;Y.BellPavilion?.emit(engine,f.properties.centre);const [cx,cz]=f.properties.centre,
box=G.box(),n=6;for(let i=0;i<n;i++){const a=(i+.5)*Math.PI/3,c=Math.cos(a),s=Math.sin(a),yaw=Math.PI/2-a;const add=(u,y,w,h,col)=>engine.add(
'site-bell-lattice',box,M.transform([cx+2.97*c+u*s,.10+y,cz+2.97*s-u*c],[w,h,.048],yaw),col,[20,1109,0,0]);for(const side of [-1,1]){add(side*.83,4.42,1.53,.045,
'#387976');add(side*.63,4.60,1.05,.041,'#538b80');add(side*1.12,4.52,.042,.218,'#498278');add(side*.24,4.30,.042,.242,'#498278');add(side*.20,4.42,.041,.488,
'#96553e');}}}
function emitScienceEntrance(engine){const lettering=Y.Science3EastLettering;if(!lettering)return;const cx=408.5635,cz=172.442,nx=.9990178658161439,nz=-
.044309183925647574;const yaw=Math.atan2(nx,nz);const transform=(x,y,z,scale=[1,1,1])=>M.transform([cx+x*nz+z*nx,y,cz-x*nx+z*nz],scale,yaw);const box=G.box(),
stone=[24,8,0,0];const paving=[new G.Geometry(),new G.Geometry()];function patch(left,right,near,far,group){const at=(u,v)=>{const x=cx+u*nz+v*nx,z=cz-u*nx+v*nz;
return [x,Y.Landscape42.elevation(x,z)+.115,z];};paving[group].quad(at(left,near),at(left,far),at(right,far),at(right,near));}
patch(-8.65,8.65,4.00,5.15,0);patch(-8.65,-7.45,5.15,13.4,0);patch(7.45,8.65,5.15,13.4,0);patch(-7.45,7.45,5.15,13.4,1);patch(-8.65,8.65,13.4,14.25,0);engine.add(
'site-walk-science3-border',paving[0],M.identity(),'#b2b0a6',[26,8,0,0]);engine.add('site-walk-science3-inset',paving[1],M.identity(),'#757776',[26,8,0,0]);
function fascia(x,y,z,w,h,d){engine.add('site-science3-fascia',box,transform(x,y,z,[w,h,d]),'#c7c4c0',stone);}
fascia(0,5.10,2.95,17.3,.94,.16);fascia(0,5.62,3.005,17.3,.14,.23);fascia(0,4.66,3.005,17.3,.13,.23);for(const x of [-8.1,-3.7,3.7,8.1])fascia(x,5.14,3.01,1.05,
.83,.22);const position=transform(0,0,0),letters=new G.Geometry();const points=lettering.xy.map(([x,y])=>[-1.92+(x-42)*.002073,4.89+(y+259)*.00201]);const front=
points.map(([x,y])=>[x,y,3.072]),back=points.map(([x,y])=>[x,y,3.032]);for(let i=0;i<lettering.triangles.length;i+=3){const t=lettering.triangles;letters.tri(
front[t[i]],front[t[i+1]],front[t[i+2]]);}
for(const ring of lettering.rings){for(let i=0;i<ring.length;i++){const a=ring[i],b=ring[(i+1)%ring.length];letters.quad(back[a],back[b],front[b],front[a]);}}
engine.add('site-science3-name',letters,position,'#cba35a',[9,8,0,0]);const disc=new G.Geometry(),rim=new G.Geometry(),segments=36;const mark=(angle,radius,z)=>
[-2.53+Math.cos(angle)*radius,5.14+Math.sin(angle)*radius,z];for(let i=0;i<segments;i++){const a=2*Math.PI*i/segments,b=2*Math.PI*(i+1)/segments;disc.tri([-2.53,
5.14,3.079],mark(a,.202,3.079),mark(b,.202,3.079));rim.quad(mark(a,.202,3.078),mark(a,.253,3.078),mark(b,.253,3.078),mark(b,.202,3.078));rim.quad(mark(a,.253,
3.032),mark(b,.253,3.032),mark(b,.253,3.078),mark(a,.253,3.078));}
engine.add('site-science3-emblem-face',disc,position,'#495378',[29,8,0,0]);engine.add('site-science3-emblem-rim',rim,position,'#d5d2c8',[9,8,0,0]);}
function museumLettering(){const glyphs=Y.MuseumInscriptionStrokes;if(!glyphs)throw Error('Museum inscription source is unavailable');const g=new G.Geometry(),
scale=7.27/1344;for(const [left,strokes]of glyphs)for(const path of strokes){const sections=path.map(([x,y,width],i)=>{const a=path[Math.max(0,i-1)],b=path[Math.min(
path.length-1,i+1)],dx=b[0]-a[0],dy=b[1]-a[1],len=Math.hypot(dx,dy);const u=(540+left+x/1.78-1076)*scale,h=(253-183-y/1.78)*scale;const radius=width*scale/3.56,
nx=dy/len*radius,ny=dx/len*radius;return [[u-nx,h-ny,.036],[u-nx*.60,h-ny*.60,.048],[u+nx*.45,h+ny*.45,.051],[u+nx,h+ny,.035]];});for(let i=1;i<sections.length;
i++)for(let j=0;j<3;j++){const a=sections[i-1],b=sections[i];g.quad(a[j],b[j],b[j+1],a[j+1]);}}
return {v:new Float32Array(g.v)};}
function fitMuseum(key,source,geometry){if(!['history240-shell-history240-upper-plane','history240-shell-history240-upper-box',
'history240-shell-waterside-planted-grade'].includes(key))return null;const data=new Float32Array(source);let shape=geometry;if(key.endsWith('upper-plane')){if(
data.length!==28||data[21]!==57||data[20]!==8)throw Error('Review museum title face');shape=museumLettering();for(const j of [0,4]){const scale=Math.hypot(data[
j],data[j+1],data[j+2]);for(let k=0;k<3;k++)data[j+k]/=scale;}
data.set(M.color('#d8b06b'),16);data[20]=29;data.set([0,0,1,1],24);}else if(key.endsWith('upper-box')){let matched=0;for(let i=0;i<data.length;i+=28){const width=
Math.hypot(data[i],data[i+2]);if(data[i+21]===57&&data[i+20]===5&&Math.abs(width-7.27)<.001)data.set(M.color('#426e59'),i+16);if(data[i+21]!==57||data[i+20]!==9||
Math.abs(width-7)>.001)continue;const depth=Math.hypot(data[i+8],data[i+10]);for(let k=0;k<3;k++)data[i+12+k]-=.16*data[i+8+k]/depth;for(let k=0;k<3;k++){data[i+
k]*=7.24/7;data[i+4+k]*=1.21/.8;}
data.set(M.color('#386c5c'),i+16);matched++;}
if(matched!==1)throw Error('Review museum transom');}else {if(data.length!==28||data[20]!==3||data[21]!==57)throw Error('Review museum planted bank');data.set(M.color(
'#88976a'),16);data[20]=0;}
return {geometry:shape,data,spatial:Y.Visibility.prepare(data,shape),count:data.length/28};}
function gardenStairOpening(geometry){const g=new G.Geometry(),v=geometry.v,left=77.35,right=84.65,inner=101.79;let opened=0;for(let i=0;i<v.length;i+=48){const a=
[v[i],v[i+2]],b=[v[i+8],v[i+10]];if(Math.abs(a[0]-57.2)>.001||Math.abs(b[0]-91.3)>.001){g.v.push(...v.slice(i,i+48));continue;}
const lip=x=>a[1]+(x-a[0])*(b[1]-a[1])/(b[0]-a[0]);const panel=(lo,hi)=>g.quad([lo,-3.3,lip(lo)],[hi,-3.3,lip(hi)],[hi,.12,lip(hi)],[lo,.12,lip(lo)]);panel(a[0],
left);panel(right,b[0]);g.quad([left,.20,inner],[left,.12,lip(left)+.25],[right,.12,lip(right)+.25],[right,.20,inner]);for(const x of [left,right])g.quad([x,-
3.3,inner],[x,-3.3,lip(x)],[x,.12,lip(x)],[x,.20,inner]);opened++;}
if(opened!==1)throw Error('Boya south retaining edge changed');return {v:new Float32Array(g.v)};}
function gardenRock(){const g=new G.Geometry(),rings=[],n=18;for(const [y,r]of [[-.93,.67],[-.71,.95],[-.42,.93],[-.38,1.05],[-.15,.96],[-.10,1.01],[.33,.91],[
.37,.94],[.67,.81],[.88,.57]]){const ring=[];for(let i=0;i<n;i++){const a=i*2*Math.PI/n,k=r*(1+.09*Math.cos(3*a+.8)+.055*Math.sin(7*a)),x=Math.cos(a)*k,z=Math.sin(
a)*k;ring.push([x+.08*y,y+.12*x-.04*z+.036*Math.sin(3*a),z]);}
if(rings.length){const last=rings[rings.length-1];for(let i=0;i<n;i++){const j=(i+1)%n;g.quad(last[i],ring[i],ring[j],last[j]);}}
rings.push(ring);}
for(let i=0;i<n;i++){const j=(i+1)%n;g.tri([0,.94,0],rings.at(-1)[j],rings.at(-1)[i]);g.tri([0,-.96,0],rings[0][i],rings[0][j]);}
return {v:new Float32Array(g.v)};}
function pondLift(segment){return segment>=6?.57:segment>=3?.30:0;}
function gardenPool(geometry,water){const v=geometry.v,g=new G.Geometry();if(v.length!==8*48)throw Error('Review the Boya garden pool stations');const raised=(p,
h)=>[p[0],p[1]+h,p[2]];for(let i=0;i<8;i++){const points=[0,8,16,40].map(j=>Array.from(v.slice(i*48+j,i*48+j+3)));const [a,b,c,d]=points,h=pondLift(i),prior=
pondLift(i-1);g.quad(...points.map(p=>raised(p,h)),[0,1,0]);if(!water){const wall=(from,to,out,depth)=>{const levels=[[0,.02],[-.035,.035],[-.055,0],[-depth*.52,
-.015],[-depth*.55,.020],[-depth,0]];for(let j=1;j<levels.length;j++){const pt=(p,[y,r])=>[p[0]+out[0]*r,p[1]+h+y,p[2]+out[1]*r];g.quad(pt(from,levels[j-1]),pt(
to,levels[j-1]),pt(to,levels[j]),pt(from,levels[j]));}};const along=M.norm([b[0]-a[0],b[2]-a[2]]),left=[-along[1],along[0]];wall(a,b,left,h+.16);wall(c,d,left.map(
n=>-n),h+.16);if(h>prior)wall(d,a,along.map(n=>-n),h-prior+.035);}else if(h>prior){for(const [start,end]of [[.07,.29],[.33,.62],[.67,.93]]){const endPoint=(t,y,
run)=>{const q=M.lerp(a,d,t),next=M.lerp(b,c,t),dir=M.norm([q[0]-next[0],q[2]-next[2]]);return [q[0]+dir[0]*run,q[1]+y,q[2]+dir[1]*run];};g.quad(endPoint(start,
h,0),endPoint(end,h,0),endPoint(end,h-.035,.075),endPoint(start,h-.035,.075));g.quad(endPoint(start,h-.035,.075),endPoint(end,h-.035,.075),endPoint(end,prior,
.10),endPoint(start,prior,.10));}}}
return {v:new Float32Array(g.v)};}
const hotelTreeParts=new Map([['080-garden-trees-cyl7_0.58','wood'],['080-garden-trees-cyl8_1','shade'],['080-garden-trees-crown','light']]);let gardenTreeGeometry,
gardenRootRows;function registerGardenTrees(trunks){gardenRootRows=trunks?new Float32Array(trunks):null;}
function gardenTrees(key,source){const part=hotelTreeParts.get(key),roots=gardenRootRows;if(!roots||roots.length!==8*28)throw Error(
'Boya courtyard planting changed');const rows=new Float32Array(roots.length);gardenTreeGeometry||=Y.Trees46.geometry('broad',4);for(let j=0;j<roots.length;j+=28){
const h=roots[j+5]/.57;rows.set(source.subarray(0,28),j);rows.set(M.transform([roots[j+12],roots[j+13],roots[j+14]],[h,h,h],j/28*2.39996),j);rows.set(M.color(
part==='wood'?'#766f60':part==='shade'?'#547447':'#738955'),j+16);rows[j+20]=part==='wood'?6:45;rows[j+22]=part==='wood'?0:1;}
const src=gardenTreeGeometry[part],typed=g=>({v:new Float32Array(g.v)}),geometry=typed(src);return {data:rows,geometry,count:rows.length/28,spatial:Y.Visibility.prepare(
rows,geometry),qualityRole:'tree',qualityLods:src.qualityLods.map(typed)};}
let shorePaving;function stoneApron(){if(shorePaving)return shorePaving;const lake=Y.CAMPUS.features.find(f=>f.properties.pickId===252).geometry.coordinates[0];
const marker=Y.CAMPUS.features.find(f=>f.properties.pickId===1103).properties.centre;let distance=Infinity,a,b;for(let j=1;j<lake.length;j++){const d=Y.Footprints.distSegment(
marker,lake[j-1],lake[j]);if(d<distance){distance=d;a=lake[j-1];b=lake[j];}}
if(a[0]>b[0])[a,b]=[b,a];const len=Math.hypot(b[0]-a[0],b[1]-a[1]),tx=(b[0]-a[0])/len,tz=(b[1]-a[1])/len;const xyz=([u,v],y)=>[marker[0]+tx*u-tz*(v-distance),y,
marker[1]+tz*u+tx*(v-distance)];const outline=[[-8.28,1.03],[-5.7,.78],[-2.9,.57],[-1.0,.70],[1.3,.38],[3.24,.73],[5.9,.47],[7.03,1.14],[6.8,2.37],[5.0,3.55],[
2.1,4.56],[.42,6.13],[-1.63,6.22],[-3.8,4.85],[-5.89,3.82],[-8.18,3.21],[-8.65,2.07]];const bed=new G.Geometry(),slabs=Array.from({length:6},()=>new G.Geometry(
)),rng=M.rng(11031116);const ring=[...outline,outline[0]];for(const t of Y.Footprints.capTriangles([ring])){const world=t.map(p=>xyz(p,.138));if(M.cross(M.sub(
world[1],world[0]),M.sub(world[2],world[0]))[1]<0)world.reverse();bed.tri(...world);}
const normals=outline.map(([u,v],i)=>{const q=ring[i+1],du=q[0]-u,dv=q[1]-v,l=Math.hypot(du,dv);return [dv/l,-du/l];});function shoulder(i,offset,h){const a=
normals[(i+outline.length-1)%outline.length],b=normals[i],m=offset/(1+a[0]*b[0]+a[1]*b[1]),p=outline[i];return xyz([p[0]+m*(a[0]+b[0]),p[1]+m*(a[1]+b[1])],h);}
const rim=outline.map(p=>xyz(p,.138));const lip=outline.map((p,i)=>shoulder(i,.088+.025*Math.sin(i*2.3),.101));const toe=outline.map((p,i)=>shoulder(i,(p[1]>2?.36:
.24)+.046*Math.cos(i*1.91),-.075));for(let i=0;i<outline.length;i++){const j=(i+1)%outline.length;bed.quad(rim[i],rim[j],lip[j],lip[i]);bed.quad(lip[i],lip[j],
toe[j],toe[i]);}
const seeds=[];for(let v=-.4;v<7.2;v+=.83)for(let u=-9.4;u<8.4;u+=1.19)
seeds.push([u+(rng()-.5)*.77+(Math.round(v/.83)%2)*.34,v+(rng()-.5)*.56]);function clip(poly,nx,nz,h){const result=[];let a=poly.at(-1),da=a[0]*nx+a[1]*nz-h;for(
const b of poly){const db=b[0]*nx+b[1]*nz-h;if((da<0)!==(db<0)){const t=da/(da-db);result.push([a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t]);}
if(db<=0)result.push(b);a=b;da=db;}
return result;}
for(const [i,p]of seeds.entries()){let poly=outline;for(const q of seeds){const du=q[0]-p[0],dv=q[1]-p[1],d=Math.hypot(du,dv);if(!d||d>3.4)continue;poly=clip(
poly,du,dv,(q[0]*q[0]+q[1]*q[1]-p[0]*p[0]-p[1]*p[1])/2-.020*d);if(poly.length<3)break;}
if(poly.length<3)continue;const g=slabs[i%6],top=.156+rng()*.019,slope=(rng()-.5)*.014;const face=poly.map(q=>xyz(q,top+slope*(q[0]-p[0])));for(let j=1;j+1<face.length;
j++)g.tri(face[0],face[j+1],face[j]);for(let j=0;j<face.length;j++){const k=(j+1)%face.length;g.quad(face[k],xyz(poly[k],.134),xyz(poly[j],.134),face[j]);}}
const ledges=[[-5.9,.08,1.18,.64,.26],[-4.55,.51,.78,.48,.25],[-2.74,.07,1.28,.72,.31],[-1.27,.48,.69,.47,.22],[.42,.02,1.34,.72,.33],[1.96,.42,.79,.53,.27],[
3.66,-.05,1.19,.68,.29],[5.18,.40,.90,.54,.26],[6.38,.08,.72,.58,.22]];for(const [i,[u,v,r,t,h]]of ledges.entries()){const g=slabs[(i+4)%6],outline=[],count=8+i%
3,angle=rng()*.6;for(let j=0;j<count;j++){const a=angle+2*Math.PI*j/count,shape=.77+.27*rng();outline.push([Math.cos(a)*r*shape,Math.sin(a)*t*shape]);}
const ring=(scale,y,shift)=>outline.map(([x,z])=>xyz([u+scale*x+shift,v+scale*z],y+z*.094+rng()*.027));const toe=ring(.97,-.14,.04),shoulder=ring(1,.073,0),cap=
ring(.77,h,-.08);for(let j=0;j<count;j++){const k=(j+1)%count;g.quad(toe[j],shoulder[j],shoulder[k],toe[k]);g.quad(shoulder[j],cap[j],cap[k],shoulder[k]);g.tri(
xyz([u-.13,v+.06],h+.035),cap[k],cap[j]);}}
return shorePaving={bed,slabs};}
function stoneFacets(name){const data=Y.WeimingStoneFace,mesh=new G.Geometry(),coords=data.points,scale=data.unitsPerMetre;const p=i=>[coords[3*i]/scale,coords[
3*i+1]/scale,coords[3*i+2]/scale],indices=data[name];for(let j=0;j<indices.length;j+=3){const a=p(indices[j]),b=p(indices[j+1]),c=p(indices[j+2]);mesh.tri(a,b,c,
[a.slice(0,2),b.slice(0,2),c.slice(0,2)]);}
return mesh;}
function eastGateCap(){const g=new G.Geometry(),corners=[[-1,-1],[1,-1],[1,1],[-1,1]];const levels=[[0,.46],[0,.50],[.065,.50],[.102,.483],[.16,.443],[.31,.354],
[.49,.267],[.68,.197],[.82,.144],[.86,.100]];const point=(i,t,y,r)=>{const a=corners[i],b=corners[(i+1)%4],turn=Math.abs(2*t-1)**4;return [(a[0]+t*(b[0]-a[0]))*
r,y+.046*turn*Math.max(0,1-y/.68),(a[1]+t*(b[1]-a[1]))*r];};for(let j=1;j<levels.length;j++)for(let i=0;i<4;i++)for(let k=0;k<6;k++){const [y,r]=levels[j-1],[h,
q]=levels[j],a=k/6,b=(k+1)/6;g.quad(point(i,a,y,r),point(i,a,h,q),point(i,b,h,q),point(i,b,y,r));}
const collar=[[.835,.106],[.88,.110],[.927,.110],[.96,.097],[1.105,.097],[1.13,.104],[1.185,.104],[1.21,.085],[1.21,.057]];function at(i,y,r){const a=(i+.5)*
Math.PI/4;return [r*Math.cos(a),y,r*Math.sin(a)];}
for(let j=1;j<collar.length;j++)for(let i=0;i<8;i++)
g.quad(at(i,...collar[j-1]),at(i,...collar[j]),at(i+1,...collar[j]),at(i+1,...collar[j-1]));return {v:new Float32Array(g.v)};}
function emitEastGateTablet(engine){const gate=Y.CAMPUS?.features.find(f=>f.properties.id==='node/2748949454');if(!gate)return;const [x,z]=gate.geometry.coordinates,
m=M.transform([x,.12,z],[1,1,1],Math.PI/2);const g=new G.Geometry(),ring=(w,h,d)=>[[-w,-h],[w,-h],[w,h],[-w,h]].map(([u,v])=>[14.6+u,2.18+v,d]);const rings=[[
1.425,.857,.363],[1.425,.857,.480],[1.398,.830,.51],[1.337,.771,.51],[1.323,.756,.466],[1.320,.753,.446]].map(args=>ring(...args));for(let j=1;j<rings.length;j++)for(
let i=0;i<4;i++){const a=rings[j-1],b=rings[j],n=(i+1)%4;g.quad(a[i],a[n],b[n],b[i]);}
g.quad(...rings[rings.length-1]);engine.add('east-gate-north-stone-panel',g,m,'#d9d9ce',[24,gate.properties.pickId,0,0]);}
function centralGateStones(source){const hinges=[];for(let i=0;i<source.length;i+=28){if(source[i+21]!==54||source[i+20]!==10)continue;if(Math.abs(Math.hypot(
source[i],source[i+2])-.43*.62689834)<.0001&&Math.abs(source[i+5]-.43*.96902876)<.0001&&Math.abs(Math.hypot(source[i+8],source[i+10])-.67*.84859166)<.0001)hinges.push(
i);}
if(!hinges.length)return [];if(hinges.length!==6)throw Error('Review the six West Gate hinge stones');const a=hinges[0],along=i=>source[i+12]*source[a]+source[i+
14]*source[a+2];hinges.sort((i,j)=>along(i)-along(j));return [hinges[2],hinges[3]];}
const westGateFields=[{name:'passage',x:-464.66,z:-138.51,along:-.34,width:1.05},{name:'lattice',x:-464.61,z:-134.88,along:-.75,width:.99}];const westGateFieldKey=
'west-gate-landscape-reserve';function westGateFieldSlot(source,i,box){if(source[i+21]!==54||source[i+20]!==20||source[i+8]>=0)return null;const part=source[i+
23];if(box?Math.abs(part-1.50)>.0001:Math.min(Math.abs(part-1.48),Math.abs(part-1.49))>.0001)return null;return westGateFields.find(p=>Math.abs(source[i+12]-p.x)<
.025&&Math.abs(source[i+14]-p.z)<.025);}
function fieldRows(source,box){const rows=[];for(let i=0;i<source.length;i+=28)if(westGateFieldSlot(source,i,box))rows.push(i);return rows;}
function withoutRows(source,geometry,spatial,removed){if(!removed.length)return null;return K.filterRows(source,spatial||Y.Visibility.prepare(source,geometry),
removed.map(i=>i/28).sort((a,b)=>a-b),geometry);}
function fitWestGateStones(source,geometry,spatial){return withoutRows(source,geometry,spatial,centralGateStones(source));}
function fitSharedBoxes(source,geometry,spatial){const removed=fieldRows(source,true);if(Y.WestGateDrums)removed.push(...centralGateStones(source));const gate=
withoutRows(source,geometry,spatial,removed);const prior=Y.BoyaWindows?Y.BoyaWindows.fit(source,geometry,spatial,gate):gate;return Y.QiuNorthSteps?.fit(
'v30-box',source,geometry,prior)||prior;}
function emitWestGatePainting(engine,triangle,frame,painting,part){if(!painting)return;for(const [layerIndex,layer]of painting.layers.entries()){const depth=
.002+layerIndex*.0005;for(const [x0,y0,x1,y1,x2,y2]of layer.triangles){const a=x1-x0,b=y1-y0,c=x2-x0,d=y2-y0,det=a*d-b*c;if(Math.abs(det)<1e-9)continue;const m=
frame.slice();for(let k=0;k<3;k++){const right=frame[k],up=frame[k+4],u=right*a+up*b,v=right*c+up*d;m[k]=det>0?u:v;m[k+4]=det>0?v:u;m[k+12]+=right*(x0-.5)+up*(
y0-.5)+frame[k+8]*depth;}
engine.add('west-gate-painted-scenes',triangle,m,layer.color,[20,54,0,part]);}}}
function emitWestGateFields(engine,source){if(!source)return;const rows=fieldRows(source,true);if(!rows.length)return;const g=new G.Geometry(),triangle=new G.Geometry(
).tri([0,0,0],[1,0,0],[0,1,0]);const profile=[[-.50,.431],[-.43,.453],[-.33,.460],[-.25,.475],[-.13,.495],[0,.50],[.13,.495],[.25,.475],[.33,.460],[.43,.453],[
.50,.431]];for(let i=1;i<profile.length;i++){const [y,w]=profile[i-1],[top,half]=profile[i];g.quad([-w,y,0],[w,y,0],[half,top,0],[-half,top,0]);}
for(const i of rows){const field=westGateFieldSlot(source,i,true);const m=M.identity();for(const j of [0,4,8]){const size=Math.hypot(source[i+j],source[i+j+1],
source[i+j+2]);for(let k=0;k<3;k++)m[j+k]=source[i+j+k]/size;}
for(let k=0;k<3;k++)m[12+k]=source[i+12+k]+m[k]*field.along-m[8+k]*.009;const painting=Y.WestGatePaintedScenes?.fields[field.name];for(const [inset,depth,tint]of [
[0,0,'#ad9666'],[.012,.002,painting?.background||'#929389']]){const layer=m.slice(),width=field.width-2*inset,height=field.width/5-2*inset;for(let k=0;k<3;k++){
layer[k]*=width;layer[4+k]*=height;layer[12+k]+=m[8+k]*depth;}
engine.add(westGateFieldKey,g,layer,tint,[20,54,0,source[i+23]]);if(inset)emitWestGatePainting(engine,triangle,layer,painting,source[i+23]);}}}
function emitWestGateStones(engine,source){const drum=Y.WestGateDrums;if(!drum||!source)return;for(const i of centralGateStones(source)){const m=M.identity();
for(const j of [0,4,8]){const scale=Math.hypot(source[i+j],source[i+j+1],source[i+j+2]);for(let k=0;k<3;k++)m[j+k]=source[i+j+k]/scale;}
m[12]=source[i+12]+m[8]*.15*.84859166;m[13]=source[i+13]-(.45-.285)*.96902876;m[14]=source[i+14]+m[10]*.15*.84859166;engine.add(drum.key,drum.geometry(),m,
'#aaa79a',[10,54,0,.6]);}}
function fitCourtyard(key,source,geometry,spatial){if(Y.WestGateRoad?.sourceKeys.has(key)||key===Y.YannanSouthPaving?.sourceKey||Y.BeigongGarden?.handles(key)||
Y.CampusRoadJunctions?.handles(key)||Y.XiaoyunPaths?.handles(key)||Y.WestShoreFootpath?.handles(key)){let fitted=Y.WestGateRoad?.fit(key,source,geometry);
function combine(next){if(!next)return;if(!fitted){fitted=next;return;}
const previous=fitted.removedTriangles;const added=next.removedTriangles.map(face=>{for(const removed of previous)if(removed<=face)face++;return face;});fitted=
{...next,removedTriangles:[...previous,...added].sort((a,b)=>a-b)};}
if(key===Y.YannanSouthPaving?.sourceKey)
combine(Y.YannanSouthPaving.fit(key,source,fitted?.geometry||geometry,spatial));if(Y.BeigongGarden?.handles(key))
combine(Y.BeigongGarden.fit(key,source,fitted?.spatial||spatial,fitted?.geometry||geometry));if(Y.CampusRoadJunctions?.handles(key))
combine(Y.CampusRoadJunctions.fit(key,source,fitted?.spatial||spatial,fitted?.geometry||geometry));if(Y.XiaoyunPaths?.handles(key))
combine(Y.XiaoyunPaths.fit(key,source,fitted?.spatial||spatial,fitted?.geometry||geometry));if(Y.WestShoreFootpath?.handles(key))
combine(Y.WestShoreFootpath.fit(key,source,fitted?.spatial||spatial,fitted?.geometry||geometry));return fitted||null;}
if(Y.ZhihuaEastCourt?.handles(key))return Y.ZhihuaEastCourt.fit(key,source);if(key==='box'){const removed=Y.LiandaSteleSeat?.oldRows(source)||[],west=Y.CampusTerrain?.westPlateRow(
source)??-1;if(west>=0)removed.push(west);if(Y.IslandBridgeStonework)removed.push(...Y.IslandBridgeStonework.oldBoxRows(source));if(Y.EastGatePlaque)for(let i=0;
i<source.length;i+=28){if(Y.CeremonialGateStonework.isFormerTablet(source,i))removed.push(i);}
return withoutRows(source,geometry,spatial,removed);}
if(Y.ShaoyuanEastPortico?.screenKeys.has(key))return Y.ShaoyuanEastPortico.fit(key,source,geometry);if(Y.PhilosophyPorch?.handles(key))return Y.PhilosophyPorch.fit(
key,source,geometry);if(key===Y.ScienceTwoSouthPorch?.shellKey)return Y.ScienceTwoSouthPorch.fitShell(key,source,geometry);if(Y.PavilionEaves?.handles(key))return Y.PavilionEaves.fit(
key,source,geometry);if(Y.AlumniBridgeSite?.body(key))return Y.AlumniBridgeSite.fitBody(key,source,geometry);if(Y.OldBiologyEntry?.sourceKeys.has(key))return Y.OldBiologyEntry.fit(
key,source,geometry);if(key==='v30-v9-painted-diamond')return withoutRows(source,geometry,null,fieldRows(source,false));if(key===Y.QiuNorthPlaza?.wheelKey)return Y.QiuNorthPlaza.fitWheels(
source,geometry);if(Y.WenshiEave?.keys.has(key))return Y.WenshiEave.fit(key,source,geometry);if(key==='v30-box')return fitSharedBoxes(source,geometry);if(Y.QiuNorthSteps?.handles(
key))return Y.QiuNorthSteps.fit(key,source,geometry);if(key===Y.CeremonialGateStonework?.leafKey)return Y.CeremonialGateStonework.fitLeaves(source,geometry);if(
key==='gate40-cap'){if(source.length!==6*28||!Array.from({length:6},(_,i)=>source[i*28+21]===764).every(Boolean))
throw Error('Review the east gate pier caps');const mesh=eastGateCap();return {geometry:mesh,data:source,count:6,spatial:Y.Visibility.prepare(source,mesh)};}
if(Y.CentralLandmarks?.tabletWingKeys.has(key))
return Y.CentralLandmarks.fitTabletWing(key,source,geometry);if(key.startsWith('heritage31-stone-paving307-')&&Y.WeimingStoneFace){const index=Number(key.slice(
key.lastIndexOf('-')+1)),g=stoneApron().slabs[index];if(!g?.v.length||source.length!==28||source[21]!==1103)throw Error('Review the lake marker paving');const mesh=
{v:new Float32Array(g.v)},data=new Float32Array(source);data.set(M.identity());data.set(M.color(['#b8afa5','#afaba3','#b1a9a0','#bcb1a4','#a3a39d','#b5b2a8'][
index]),16);data[20]=24;return {geometry:mesh,data,count:1,spatial:Y.Visibility.prepare(data,mesh)};}
if(key==='plane'&&(Y.WeimingStoneFace||Y.EastGatePlaque)){const lake=[],letters=[];for(let i=0;i<source.length;i+=28){if(Y.WeimingStoneFace&&source[i+21]===1103&&
source[i+20]===8)lake.push(i);if(Y.EastGatePlaque&&Y.CeremonialGateStonework.isFormerLetter(source,i))letters.push(i);}
if(Y.WeimingStoneFace&&lake.length!==3)throw Error('Review the three former Weiming Stone labels');if(Y.EastGatePlaque&&letters.length!==4)throw Error(
'Review the four former East Gate atlas characters');return withoutRows(source,geometry,spatial,[...lake,...letters]);}
if(Y.WeimingStoneFace&&key==='heritage31-inscription-rock307'){if(source.length!==28||source[21]!==1103)throw Error('Review the Weiming Stone site frame');const mesh=
{v:new Float32Array(stoneFacets('body').v)},data=new Float32Array(source);data.set(M.color('#656961'),16);return {geometry:mesh,data,count:1,spatial:Y.Visibility.prepare(
data,mesh)};}
if(Y.NewSunCourt?.sourceKeys.has(key))return Y.NewSunCourt.fit(key,source,geometry);if(Y.HallStageRoof&&key===Y.HallStageRoof.roofKey){const stage=Y.HallStageRoof.fitField(
source,geometry);return Y.HallCourtRoof?Y.HallCourtRoof.fitSkin(source,stage.geometry):stage;}
if(Y.HallCourtRoof?.wingSkins.has(key)){const mesh=key===Y.HallStageRoof?.fasciaKey?Y.HallStageRoof.fitFascia(source,geometry):geometry;return Y.HallCourtRoof.fitSkin(
source,mesh);}
if(Y.LuceCourt&&(Y.LuceCourt.plinthKeys.has(key)||key==='v30-footprint-base-144'))return Y.LuceCourt.fit(key,source);if(Y.BellPavilion?.sourceKeys.has(key))return Y.BellPavilion.fit(
key,source,geometry);if(Y.TeachingCourtModel?.sections.has(key))return Y.TeachingCourtModel.fitWall(key,source,geometry);if(key===
'studentcenter46-east-front-upper-box'||key==='studentcenter46-east-front-lower-box')return Y.CentralLandmarks.fitSunEntrance(key,source,geometry);if(key===
'studentcenter46-stair-bridge-box'||key.startsWith('studentcenter195-rails145-steel-'))return Y.CentralLandmarks.fitMainBridge(key,source,geometry);if(
westProfile&&key.startsWith('studentcenter46-west-'))
return Y.CentralLandmarks.fitWestWing(key,source,geometry,westProfile);if(key==='hall45-entry-box'||key==='hall45-band151-stone'||key==='hall45-band151-plaque'||
key==='hall-octagon-proportion178-glass'||key==='v30-flat-roof-45-hall-wings')
return Y.CentralLandmarks?.fitHall(key,source,geometry);if(hotelTreeParts.has(key))return gardenTrees(key,source);if(!['080-court-floor','008-court-grass-floor',
'080-garden-stairs-box','080-court-retaining-wall','080-garden-pool','080-garden-pool-edge','080-garden-stones-sphereSmooth','studentcenter46-main-door-box',
'studentcenter195-main-door-bottom-box','studentcenter195-side-stairs-boundary-box'].includes(key))return null;const data=key===
'studentcenter195-side-stairs-boundary-box'&&Y.NewSunNorthCourt?Y.NewSunNorthCourt.edgeRows(source):new Float32Array(source);let shape=geometry;if(key.endsWith(
'floor')){data[20]=0;}else if(key==='080-court-retaining-wall')shape=gardenStairOpening(geometry);else if(key.startsWith('080-garden-pool')){const water=key===
'080-garden-pool';shape=gardenPool(geometry,water);if(!water)data.set(M.color('#807968'),16);}else if(key==='080-garden-stones-sphereSmooth'){shape=gardenRock();
for(let i=0;i<data.length;i+=28){const a=i/28*2.39996,c=Math.cos(a),s=Math.sin(a),m=data.slice(i,i+12);data.set(M.color(['#908570','#9f937a','#817e73','#a3977f'][
i/28%4]),i+16);const lift=pondLift(Math.floor(i/56))*.55;data[i+5]+=lift;data[i+13]+=lift;for(const k of [0,8]){data[i+k]=m[k]*c+m[k+2]*s;data[i+k+2]=-m[k]*s+m[
k+2]*c;}}}else if(key==='080-garden-stairs-box'){for(let i=0;i<data.length;i+=28){const d=Math.hypot(data[i+8],data[i+10]);data[i+12]-=2.66*data[i+8]/d;data[i+
14]-=2.66*data[i+10]/d;}}else if(key.includes('main-door')){for(let i=0;i<data.length;i+=28){if(data[i+20]===6)data.set(M.color('#854836'),i+16);if(data[i+20]===
5){data.set(M.color('#463b34'),i+16);data[i+19]=5;}}}else {for(let i=0;i<data.length;i+=28){if(Math.abs(Math.hypot(data[i+8],data[i+10])-12.8)>.001)continue;
const bottom=data[i+13]-data[i+5]*.5,cap=bottom>0;const low=cap?.12:bottom,high=cap?.20:.14;data[i+5]=high-low;data[i+13]=(low+high)*.5;}}
return {geometry:shape,data,count:data.length/28,spatial:Y.Visibility.prepare(data,shape)};}
function emitJingyuanMemorialGarden(engine){const monument=Y.CAMPUS.features.find(f=>f.properties.pickId===1117);const road=Y.CAMPUS.features.find(f=>f.properties.pickId===
423);if(!monument||!road)return;const [cx,cz]=monument.properties.centre,random=M.rng(913784),elevation=Y.Landscape42.elevation;const line=road.geometry.coordinates,
bed=new G.Geometry(),joint=new G.Geometry();const stones=Array.from({length:3},()=>new G.Geometry()),foliage=[new G.Geometry(),new G.Geometry()];const roadDistance=
(u,v)=>Math.min(...line.slice(1).map((b,i)=>Y.Footprints.distSegment([cx+u,cz+v],line[i],b)));function offset(u,v){const outside=Math.max(0,Math.abs(u)-4.58,
Math.abs(v)-1.69);const flat=1-M.clamp(outside/.92,0,1),path=1-M.clamp((roadDistance(u,v)-.95)/.70,0,1);const surrounding=.038+.084*path;return surrounding+(
.264-surrounding)*flat;}
function point(u,v,lift=0){return [cx+u,elevation(cx+u,cz+v)+offset(u,v)+lift,cz+v];}
const xs=[-5.50,-4.58,-2.5,0,2.5,4.58,5.50],zs=[-2.61,-1.69,0,1.69,2.61];for(let i=1;i<xs.length;i++)for(let j=1;j<zs.length;j++){const a=xs[i-1],b=xs[i],c=zs[j-
1],d=zs[j];bed.quad(point(a,c),point(a,d),point(b,d),point(b,c));}
engine.add('site-walk-martyrs-bedding',bed,M.identity(),'#857b68',[0,1117,0,0]);const walk=[[-7.40,5.60],[-7.22,4.12],[-7.02,2.22],[-6.38,.90],[-5.06,-.11],[-
3.85,-.24],[-1.40,-.42]];const distance=[0],directions=[];for(let i=1;i<walk.length;i++){const a=walk[i-1],b=walk[i],dx=b[0]-a[0],dz=b[1]-a[1],n=Math.hypot(dx,
dz);distance.push(distance[i-1]+n);directions.push([dx/n,dz/n]);}
const normals=walk.map((p,i)=>{const a=directions[Math.max(0,i-1)],b=directions[Math.min(i,directions.length-1)],n=Math.hypot(a[0]+b[0],a[1]+b[1]);return [-(a[1]+
b[1])/n,(a[0]+b[0])/n];});const length=distance.at(-1);function ribbon(s,t){const i=Math.min(walk.length-2,Math.max(0,distance.findIndex(d=>d>=s)-1)),k=(s-
distance[i])/(distance[i+1]-distance[i]);return [0,1].map(j=>walk[i][j]*(1-k)+walk[i+1][j]*k+t*(normals[i][j]*(1-k)+normals[i+1][j]*k));}
const stations=[0,...distance.slice(1,-1),length];for(let i=1;i<stations.length;i++){const n=Math.ceil((stations[i]-stations[i-1])/.28);for(let j=0;j<n;j++){
const a=stations[i-1]+(stations[i]-stations[i-1])*j/n,b=stations[i-1]+(stations[i]-stations[i-1])*(j+1)/n;joint.quad(point(...ribbon(a,-.75),.009),point(...
ribbon(a,.75),.009),point(...ribbon(b,.75),.009),point(...ribbon(b,-.75),.009));}}
engine.add('site-walk-martyrs-pebble-bed',joint,M.identity(),'#827d72',[22,1117,0,0]);for(let row=0,s=.12;s<length-.13;row++,s+=.185)for(let i=0;i<7;i++){const at=
s+(i%2?.070:0)+(random()-.5)*.047,t=(i-3)*.203+(random()-.5)*.046;const [u,v]=ribbon(at,t),a=random()*Math.PI,dx=Math.cos(a),dz=Math.sin(a);const rx=.089+.052*
random(),rz=.062+.036*random(),height=.012+.013*random();const rim=[],crown=[],rock=stones[(row+i)%3],n=8;for(let j=0;j<n;j++){const angle=j*Math.PI*2/n,r=.91+
.15*random(),x=Math.cos(angle)*rx*r,z=Math.sin(angle)*rz*r;rim.push(point(u+x*dx-z*dz,v+x*dz+z*dx,.010));crown.push(point(u+.63*(x*dx-z*dz),v+.63*(x*dz+z*dx),
height+.01));}
const top=point(u,v,height+.014);for(let j=0;j<n;j++){const k=(j+1)%n;rock.quad(rim[k],rim[j],crown[j],crown[k]);rock.tri(top,crown[k],crown[j]);}}
for(const [i,g]of stones.entries())engine.add('site-verge-martyrs-riverstone-'+i,g,M.identity(),['#9f9789','#938e85','#a8a295'][i],[22,1117,0,0]);for(const g of foliage)g.plantSeasons=
15;function spray(g,p,angle,reach,rise,width){const x=Math.cos(angle),z=Math.sin(angle),at=(t,l,h)=>[p[0]+x*t*reach-z*l,p[1]+rise*t+h,p[2]+z*t*reach+x*l];const fold=
at(.43,0,.035),tip=at(1,0,0),left=at(.43,width,0),right=at(.43,-width,.012);g.tri(p,left,fold);g.tri(fold,left,tip);g.tri(p,fold,right);g.tri(fold,tip,right);}
for(let i=0;i<13;i++){const a=i*2.39996+.32*random(),reach=.23+.46*random(),h=.27+.28*random(),dx=Math.cos(a),dz=Math.sin(a);for(let j=0;j<7;j++){const t=(j+.25)/
7,p=[dx*reach*t,h*(.22+t*.78),dz*reach*t],fan=j%2?.62:-.62;const n=.18+.11*random(),high=.16+.19*random(),g=foliage[(i+j)%4===0?1:0];spray(g,p,a+fan,n,high,.052);
for(const side of [-1,1])spray(g,[p[0]+n*.25*dx,p[1]+high*.19,p[2]+n*.25*dz],a+fan+side*.55,n*.82,high*.83,.038);}}
let group=0;function shrub(u,v,wide,high){const yaw=random()*Math.PI*2,m=M.transform(point(u,v,-.045),[wide,high,wide],yaw);engine.add(
'site-martyrs-evergreen-sprays',foliage[0],m,group%3?'#486653':'#516e59',[46,0,0,0],[0,-2,1,1]);engine.add('site-martyrs-evergreen-tips',foliage[1],m,group%3?
'#607b69':'#698573',[46,0,0,0],[0,-2,1,1]);group++;}
for(let j=0;j<2;j++)for(let u=-5.66+j*.21;u<6.5;u+=.68+.11*random()){const v=1.12+j*.60+.16*Math.sin(.51*u)+.14*random();if(roadDistance(u,v)<2.03)continue;
const taper=.82+.18*Math.min(1,(6.6-u)/1.1);shrub(u,v,(.91+.19*random())*taper,.86+.22*random());}
for(const [u,v]of [[-5.46,.82],[-5.35,1.03],[-4.63,1.10],[5.66,.76],[5.79,.21],[5.40,-.31]])shrub(u,v,.83+.1*random(),.83+.13*random());}
function understoryGeometry(random){const herbs=new G.Geometry(),twigs=new G.Geometry(),leaves=new G.Geometry();const bankLeaves=Y.KangqiaoBankPlants&&new G.Geometry(
);if(bankLeaves)bankLeaves.plantSeasons=7;herbs.plantSeasons=leaves.plantSeasons=7;twigs.plantSeasons=15;function leaf(g,p,a,length,width,rise){if(g===leaves&&
bankLeaves)Y.KangqiaoBankPlants.shrubLeaf(bankLeaves,p,a,length,width,rise);const dx=Math.cos(a),dz=Math.sin(a);const at=(t,w,h)=>[p[0]+dx*length*t-dz*w,p[1]+
rise*t+h,p[2]+dz*length*t+dx*w];const left=at(.44,width,.037),right=at(.44,-width,.020),fold=at(.44,0,.052),tip=at(1,0,0);g.tri(p,left,fold);g.tri(p,fold,right);
g.tri(fold,left,tip);g.tri(fold,tip,right);}
function stem(p,q,r,s){const axis=M.norm(M.sub(q,p)),u=M.norm(M.cross(axis,[0,0,1])),v=M.cross(axis,u);const ring=[u,v,M.mul(u,-1),M.mul(v,-1)];for(let j=0;j<4;
j++){const a=ring[j],b=ring[(j+1)%4];twigs.quad(M.add(p,M.mul(a,r)),M.add(p,M.mul(b,r)),M.add(q,M.mul(b,s)),M.add(q,M.mul(a,s)));}}
for(let i=0;i<6;i++){const angle=i*2.40,radius=.18*Math.sqrt(random()),p=[Math.cos(angle)*radius,.005,Math.sin(angle)*radius];for(let j=0;j<7;j++)leaf(herbs,p,
angle+j*2.40+random()*.33,.14+.17*random(),.028+.036*random(),.05+.17*random());}
for(let i=0;i<6;i++){const angle=i*2.40+.4*random(),dx=Math.cos(angle),dz=Math.sin(angle),height=.72+.49*random();const root=[dx*.045,-.018,dz*.045],bend=[dx*
.21,height*.46,dz*.21],tip=[dx*.34,height,dz*.34];stem(root,bend,.024,.014);stem(bend,tip,.014,.004);for(let j=0;j<6;j++){const p=M.lerp(bend,tip,.13+j*.155),a=
angle+(j%2?.92:-.92),reach=.15+.12*random();const q=[p[0]+Math.cos(a)*reach,p[1]+.052+.12*random(),p[2]+Math.sin(a)*reach];stem(p,q,.006,.002);for(let k=0;k<5;k++)leaf(
leaves,M.lerp(p,q,.22+.18*k),a+(k%2?.87:-.87),.115+.073*random(),.025+.022*random(),.065-.14*random());}}
return {herbs,twigs,leaves,bankLeaves};}
function emitSnowUnderstory(engine,trees,{herbs,twigs,leaves},random){const tomb=Y.CAMPUS.features.find(f=>f.properties.pickId===1105);const approaches=Y.CAMPUS.features.filter(
f=>f.properties.pickId===438||f.properties.pickId===439);if(!tomb||approaches.length!==2)return;const [cx,cz]=tomb.properties.centre,ground=Y.Landscape42.elevation;
const rearTree=trees.find(t=>t.id===800412);const soil=new G.Geometry();function clear(dx,dz,r){if(Math.abs(dx)<1.40+r&&dz>-1.62-r&&dz<1.22+r)return false;const point=
[cx+dx,cz+dz];return approaches.every(f=>f.geometry.coordinates.slice(1).every((q,i)=>Y.Footprints.distSegment(point,f.geometry.coordinates[i],q)>f.properties.width*
.5+r+.09));}
function plant(key,geometry,dx,dz,wide,high,yaw,color,material){const x=cx+dx,z=cz+dz;engine.add('site-snow-'+key,geometry,M.transform([x,ground(x,z)+.031,z],[
wide,high,wide],yaw),color,[material,0,0,0],[0,-2,1,1]);}
const beds=[[-1.95,.30,.55,1.0,12],[2.03,.18,.66,.94,14],[-1.93,2.64,1.46,1.12,30],[.48,2.93,1.64,1.20,35],[2.98,2.79,1.14,1.35,22],[-2.27,4.98,1.55,1.18,26],[
1.24,5.27,2.12,1.15,32]];for(const [bx,bz,rx,rz,count]of beds){const phase=random()*6.28;for(let i=0;i<count;i++){const a=i*2.40+phase+.29*random(),r=Math.sqrt(
(i+.35)/count),dx=bx+Math.cos(a)*r*rx,dz=bz+Math.sin(a)*r*rz;const wide=.75+.49*random(),high=.76+.64*random();if(!clear(dx,dz,.50*wide))continue;plant(
'groundcover',herbs,dx,dz,wide,high,random()*6.28,['#486347','#657c43','#536e40','#6c7946'][i%4],45);}
const p=[cx+bx,ground(cx+bx,cz+bz)+.049,cz+bz],ring=[];for(let j=0;j<21;j++){const a=j*Math.PI*2/21+phase,r=.72+.25*random(),x=p[0]+Math.cos(a)*rx*r,z=p[2]+Math.sin(
a)*rz*r;ring.push([x,ground(x,z)+.049,z]);}
if(clear(bx,bz,Math.max(rx,rz)))for(let j=0;j<ring.length;j++)soil.tri(p,ring[(j+1)%ring.length],ring[j]);}
const shrubs=[[-2.85,2.82,.81,1.07],[-1.38,3.38,1.00,1.20],[.17,3.53,.93,1.10],[2.13,2.80,.83,.94],[3.22,3.53,.94,1.26],[-3.52,5.39,1.08,1.72],[-2.05,5.03,1.19,
1.62],[-.73,5.61,1.11,1.53],[.78,4.91,1.12,1.53],[2.12,5.48,1.22,1.64],[3.49,5.11,1.04,1.40]];for(const [i,[dx,dz,wide,high]]of shrubs.entries()){if(!clear(dx,
dz,.83*wide))continue;const yaw=random()*6.28;plant('underwood',twigs,dx,dz,wide,high,yaw,'#605544',6);plant('shrub-leaves',leaves,dx,dz,wide,high,yaw,[
'#3d5738','#496444','#526a3d'][i%3],45);}
if(rearTree){for(let i=0;i<13;i++){const a=-Math.PI*.5+(i-6)*.107,d=rearTree.crownRadius*(.59+.33*random());const dx=rearTree.point[0]-cx+d*Math.cos(a),dz=
rearTree.point[1]-cz+d*Math.sin(a);if(dz<3||dz>7.7||!clear(dx,dz,.62))continue;plant('groundcover',herbs,dx,dz,1.1,1.27,random()*6.28,'#536743',45);}}
if(soil.v.length)engine.add('site-verge-snow-soil',soil,M.identity(),'#81735c',[0,0,0,0]);}
const libraryCanopyKey='v30-clipped-1-library-east-#484338|9|0';function emitLibraryCanopy(engine,vertices){if(!vertices)return;let west=Infinity,east=-Infinity;
for(let i=0;i<vertices.length;i+=8){west=Math.min(west,vertices[i]);east=Math.max(east,vertices[i]);}
const rims=[[[],[]],[[],[]]];for(let i=0;i<vertices.length;i+=8){if(Math.abs(vertices[i+4])<.6)continue;const end=vertices[i]>(west+east)/2?1:0,upper=vertices[i+
4]<0?1:0;rims[end][upper].push([vertices[i],vertices[i+1],vertices[i+2]]);}
for(const pair of rims)for(let i=0;i<2;i++){const points=pair[i].sort((a,b)=>a[2]-b[2]);pair[i]=points.filter((p,j)=>!j||p[2]-points[j-1][2]>.0001);}
if(rims.some(pair=>pair.some(line=>line.length<20)))throw Error('Library east canopy rim registration changed');function edge(line,u){const first=line[0],last=
line[line.length-1],z=first[2]+u*(last[2]-first[2]);const j=line.findIndex(p=>p[2]>=z);if(j<1)return j===0?first:last;return M.lerp(line[j-1],line[j],(z-line[j-
1][2])/(line[j][2]-line[j-1][2]));}
const at=(depth,u,upper)=>M.lerp(edge(rims[0][upper],u),edge(rims[1][upper],u),depth);const bronze=new G.Geometry(),panes=new G.Geometry(),iron=new G.Geometry();
const front=rims[1],lo=front[0][0][2],span=front[0][front[0].length-1][2]-lo;const stations=[...new Set(front.flat().map(p=>Math.max(0,Math.min(1,(p[2]-lo)/span))))].sort(
(a,b)=>a-b);for(let i=1;i<stations.length;i++){const a=stations[i-1],b=stations[i];if(b-a>.000001)bronze.quad(at(1,a,0),at(1,a,1),at(1,b,1),at(1,b,0));}
const shifted=(p,x,y,z)=>[p[0]+x,p[1]+y,p[2]+z];const width=span*.32;function wing(depth,side,t){const p=M.lerp(at(depth,side,0),at(depth,side,1),.63);return shifted(
p,0,-.06*t,(side?1:-1)*width*t);}
for(const side of [0,1]){const a=wing(0,side,0),b=wing(1,side,0),c=wing(1,side,1),d=wing(0,side,1);const bottom=[a,b,c,d].map(p=>shifted(p,0,-.30,0));bronze.quad(
a,b,c,d);bronze.quad(...bottom.slice().reverse());for(const i of [1,2,3]){const j=(i+1)%4;bronze.quad([a,b,c,d][i],[a,b,c,d][j],bottom[j],bottom[i]);}
for(let j=0;j<7;j++){const depth=.07+j*.14,p=wing(depth,side,.025),q=wing(depth,side,.985);iron.quad(shifted(p,-.035,-.31,0),shifted(q,-.035,-.31,0),shifted(q,
.035,-.31,0),shifted(p,.035,-.31,0));}}
for(let u=0;u<10;u++)for(let j=0;j<6;j++){const a=(u+.042)/10,b=(u+.958)/10,d=(j+.038)/6,e=(j+.962)/6;const underside=(s,t)=>shifted(at(s,t,0),0,-.032,0);panes.quad(
underside(d,a),underside(d,b),underside(e,b),underside(e,a));}
function girder(a,b,deep,high){const top=[a,b].map(p=>shifted(p,0,high/2,0)),base=[a,b].map(p=>shifted(p,0,-high/2,0));const face=[top[0],top[1],base[1],base[0]],
back=face.map(p=>shifted(p,-deep,0,0));iron.quad(...face);iron.quad(...back.slice().reverse());for(let i=0;i<4;i++){const j=(i+1)%4;iron.quad(face[i],back[i],
back[j],face[j]);}}
for(const depth of [.24,.75]){const left=shifted(at(depth,.025,0),0,-.045,0),right=shifted(at(depth,.975,0),0,-.045,0);const middle=shifted(at(depth,.50,0),0,-
.30,0);girder(left,right,.34,.32);girder(left,middle,.26,.23);girder(middle,right,.26,.23);}
for(const [key,g,colour,mat]of [['rim',bronze,'#765e52',9],['glazing',panes,'#768080',28],['frames',iron,'#49464a',9]])
engine.add('site-library-east-canopy-'+key,g,M.identity(),colour,[mat,1,0,1.8]);}
function emitCourtPlanting(engine){if(!Y.Building008||!Y.Building080)return;const g=new G.Geometry(),R=M.rng(418195);for(let j=0;j<24;j++){const a=j*2.39996+R()*
.24,reach=.17+R()*.24,h=.20+R()*.38,w=.018+R()*.032;const dx=Math.cos(a),dz=Math.sin(a),base=[dx*R()*.08,0,dz*R()*.08];const point=(t,side)=>[base[0]+dx*reach*t*
t-dz*w*side,h*(1.36*t-.55*t*t)-Math.abs(side)*.018,base[2]+dz*reach*t*t+dx*w*side];for(const [lo,hi,low,high]of [[0,.43,.27,1],[.43,.73,1,.68],[.73,1,.68,0]]){
const mid=point(lo,0),tip=point(hi,0);if(high){g.quad(point(lo,-low),point(hi,-high),tip,mid);g.quad(mid,tip,point(hi,high),point(lo,low));}else {g.tri(point(lo,
-low),tip,mid);g.tri(mid,tip,point(lo,low));}}}
const sites=[[286,p=>Y.Building080.world(p),-3.3,[[51.8,72,3.0,.85],[52.7,65,1.6,.85],[51.5,55,2.1,.72],[47.9,44.0,1.8,.83],[57.0,39,2.2,.82],[59,81,2.5,.82]]],
[19,p=>Y.Building008.world(...p),-3.8,[[24.7,30.8,2.0,.62],[27.6,39.6,1.7,.57],[34,31.1,2.1,.64],[39.1,39.6,1.6,.67]]]];for(const [id,world,y,beds]of sites)for(
const [u,v,w,scale]of beds){for(let i=0;i<10;i++){const t=(i+.35)/10,a=i*2.39996,rad=Math.sqrt(t),x=u+w*rad*Math.cos(a),z=v+.73*rad*Math.sin(a),q=world([x,z]);
const size=scale*(.78+.43*R()),rotation=R()*6.28,color=['#687b49','#788759','#82905c'][i%3];engine.add('site-courtyard-underplanting',g,M.transform([q[0],y+.016,
q[1]],[size,size,size],rotation),color,[16,id,0,0]);}}}
function emitShaoyuanApron(engine){if(Y.ShaoyuanEastPortico)return Y.ShaoyuanEastPortico.emitCourt(engine);const portico=Y.ShaoyuanPortico,road=Y.CAMPUS?.features.find(
f=>f.properties.id==='way/240825492');if(!portico||!road)return;const line=road.geometry.coordinates,paving=new G.Geometry(),stone=new G.Geometry(),lawn=new G.Geometry(
);function kerb(u){const z=portico.world([u,0])[1];const j=line.findIndex((a,i)=>i+1<line.length&&(z-a[1])*(z-line[i+1][1])<=0&&a[1]!==line[i+1][1]);if(j<0)throw Error(
'Shaoyuan Road no longer spans the east entrance');const a=line[j],b=line[j+1],slope=(b[0]-a[0])/(b[1]-a[1]);return a[0]+(z-a[1])*slope-road.properties.width*.5*
Math.hypot(1,slope)-portico.world([u,0])[0];}
function vertex(u,v,lift=0){const [x,z]=portico.world([u,v]),t=Math.max(0,Math.min(1,(v-7)/(kerb(u)-7)));return [x,portico.paving+(.12-portico.paving)*t+lift,z];
}
function strip(mesh,lo,hi,near,far,lift=0){mesh.quad(vertex(lo,near,lift),vertex(lo,far??kerb(lo),lift),vertex(hi,far??kerb(hi),lift),vertex(hi,near,lift));}
for(const [lo,hi]of [[-11,-7.4],[-7.4,7.4],[7.4,11]]){strip(paving,lo,hi,3.35,7);if(lo===-7.4){strip(paving,lo,hi,7,7.9);strip(paving,lo,hi,10.8,null);}else strip(
paving,lo,hi,7,null);}
const rim=.16,top=.27,ring=[[-7.4,7.9],[7.4,7.9],[7.4,10.8],[-7.4,10.8]];for(let i=0;i<4;i++){const a=ring[i],b=ring[(i+1)%4];stone.quad(vertex(...a),vertex(...
a,top),vertex(...b,top),vertex(...b));}
strip(stone,-7.4,7.4,7.9,7.9+rim,top);strip(stone,-7.4,7.4,10.8-rim,10.8,top);strip(stone,-7.4,-7.4+rim,7.9+rim,10.8-rim,top);strip(stone,7.4-rim,7.4,7.9+rim,
10.8-rim,top);strip(lawn,-7.4+rim,7.4-rim,7.9+rim,10.8-rim,top-.025);engine.add('site-walk-shaoyuan-paving',paving,M.identity(),'#c1bfb6',[55,125,0,0]);engine.add(
'site-walk-shaoyuan-bed-stone',stone,M.identity(),'#494947',[24,125,0,0]);engine.add('site-walk-shaoyuan-bed-lawn',lawn,M.identity(),'#77845d',[0,125,0,0]);}
function emitStudentApron(engine,trees){const model=Y.StudentCenterSouth46,road=Y.CAMPUS?.features?.find(f=>f.properties.id==='way/33455720');if(!model||!road)return;
const points=road.geometry.coordinates.map(model.local);const street=v=>{const i=points.findIndex((a,j)=>j+1<points.length&&(v-a[1])*(v-points[j+1][1])<=0&&Math.abs(
a[1]-points[j+1][1])>.01);if(i<0)throw Error('Review the Wusi Road approach');const a=points[i],b=points[i+1],slope=(b[0]-a[0])/(b[1]-a[1]);return a[0]+(v-a[1])*
slope-road.properties.width*.5*Math.hypot(1,slope);};const stone=new G.Geometry(),roadbed=new G.Geometry(),iron=new G.Geometry();const outer=v=>street(v)+.015,
inner=61.19,seam=62.82;const grade=(u,v)=>.157-.030*(u-inner)/(outer(v)-inner);const world=([u,v],lift=0)=>{const q=model.world([u,v]);return [q[0],grade(u,v)+
lift,q[1]];};const close=ring=>[...ring,ring[0]];const rectangle=(l,r,n,s)=>close([[l,n],[r,n],[r,s],[l,s]]);const circle=(u,v,r)=>close(Array.from({length:48},
(_,i)=>[u+r*Math.cos(i*Math.PI/24),v+r*Math.sin(i*Math.PI/24)]));function fill(mesh,rings,lift=0){for(const tri of Y.Footprints.capTriangles(rings))mesh.tri(...
tri.map(q=>world(q,lift)),tri);}
function lip(mesh,outer,inner,upper,lower){for(let i=1;i<outer.length;i++)
mesh.quad(world(outer[i-1],upper),world(inner[i-1],lower),world(inner[i],lower),world(outer[i],upper));}
const covers=[[64.71,33.39,.65],[64.63,24.01,.68]];const grates=[[20.56,22.84],[34.60,36.86]].map(([n,s])=>rectangle(seam,63.54,n,s));fill(stone,[close([[61.98,
20.5],[seam,20.5],[seam,36.92],[61.98,36.92],[61.98,35.156],[inner,35.156],[inner,22.27],[61.98,22.27]])]);const edge=close([[seam,20.5],[outer(20.5),20.5],[
outer(26.83557),26.83557],[outer(36.92),36.92],[seam,36.92]]);fill(roadbed,[edge,...covers.map(([u,v,r])=>circle(u,v,r)),...grates]);function pavedBand(north,
south,pit){const {u,v,halfU,halfV,rim}=pit;const mouth=rectangle(u-halfU,u+halfU,v-halfV,v+halfV);const kerb=rectangle(u-halfU-rim,u+halfU+rim,v-halfV-rim,v+
halfV+rim);const band=close([[64.40,north],[outer(north),north],[outer(south),south],[64.40,south]]);fill(roadbed,[band,kerb]);fill(stone,[kerb,mouth]);}
const pit=Y.WusiCrowns?.entrancePit;if(pit){pavedBand(7.90,20.50,pit);const southTree=trees.find(t=>t.id===850522);if(southTree){const [u,v]=model.local(
southTree.point);pavedBand(36.92,49.54,{...pit,u,v});}}
for(const [u,v,r]of covers){const rings=[[r,0],[r-.017,.003],[r-.053,.003],[r-.060,-.005],[r-.070,-.005],[r-.077,.001],[r*.69,.001],[r*.68,.006],[r*.66,.001],[r*
.41,.001],[r*.40,.005],[r*.38,.001]];for(let i=1;i<rings.length;i++)lip(iron,circle(u,v,rings[i-1][0]),circle(u,v,rings[i][0]),rings[i-1][1],rings[i][1]);const slots=
[-.19,.19].map(d=>rectangle(u-.021,u+.021,v+d-.046,v+d+.046));fill(iron,[circle(u,v,rings.at(-1)[0]),...slots],.001);for(const hole of slots){lip(iron,hole,hole,
.001,-.015);fill(roadbed,[hole],-.015);}}
for(const grate of grates){const n=grate[0][1],s=grate[2][1],slots=[];for(let j=0;j<5;j++)for(let k=0;k<3;k++){const u=seam+.046+j*.132,v=n+.048+k*(s-n-.048)/3;
slots.push(rectangle(u,u+.082,v,v+(s-n-.048)/3-.048));}
fill(iron,[grate,...slots]);for(const hole of slots){lip(iron,hole,hole,0,-.024);fill(roadbed,[hole],-.024);}}
const curbs=new G.Geometry(),hedges=new G.Geometry();const uvBox=(mesh,u0Fn,u1Fn,v0,v1,yLo,yHi,step=2.2)=>{const nv=Math.max(1,Math.ceil(Math.abs(v1-v0)/step));
const pt=(u,v,y)=>{const q=model.world([u,v]);return [q[0],y,q[1]];};for(let j=0;j<nv;j++){const va=v0+(v1-v0)*j/nv,vb=v0+(v1-v0)*(j+1)/nv;const u0a=u0Fn(va),
u1a=u1Fn(va),u0b=u0Fn(vb),u1b=u1Fn(vb);const nu=Math.max(1,Math.ceil(Math.max(u1a-u0a,u1b-u0b)/step));for(let i=0;i<nu;i++){const f0=i/nu,f1=(i+1)/nu;const xaa=
u0a+(u1a-u0a)*f0,xba=u0a+(u1a-u0a)*f1;const xab=u0b+(u1b-u0b)*f0,xbb=u0b+(u1b-u0b)*f1;mesh.quad(pt(xaa,va,yHi),pt(xab,vb,yHi),pt(xbb,vb,yHi),pt(xba,va,yHi));
mesh.quad(pt(xaa,va,yLo),pt(xba,va,yLo),pt(xbb,vb,yLo),pt(xab,vb,yLo));if(j===0)mesh.quad(pt(xaa,va,yLo),pt(xaa,va,yHi),pt(xba,va,yHi),pt(xba,va,yLo));if(j===nv-
1)mesh.quad(pt(xbb,vb,yLo),pt(xbb,vb,yHi),pt(xab,vb,yHi),pt(xab,vb,yLo));if(i===0)mesh.quad(pt(xab,vb,yLo),pt(xab,vb,yHi),pt(xaa,va,yHi),pt(xaa,va,yLo));if(i===
nu-1)mesh.quad(pt(xba,va,yLo),pt(xba,va,yHi),pt(xbb,vb,yHi),pt(xbb,vb,yLo));}}};const cw=.16,uW=64.40,uE=v=>outer(v)-.18;for(const [vA,vB,hv0,hv1]of [[-6.75,
7.90,7.25,7.72],[49.54,63.60,49.72,50.19]]){uvBox(curbs,()=>uW,()=>uW+cw,vA,vB,-.04,.24);uvBox(curbs,v=>uE(v)-cw,uE,vA,vB,-.04,.24);uvBox(curbs,()=>uW+cw,v=>uE(
v)-cw,vA,vA+cw,-.04,.24);uvBox(curbs,()=>uW+cw,v=>uE(v)-cw,vB-cw,vB,-.04,.24);uvBox(hedges,()=>uW+.32,v=>outer(v)-.48,hv0,hv1,-.02,.34);uvBox(hedges,()=>uW+.38,
v=>outer(v)-.54,hv0+.06,hv1-.06,.34,.48);}
const add=(key,g,color,mat)=>engine.add(key,g,M.identity(),color,[mat,195,0,0]);add('site-walk-student-east-apron',stone,'#b4b1a9',55);add(
'site-walk-student-east-asphalt',roadbed,'#85807d',15);add('site-walk-student-east-iron',iron,'#5d5c56',29);add('site-verge-student-outer-curbs',curbs,'#b5b2a8',
21);add('site-verge-student-outer-hedges',hedges,'#4d6940',38);}
function emitMuseumGarden(engine){const f=Y.CAMPUS?.features?.find(f=>f.properties.pickId===57);if(!f||!Y.ArchitectureAdapter)return;const fr=Y.ArchitectureAdapter.frame(
f.geometry,0),c=Math.cos(fr.r),s=Math.sin(fr.r);const matrix=(u,y,v,size,yaw=0)=>{const x=-fr.w/2+.35-v,z=-13.2+u;return M.transform([fr.centre[0]+x*c+z*s,y,fr.centre[
1]-x*s+z*c],size,fr.r-Math.PI/2+yaw);};const plaza=[[-10.2,8.15],[4.1,8.15],[7.5,9.7],[9.4,8.9],[12.0,10.5],[14.2,12.4],[15.4,16.7],[14.4,21.0],[10.0,25.0],[4.0,
29.5],[-.6,33],[-5.5,33],[-8.2,30.4],[-7.8,21.2],[-8.7,16.6],[-8.2,13.1],[-9.4,11.2]];const paving=new G.Geometry();const clip=(poly,v,above)=>{const out=[];for(
let j=0;j<poly.length;j++){const a=poly[j],b=poly[(j+1)%poly.length],inside=above?a[1]>=v:a[1]<=v;if(inside)out.push(a);if(inside!==(above?b[1]>=v:b[1]<=v))out.push(
[a[0]+(v-a[1])/(b[1]-a[1])*(b[0]-a[0]),v]);}return out;};for(const tri of Y.Footprints.capTriangles([[...plaza,plaza[0]]]))for(const [lo,hi]of [[8.14,9],[9,12],
[12,15],[15,34]]){const part=clip(clip(tri,lo,true),hi,false);for(let j=1;j+1<part.length;j++){const uv=[part[0],part[j],part[j+1]],pts=uv.map(([u,v])=>{const m=
matrix(u,0,v,[1,1,1]);return [m[12],.12,m[14]];});if(M.cross(M.sub(pts[1],pts[0]),M.sub(pts[2],pts[0]))[1]<0){pts.reverse();uv.reverse();}
paving.tri(...pts,uv);}}
engine.add('site-walk-museum-plaza',paving,M.identity(),'#bfb9a8',[55,57,0,0]);const bedding=new G.Geometry();for(let i=1;i<plaza.length;i++){const a=plaza[i],b=
plaza[(i+1)%plaza.length],dx=b[0]-a[0],dz=b[1]-a[1],length=Math.hypot(dx,dz);const along=(u,v)=>((u-a[0])*dx+(v-a[1])*dz)/length;const onEdge=(u,v)=>Math.abs((u-
a[0])*dz-(v-a[1])*dx)<1e-7*length&&along(u,v)>=-1e-7&&along(u,v)<=length+1e-7;for(let j=0;j<paving.v.length;j+=24)for(let k=0;k<3;k++){const from=j+8*k,to=j+8*(
(k+1)%3),v=paving.v;if(!onEdge(v[from+6],v[from+7])||!onEdge(v[to+6],v[to+7]))continue;const a=[v[to],v[to+1],v[to+2]],b=[v[from],v[from+1],v[from+2]];if(Math.hypot(
a[0]-b[0],a[2]-b[2])<.00001)continue;const lowA=[a[0],0,a[2]],lowB=[b[0],0,b[2]],ua=[v[to+6],v[to+7]],ub=[v[from+6],v[from+7]];bedding.tri(a,b,lowB,[ua,ub,ub]);
bedding.tri(a,lowB,lowA,[ua,ub,ua]);}}
engine.add('museum-plaza-bedding',bedding,M.identity(),'#bfb9a8',[10,57,0,0]);const core=new G.Geometry(),tips=new G.Geometry(),r=M.rng(571126);const rings=7,
sides=20,point=(i,j)=>{const a=j/sides*Math.PI*2,t=i/rings*Math.PI*.56,noise=.035*Math.cos(7*a+t*5)+.035*Math.sin(5*a-t*7);return [(1+noise)*Math.sin(t)*Math.cos(
a),.23+.82*Math.cos(t),(1+noise)*Math.sin(t)*Math.sin(a)];};for(let i=1;i<=rings;i++)for(let j=0;j<sides;j++){const a=point(i-1,j),b=point(i-1,j+1),d=point(i,j),
k=point(i,j+1);if(i===1)core.tri(a,k,d);else core.quad(a,b,k,d);}
for(let i=0;i<194;i++){const t=Math.acos(1-r()*1.14),a=2.399963*i,rad=[Math.sin(t)*Math.cos(a),Math.cos(t),Math.sin(t)*Math.sin(a)];const p=[rad[0]*.98,.23+rad[
1]*.82,rad[2]*.98],across=[-Math.sin(a),0,Math.cos(a)],tip=M.add(p,M.mul(rad,.09+r()*.08));for(const k of [-1,0,1]){const end=M.add(tip,M.mul(across,k*(.06+r()*
.04))),mid=M.add(M.mul(M.add(p,end),.5),[0,.023,0]),width=M.mul(across,.025+r()*.015);tips.tri(p,M.add(mid,width),end);tips.tri(p,end,M.sub(mid,width));}}
const beds=[[19.0,2.24,.79,1.02],[21.6,2.30,1.02,1.23],[24.55,2.33,1.18,1.35],[27.7,2.28,1.13,1.22],[30.4,2.22,1.02,1.15],[20.4,.81,.80,1.51],[23.0,.84,.96,1.68],
[25.35,.84,.91,1.53],[29.1,.76,1.0,1.46]];for(const [u,v,radius,h]of beds){const blend=Math.min(1,Math.max(0,(u-17.7)/1.5)),y=.12+(2.15-.5*(v-.043)/3.21-.12)*
blend;const m=matrix(u,y-.09,v,[radius,h,radius*(.80+.16*r())],r()*Math.PI);engine.add('site-museum-evergreen-core',core,m,'#465a35',[38,57,0,0]);engine.add(
'site-museum-evergreen-sprays',tips,m,'#5c7144',[38,57,0,0]);}}
function emitWeixiuParking(engine){const building=Y.CAMPUS.features.find(f=>f.properties.id==='way/876533983');if(!building)return;const outline=[[-537.6,-334.0],
[-531.1,-335.0],[-526.7,-332.3],[-525.8,-327.1],[-526.0,-321.1],[-530.4,-314.0],[-533.1,-312.1],[-536.9,-311.8],[-538.1,-315.0]];const mesh=G.polygon(outline,
.092);for(let i=0;i<mesh.v.length;i+=8){mesh.v[i+6]=(mesh.v[i]+538)*3;mesh.v[i+7]=(mesh.v[i+2]+335)*3;}
engine.add('site-walk-weixiu29-parking',mesh,M.identity(),'#b9b3a7',[55,0,0,0]);}
function emitWusiFrontage(engine,trees){const road=Y.CAMPUS.features.find(f=>f.properties.pickId===31);if(!road)return;const points=road.geometry.coordinates,
north=points.find(p=>p[1]>432&&p[1]<435),south=points.find(p=>p[1]>538&&p[1]<541);if(!north||!south)return;const len=Math.hypot(south[0]-north[0],south[1]-north[
1]),dx=(south[0]-north[0])/len,dz=(south[1]-north[1])/len;const rectangle=(x,z,X,Z)=>[[x,z],[x,Z],[X,Z],[X,z],[x,z]];const pavement=new G.Geometry(),edge=new G.Geometry(
),near=road.properties.width/2;function world(u,v,y){const x=north[0]+u*dz+v*dx,z=north[1]-u*dx+v*dz;return [x,Y.Landscape42.elevation(x,z)+y,z];}
function pave(g,rings,y){for(const tri of Y.Footprints.capTriangles(rings))g.tri(...tri.map(([u,v])=>world(u,v,y)),tri);}
const holes=[];for(const t of trees){if(!frontageTrees.has(t.id))continue;const x=t.point[0]-north[0],z=t.point[1]-north[1],u=x*dz-z*dx,v=x*dx+z*dz;const well=
rectangle(u-.88,v-1.04,u+.88,v+1.04),border=rectangle(u-.99,v-1.15,u+.99,v+1.15);holes.push(border);pave(edge,[border,well],.245);}
pave(pavement,[rectangle(near+.12,6.5,10.2,96.3),...holes],.245);pave(edge,[rectangle(near,6.5,near+.12,96.3)],.245);edge.quad(world(near,96.3,.13),world(near,
96.3,.245),world(near,6.5,.245),world(near,6.5,.13));engine.add('site-walk-wusi-frontage',pavement,M.identity(),'#b5aea0',[55,31,0,0]);engine.add(
'site-walk-wusi-edging',edge,M.identity(),'#a6a095',[24,31,0,0]);}
function emitWusiFlagPlatform(engine){if(!Y.CAMPUS.features.some(f=>f.properties.pickId===248&&f.properties.id==='way/783033430'))return;const pose=M.transform(
[320.8,0,628.6],[1,1,1],Math.atan2(.05,.99875));const cap=new G.Geometry(),sides=new G.Geometry(),metal=new G.Geometry();const top=.40,outline=[[-1.2,-5.7],[-
1.2,5.7],[1.2,5.7],[1.2,-5.7]];const corners=h=>outline.map(([x,z])=>[x,h,z]);const upper=corners(top),bottom=corners(-.12);cap.quad(...upper);for(let i=0;i<4;i++){
const j=(i+1)%4;sides.quad(bottom[i],bottom[j],upper[j],upper[i]);}
const count=20;const round=Array.from({length:count},(_,i)=>[Math.cos(2*Math.PI*i/count),Math.sin(2*Math.PI*i/count)]);for(const z of [-4.07,0,4.07]){const rise=
z===0?12.2:11.3;const profile=[[.315,0],[.315,.084],[.165,.084],[.165,.192],[.082,.192],[.034,rise]];const vertex=([r,h],[cx,cz])=>[r*cx,top+h,z+r*cz];for(let k=
1;k<profile.length;k++){const lo=profile[k-1],hi=profile[k],dr=hi[0]-lo[0],dy=hi[1]-lo[1];const normal=([cx,cz])=>M.norm([dy*cx,-dr,dy*cz]);for(let i=0;i<count;
i++){const a=round[i],b=round[(i+1)%count],na=normal(a),nb=normal(b);const p=vertex(lo,a),q=vertex(lo,b),s=vertex(hi,a),t=vertex(hi,b);metal.tri(q,p,s,undefined,
[nb,na,na]);metal.tri(q,s,t,undefined,[nb,na,nb]);if(k===profile.length-1)metal.tri([0,top+rise,z],t,s);}}}
engine.add('wusi248-flag-cap',cap,pose,'#bba5a4',[10,248,0,0]);engine.add('wusi248-flag-sides',sides,pose,'#585458',[10,248,0,0]);engine.add(
'wusi248-flag-metal',metal,pose,'#c2c6c9',[29,248,0,0]);}
function emitWusiBasketNets(engine){const court=Y.CAMPUS.features.find(f=>f.properties.pickId===289&&f.properties.id==='way/880624094');if(!court)return;const g=
new G.Geometry(),sides=8,stations=[[.226,0],[.189,.156],[.173,.221],[.141,.284],[.112,.355]];function cord(a,b){const axis=M.norm(M.sub(b,a)),right=M.norm(M.cross(
axis,[0,0,1])),front=M.cross(right,axis);const edge=(p,i)=>{const angle=i*2*Math.PI/sides;return p.map((v,k)=>v+.0034*(right[k]*Math.cos(angle)+front[k]*Math.sin(
angle)));};for(let j=0;j<sides;j++)g.quad(edge(a,j),edge(b,j),edge(b,j+1),edge(a,j+1));}
const at=(r,d,angle)=>[r*Math.cos(angle),-d,r*Math.sin(angle)];const nodes=stations.map(([r,d],row)=>Array.from({length:12},(_,j)=>at(r,d,(j+(row%2)/2)*Math.PI/
6)));for(let j=0;j<12;j++){const angle=j*Math.PI/6;for(const side of [-1,1]){const mid=at(.209,.095,angle+side*.053);cord(nodes[0][j],mid);cord(mid,nodes[1][(j+
(side<0?11:0))%12]);}}
for(let row=1;row<nodes.length-1;row++)for(let j=0;j<12;j++){cord(nodes[row][j],nodes[row+1][j]);cord(nodes[row][j],nodes[row+1][(j+(row%2?1:11))%12]);}
const fr=Y.ArchitectureAdapter.frame(court.geometry),spacing=(fr.w-2)/8;const depth=Math.min(fr.d-5,28),frame=M.transform([fr.centre[0],0,fr.centre[1]],[1,1,1],
fr.r);g.detailWidth=.043;for(let column=0;column<8;column++)for(const end of [-1,1]){const pose=M.transform([(column-3.5)*spacing,3.035,end*(depth/2-1.7)],[1,1,
1],0);engine.add('wusi-basket-hanging-net',g,M.multiply(frame,pose),'#dddcd0',[29,289,0,0]);}}
const officeGinkgoRail={radius:1.72,count:10};function emitOfficeGinkgoWood(engine,trees){const tree=trees.find(t=>t.id===850266);if(!tree||!crownShapes.has(
tree.id))return;const [yaw,sx,sz]=crownShapes.get(tree.id),[x,z]=tree.point,h=tree.height;const matrix=M.transform([x,Y.Landscape42.elevation(x,z),z],[h*sx,h,h*
sz],yaw);const geom=Y.Trees46.geometry('broad',3).wood;engine.add('office-ginkgo-broad-3-wood',geom,matrix,'#766f60',[6,tree.id,0,0]);}
function emitOfficeGinkgoRail(engine,trees){const tree=trees.find(t=>t.id===850266);if(!tree)return;const [x,z]=tree.point,{radius,count}=officeGinkgoRail,half=
Math.PI/count;const span=2*radius*Math.sin(half),inset=radius*Math.cos(half),g=new G.Geometry();const point=(u,y,v)=>[u-span/2,y,inset+v];function band(stations,
depth){const section=([u,bottom,top])=>[point(u,bottom,-depth),point(u,bottom,depth),point(u,top,depth),point(u,top,-depth)];let prev=section(stations[0]);g.quad(
...prev);for(const station of stations.slice(1)){const next=section(station);for(let j=0;j<4;j++)g.quad(prev[j],next[j],next[(j+1)%4],prev[(j+1)%4]);prev=next;}
g.quad(...prev.reverse());}
const post=.075;band([[post,-.045,.14],[span-post,-.045,.14]],.069);band([[post,.14,.178],[span-post,.14,.178]],.080);const values=[[0,.185],[.06,.209],[.14,
.294],[.21,.344],[.34,.347],[.41,.317],[.47,.237],[.5,.171]];const curved=[...values,...values.slice(0,-1).reverse().map(([u,y])=>[1-u,y])];band(curved.map(([u,
lo])=>[post+u*(span-2*post),lo,.426]),.052);band([[post,.426,.46],[span-post,.426,.46]],.062);const profile=[[-.045,.094],[.034,.094],[.058,.082],[.432,.082],[
.446,.094],[.476,.094],[.49,.073],[.512,.057],[.529,.073],[.556,.069],[.578,.055],[.60,.042],[.614,.051],[.632,.036],[.652,.017],[.669,.005]];let previous;for(
const [height,width]of profile){const ring=[[-width,-width],[-width,width],[width,width],[width,-width]].map(([u,v])=>point(u,height,v));if(previous){for(let j=
0;j<4;j++)g.quad(previous[j],previous[(j+1)%4],ring[(j+1)%4],ring[j]);}else g.quad(...ring.slice().reverse());previous=ring;}
g.quad(...previous);function moulding(left,right,bottom,top,depth){const lip=.009;const rim=[[left,bottom],[right,bottom],[right,top],[left,top]];const inner=[[
left+lip,bottom+lip],[right-lip,bottom+lip],[right-lip,top-lip],[left+lip,top-lip]];for(let j=0;j<4;j++){const k=(j+1)%4;g.quad(point(...rim[j],depth),point(...
rim[k],depth),point(...inner[k],depth+.004),point(...inner[j],depth+.004));}}
moulding(post+.025,span/2-.014,.011,.128,.069);moulding(span/2+.014,span-post-.025,.011,.128,.069);moulding(-.061,.061,.068,.415,.082);for(let i=0;i<count;i++){
const matrix=M.transform([x,Y.Landscape42.elevation(x,z)+.045,z],[1,1,1],2*i*half);engine.add('office-ginkgo-pierced-stone-rail',g,matrix,'#b9ac91',[10,tree.id,
0,.39]);}}
function emit(engine,trees,fences,hallFrame,westGateBoxes,libraryCanopy,network,hillFloor,genericBoxes){if(!data)return;Y.ZhaiCourtyardTrees?.configure(trees);Y.ScienceTwoLawnTrees?.emit(
engine);Y.CampusTerrain?.emitWestPlate(engine,genericBoxes||engine.buckets?.get('box')?.instances);const boxes=westGateBoxes||engine.buckets?.get('v30-box')?.instances;
emitWestGateStones(engine,boxes);emitWestGateFields(engine,boxes);Y.BoyaWindows?.emit(engine,boxes);emitEastGateTablet(engine);Y.CeremonialGateStonework?.emit(
engine,boxes);Y.SouthGateStationEaves?.emit(engine);Y.SouthGateRoundel?.emit(engine);Y.SouthGateFrontagePaving?.emit(engine);Y.WestSouthStreetApproaches?.emit(
engine);Y.EastFrontagePaving?.emit(engine);Y.EastStreetApproaches?.emit(engine);Y.EastFrontageVerge?.emit(engine);emitLibraryCanopy(engine,libraryCanopy||engine.buckets?.get(
libraryCanopyKey)?.geometry.v);emitWeixiuParking(engine);const shaoyuanPaving=emitShaoyuanApron(engine);Y.ShaoyuanEastPortico?.emit(engine);Y.WenshiEave?.emit(
engine);Y.YannanRoadside?.emit(engine);Y.MinghePond?.emit(engine);Y.QiuNorthPlaza?.emit(engine);Y.HonghuWestRail?.emit(engine);Y.BeigongNorthRail?.emit(engine);
Y.QiuNorthSteps?.emit(engine);Y.QiuWestRamp?.emit(engine);Y.QiuPlazaRoutes?.emit(engine,network);Y.YingjiePlazaRoute?.emit(engine,network);Y.YingjiePlazaGround?.emit(
engine);Y.XiaoyunPaths?.emit(engine,network);Y.WestShoreFootpath?.emit(engine);if(Y.CampusTerrain?.ready)Y.WestShoreLitter?.emit(engine);const bankTerrain=
engine.terrain||Y.CampusTerrain;if(bankTerrain?.ready){Y.LangrunNorthPath?.emit(engine,bankTerrain);Y.LangrunNorthFootbridge?.emit(engine,bankTerrain);Y.JingchunPondBank?.emit(
engine,bankTerrain);Y.WeimingBridgeBanks?.emit(engine,bankTerrain.height);Y.WeimingStoneCrossings?.emit(engine,bankTerrain.height);}
Y.SecondTennisBoundary?.emit(engine,fences);Y.StanfordNorthRoomPlates?.emit(engine);Y.WestPathBroadleaf?.emit(engine,trees);Y.CampusArrivals?.emit(engine,
network,shaoyuanPaving);Y.LinhuCourt?.emit(engine);Y.JingyuanGateGarden?.emit(engine);Y.JingyuanThreeEntry?.emit(engine);Y.JingyuanFourGate?.emit(engine);Y.HaiyantangDisplay?.emit(
engine);Y.OldBiologyEntry?.emit(engine);Y.ChangchunDiningWest?.emit(engine);Y.DiningWestFacades?.emit(engine);Y.DiningHallFrontages?.emit(engine);Y.JiayuanNorthTerrace?.emit(
engine);Y.JiayuanStreetTrees?.emit(engine);Y.QiudebaLawnTree?.emit(engine);Y.XueyiEastFlowers?.emit(engine);Y.JiayuanNorthPlanting?.emit(engine);Y.PublicBuildingDetails?.emit(
engine);Y.OldYardSigns?.emitApproach(engine);Y.OldYardSigns?.emitFifthSteps(engine);Y.CampusPerimeterFinishes?.emitCourses(engine,fences);Y.ScienceOneForecourt?.emit(
engine);Y.ScienceTwoSouthPorch?.emit(engine);Y.WestGateRoad?.emit(engine);Y.AlumniBridgeSite?.emit(engine);emitOfficeGinkgoRail(engine,trees);emitWusiBasketNets(
engine);emitWusiFlagPlatform(engine);emitOfficeGinkgoWood(engine,trees);Y.KangqiaoChannel?.emit(engine);Y.JingchunRoadShoulder?.emit(engine);Y.HonghuMarker?.emit(
engine);Y.LuceCourt?.emit(engine);Y.LangrunGarden?.emit(engine);Y.LangrunCrossings?.emit(engine);emitLakeHeritage(engine);emitBoyaPaving(engine);
emitTightCampusFringeGround(engine);emitLotusPondBank(engine);emitEastWalkway102South(engine);emitAcademicAndHotelCourts(engine);emitYannanGardenFlags(engine);
emitLibraryToGeologySlope(engine);if(Y.WeimingStoneFace){const {centre,rotation,pickId}=Y.CAMPUS.features.find(f=>f.properties.pickId===1103).properties;const frame=
M.transform([centre[0],.06,centre[1]],[1,1,1],rotation);engine.add('site-walk-weiming-stone-joints',stoneApron().bed,M.identity(),'#9d927e',[22,pickId,0,0]);for(
const [name,colour]of [['ink','#c02d39'],['seal','#8b4543']])
engine.add('weiming-stone-'+name,stoneFacets(name),frame,colour,[38,pickId,0,0]);}
emitIslandBridge(engine);Y.IslandUpperPath?.emit(engine);Y.IslandEntryLamps?.emit(engine);Y.IslandEntrySteps?.emit(engine);const hill=Y.HonghuFloor&&engine.buckets?.get(
Y.HonghuFloor.hillKey)?.geometry;if(!hillFloor&&hill)hillFloor=Y.HonghuFloor.sampler(hill.v,hill.indices);const shoreClusters=[0,1,2].map(shoreShrub),
broadLeaves=Y.LangrunGarden?.broadSprays();if(hillFloor){Y.HonghuWoodland.emit(engine,hillFloor);Y.PavilionNorthTerrace?.emit(engine,hillFloor);Y.PavilionNorthRail?.emit(
engine);Y.PavilionEaves?.emit(engine);Y.PavilionNorthPlanting?.emit(engine,shoreClusters,broadLeaves,hillFloor);Y.HonghuFloor.emit(engine,shoreClusters,
broadLeaves,hillFloor);}
emitIslandPath(engine,shoreClusters,broadLeaves);emitShaohaiBankShrubs(engine,shoreClusters[0]);emitIslandBough(engine,trees.find(t=>t.id===islandBankTree.id));
emitScienceEntrance(engine);emitMuseumGarden(engine);emitStudentApron(engine,trees);emitWusiFrontage(engine,trees);Y.CentralLandmarks?.emit(engine,hallFrame);Y.NewSunCourt?.emit(
engine);Y.TeachingCourtModel?.emit(engine);emitCourtPlanting(engine);emitJingyuanMemorialGarden(engine);Y.LiMemorialCourt?.emit(engine);Y.LiandaSteleSeat?.emit(
engine);const understoryRandom=M.rng(813420),understory=understoryGeometry(understoryRandom);emitSnowUnderstory(engine,trees,understory,understoryRandom);Y.KangqiaoBankPlants?.emit(
engine,understory);Y.YannanRoadside?.westGarden(engine,understory);const elevation=Y.Landscape42.elevation,identity=M.identity(),caps=bevelBox([.008,.16,.035]);
Y.TeachingHealthWalk?.emit(engine,network);Y.TeachingHealthWalk?.emitKerbLines(engine,data.curbs);for(const [index,[id,rings]]of data.pavements.entries()){if(Y.TeachingHealthWalk?.replaces(
id,rings[0]))continue;const surface=new G.Geometry();for(const tri of Y.Footprints.capTriangles(rings)){const xyz=tri.map(([x,z])=>[x,elevation(x,z)+.245,z]);
surface.tri(...xyz,tri.map(([x,z])=>[z*.9984+x*.056,x*.9984-z*.056]));}
if(surface.v.length)engine.add('site-walk-'+index,surface,identity,'#bcbab1',[55,id,0,0]);}
for(const [i,run]of stepRuns.entries()){if(!run)continue;const steps=stepSurface(run);if(steps.v.length)engine.add('site-steps-'+i,steps,identity,'#b8b6a9',[56,
run.id,0,0]);}
function laid(key,geom,a,b,y,w,h,colour,mat,id,pitch){const dx=b[0]-a[0],dz=b[1]-a[1],len=Math.hypot(dx,dz);if(len<.04)return;const n=Math.max(1,Math.ceil(len/
pitch)),r=Math.atan2(-dz,dx);for(let j=0;j<n;j++){const t=(j+.5)/n,x=a[0]+dx*t,z=a[1]+dz*t;engine.add(key,geom,M.transform([x,y(x,z),z],[Math.max(.02,len/n-.012),
h,w],r),colour,[mat,id,0,0]);}}
const healthKerbSkip=id=>id===36||id===88||Y.TeachingHealthWalk?.replaces?.(id,[]);for(const [id,line]of data.curbs){if(healthKerbSkip(id))continue;for(let i=1;
i<line.length;i++){const mx=(line[i-1][0]+line[i][0])*.5,mz=(line[i-1][1]+line[i][1])*.5;if(data.pavements.some(([,rings])=>Y.Footprints.inside([mx,mz],{type:
'Polygon',coordinates:rings})))continue;laid('site-kerb',caps,line[i-1],line[i],(x,z)=>elevation(x,z)+.183,.14,.139,'#aaa99e',21,id,.93);}}
const wallCap=Y.PerimeterMasonryDetails?.coping()||caps;for(const f of fences){if(!f.campus||!['rubble','masonry'].includes(f.style))continue;const stone=f.style===
'rubble';laid('site-wall-coping',wallCap,f.a,f.c,()=>stone?(Y.CampusWallUpgrade?.copingHeights?.rubble??Y.PerimeterPolish?.copingHeights?.rubble??2.325):(Y.CampusWallUpgrade?.copingHeights?.masonry??
Y.PerimeterPolish?.copingHeights?.masonry??2.337),stone?.565:.535,.036,stone?'#a6a195':'#908c82',21,f.pickId||0,1.15);}
Y.WusiTrackApron?.emit(engine);Y.ZhihuaEastCourt?.emit(engine);Y.ZhihuaWestPaving?.emit(engine);Y.WusiCourtFence?.emit(engine);Y.HerenEastEntry?.emit(engine);Y.YiyuanEntrance?.emit(
engine);Y.ShaoyuanFourLobby?.emit(engine);Y.AcademicYardBoundaries?.emit(engine);Y.WusiFieldEntry?.emit(engine);Y.WusiCrowns?.emit(engine,trees,elevation);const geometry=
new Map();for(const root of trees){if(!willowIds.has(root.id))continue;const t={...root,...willowRoots.get(root.id)};const profile=Y.CijiWillowBank?.profiles.get(
t.id),bank=westShoreWillow(t.id);const i=bank?.variant??profile?.variant??(t.id===boatWillow?3:t.id%3);if(!geometry.has(i))geometry.set(i,willowGeometry(i,bank?.gateTree?
Y.CijiWillowBank.profiles.get(bank.gateTree):profile));const g=geometry.get(i),h=profile?.height??t.height,rand=M.rng(Y.Trees46.seedOf(t.id));const y=profile?Y.CijiWillowBank.surface:
elevation(...t.point),yaw=profile||t.id===boatWillow?0:rand()*Math.PI*2;const m=bank?Y.WillowWestShore.matrix(bank,t.point,y,h):M.transform([t.point[0],y,t.point[
1]],[h,h,h],yaw);for(const [name,col,mat,wind]of [['wood','#746d5c',6,0],['shade','#6a874d',45,1],['light','#809b59',45,1]])engine.add('site-willow-'+i+'-'+name,
g[name],m,col,[mat,t.id,wind,0]);}
const reedClumps=emitNorthBankReeds(engine);Y.WestLakeFish?.emit(engine,reedClumps);Y.KaiyuanXiezhi?.emit(engine);Y.WeixiuEastRange?.emit(engine);Y.SacklerSundial?.emit(
engine);Y.QianlongStele?.emit(engine);Y.YannanFlowerSteles?.emit(engine);Y.YannanSouthPaving?.emit(engine);Y.UnionNorthCourt?.emit(engine);Y.UnionNorthFront?.emit(
engine);Y.JingchunLotus?.emit(engine);Y.UnionEastEntry?.emit(engine);Y.UnionEastPlaques?.emit(engine);Y.Yannan51WestGable?.emit(engine);}
function treesWithForms(trees){return trees.filter(t=>!Y.LibraryPolish?.clearedTreeIds?.has(t.id)&&!Y.NewSunPolish?.clearedTreeIds?.has(t.id)).map(t=>{if(Y.ZhaiCourtyardTrees)t=
Y.ZhaiCourtyardTrees.describe(t);if(t.id===xiaoyunTree.id)return {...t,point:xiaoyunTree.point.slice(),basis:
'2019 年冠高栅格和 2022 年冬、2025 年春的影像支持小云路西支旁的树冠。树根按冠域和步道边缘拟合，树高沿用 13 米估计，树种未经现场确认。'};if(t.id===boyaApronTree.id)return {...t,point:boyaApronTree.point.slice(),basis:
'2024 年 7 月博雅塔航测可辨石板铺地及其东缘的树冠。根位拟合在铺地外的冠下，树高沿用卫星冠高估计，树种未经现场确认。'};const bankRoot=langrunBankRoots.get(t.id);if(bankRoot)return {...t,point:bankRoot.slice(),basis:
'朗润园西岸沿用冠高图估算的树高与冠幅。单株根位按 2026 年 10 月的水线、桥头和步道拟合于干岸，未经现场测量。'};const yardRoot=Y.AcademicYardBoundaries?.treeRoots?.get(t.id);if(yardRoot)return {...t,point:
yardRoot.slice(),basis:'院落实景和冠高数据支持此处种植带。单株根位按铺地与冠层拟合，树高、冠幅和树形沿用既有估计。'};const ginkgoPoint=dormGinkgoRoots.get(t.id);if(ginkgoPoint)return {...t,point:
ginkgoPoint.slice(),zone:'dorm31-frontage',zoneLabel:'31楼前 · 学宿北一街',basis:'校友记载31楼前路旁有两排银杏，改建照片可辨门前道路、两侧树带和院内混植。四个代表树位按路缘和楼门拟合，单株位置与树高未经测绘。'};const planting=
teachingWestRoots.get(t.id);if(planting)return {...t,point:planting.slice(),basis:'二教西侧种植带见于2023年校方地面照片及多期影像。单株根位按红色跑道、路口及树带拟合，树种未实测。'};if(t.id===Y.KangqiaoBankPlants?.treeId)return Y.KangqiaoBankPlants.describe(
t);if(t.id===islandBankTree.id)return {...t,point:islandBankTree.point.slice(),crownRadius:(t.crownRadius??t.height*.5)+t.height*Math.sin(islandBankTree.lean),
basis:'石舫旁影像可见由坡脚向步道外伸的落叶冠。单株树根、倾角与树种对应为拟合。'};if(westShoreWillow(t.id))return Y.WillowWestShore.describe(t);const shore=Y.CijiWillowBank?.profiles.get(t.id);if(
shore&&willowIds.has(t.id))return {...t,...willowRoots.get(t.id),type:'willow',height:shore.height,crownRadius:shore.height*.92,basis:
'慈济寺山门两侧的柳树参照 2026 年 11 月校方照片。树高和枝梢离水距离按门身比例拟合。'};if(willowIds.has(t.id))return {...t,...willowRoots.get(t.id),type:'willow',crownRadius:(willowRoots.get(t.id)?.height||
t.height)*(t.id===boatWillow?.78:.56),basis:t.id===800504?'桥头照片可辨岛侧垂柳，树位和树高按冠层影像与桥头距离估计。':t.id===boatWillow?'11 月校方照片可见石舫北侧向水面伸展的柳冠。树位、树高和岸侧枝条按卫星冠幅及照片估计。':
'校方图像支持该岸段垂柳形态，单株树高与位置为景观近似。'};const shape=crownShapes.get(t.id);const profile=Y.WusiCrowns?.profiles.get(t.id);if(profile){const basis=frontageTrees.has(t.id)?
'新太阳对面的连续树带参照卫星树高和街景拟合。校方照片可辨附近的银杏，树池、单株冠幅与树种对应仍为近似。':t.id===Y.WusiCrowns.entrancePit.id?'宽梯旁的开口树池和涂白树干见于东入口行走影像。位置按台阶、井盖和方柱拟合，树种未确定。':
'五四路西侧落叶树带参照卫星树高拟合，树种及单株边界未确定。';return {...t,point:Y.WusiCrowns.point(t),crownRadius:t.height*profile.radius,basis};}
if(t.id===Y.LinhuCourt?.pineId)t={...t,point:Y.LinhuCourt.pinePoint(),basis:'临湖轩实景的门前视线穿过竹径。乔木保留于院树冠西侧，单株树位与树种对应为拟合。'};if(Y.CampusRoadVegetationPolish?.describeTree)t=
Y.CampusRoadVegetationPolish.describeTree(t);if(Y.LibraryPolish?.describeTree)t=Y.LibraryPolish.describeTree(t);if(!shape)return t;return {...t,crownRadius:(t.crownRadius??
t.height*.5)*Math.max(shape[1],shape[2]),crownYaw:shape[0],crownScale:shape.slice(1),basis:'2019 年卫星树冠高度图支持该处冠幅方向；连续树带只拟合两侧可辨的一轴。'};});}
function honghuOfficeFrontRows(readReturnWall){const feature=Y.CAMPUS.features.find(f=>f.properties.id==='way/1009051998');if(feature?.properties.pickId!==337)throw Error(
'Red Lake office feature mismatch');const groups=new Map();for(const face of ['main','transverse'])for(const detail of ['','-105-closed-red-leaves']){groups.set(
'105-east-'+face+'-observed'+detail+'-box',[]);}
function add(key,geometry,matrix,colour,meta,uv=[0,0,1,1]){const rows=groups.get(key);if(!rows||geometry!==builder.cache.box||meta[1]!==337)throw Error(
'Unexpected Red Lake facade part '+key);const rgb=typeof colour==='string'?M.color(colour):colour;rows.push(...matrix,...rgb.slice(0,3),1,...meta,...uv);}
const builder=Object.assign(Object.create(Y.Builder.prototype),{e:{add},cache:{},origin:[0,0,0],rotation:0,id:feature.properties.pickId,anim:0});Y.Landscape42.withElevation(
builder,feature,()=>Y.HonghuOfficeFront.emit(builder,feature));for(const [key,rows]of groups)if(!rows.length)throw Error('Missing Red Lake facade part '+key);
const {returnKey,fitReturnWall}=Y.HonghuOfficeFront;groups.set(returnKey,fitReturnWall(readReturnWall(returnKey),feature));return groups;}
function compiledFallback(b,key){if(!data||!trimRule(key))return;const v=b.geometry.v,box=G.box().v;if(v.length!==box.length||!v.every((n,i)=>n===box[i]))return;
const spec=bevelSpec(key,b.instances);if(spec)b.geometry={v:new Float32Array(bevelBox(spec).v)};}
function walkNetwork(graph){const base=Y.QiuPlazaRoutes?.extend(graph)??graph;const health=Y.TeachingHealthWalk?.extend(base)??base;const graphWithPaths=Y.XiaoyunPaths?.extend(
health)??health;const bridge=Y.ChangchunFootbridge;const levels=bridge?bridge.splitLevels(bridge.splitLevels(graphWithPaths),bridge.teachingLink,true):
graphWithPaths;const north=Y.LangrunNorthPath?.extend(levels)??levels;return Y.YingjiePlazaRoute?.extend(north)??north;}
function alignYardBoundaries(runs){const yards=Y.AcademicYardBoundaries?.align(runs)??runs;const fields=Y.WusiFieldEntry?.align(yards)??yards;const aligned=Y.AthleticFieldAccess?.align(
fields)??fields;return Y.ChangchunFootbridge?.alignBoundary(aligned)??aligned;}
Y.SiteFabric={honghuOfficeFrontRows,walkNetwork,alignYardBoundaries,officeGinkgoRail,libraryCanopyKey,configure,paint,cubeKey,trimRule,bevelSpec,bevelBox,
fitMuseum,registerGardenTrees,fitWestGateStones,emitWestGateFields,fitSharedBoxes,fitCourtyard,fitCrowns,filterTrees,filterPosts,emit,courtHeight,gradedSteps,
straightTreadCut,stairStreetEnd:id=>stepRuns?.find(r=>r?.id===id)?.apron,treadHeight,treesWithForms,compiledFallback,frontageTrees,dormGinkgoRoots,
buildGeologySlopeSteps};})(YY);YY.SiteFabric.apply=function (base,patch){if(base.siteSource===patch.sourceHash)return base;if(base.sourceHash!==patch.parent||
base.meshes.length!==patch.meshOffset||base.chunks.length!==patch.chunkOffset)throw Error('Site details do not match this campus');let fenceRuns=base.campus.fenceRuns;
if(patch.wusiCourtFence)fenceRuns=YY.WusiCourtFence.align(fenceRuns);if(patch.yardBoundaries)fenceRuns=YY.SiteFabric.alignYardBoundaries(fenceRuns);const buckets=
base.buckets.slice(),registry=base.campus.registryIds;const landmarks=[YY.SacklerSundial,YY.AlumniSpring,YY.QianlongStele,YY.KaiyuanXiezhi,YY.WeixiuEastRange].filter(
Boolean).map(site=>site.feature.properties.pickId);if(landmarks.some(id=>registry?.includes(id)))throw Error(
'Site landmark conflicts with a prepared campus picking identifier');const trees=YY.SiteFabric.treesWithForms(base.campus.trees);if(patch.scienceTwoLawn)trees.push(
...YY.ScienceTwoLawnTrees.records());if(patch.yingjiePlazaTrees)trees.push(...YY.YingjiePlazaTrees.records());if(patch.jiayuanStreetTrees)trees.push(...YY.JiayuanStreetTrees.records(
));if(patch.qiudebaLawnTree)trees.push(...YY.QiudebaLawnTree.records());for(const [i,delta]of patch.updates){if(buckets[i].key!==delta.key)throw Error(
'Site detail bucket mismatch');buckets[i]={...buckets[i],...delta};}
return {...base,siteHeightFits:patch.heightFits,siteColours:patch.siteColours,siteSource:patch.sourceHash,sourceHash:patch.sourceHash,meshes:base.meshes.concat(
patch.meshes),chunks:base.chunks.concat(patch.chunks),buckets:buckets.concat(patch.buckets),stats:patch.stats,packedStats:{...base.packedStats,compressedBytes:
base.packedStats.compressedBytes+patch.chunks.reduce((n,c)=>n+c.bytes,0)},campus:{...base.campus,fenceRuns,network:YY.SiteFabric.walkNetwork(base.campus.network),
registryIds:registry&&landmarks.length?[...registry,...landmarks]:registry,trees,treeCount:trees.length}};};
