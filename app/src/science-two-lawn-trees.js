/* The Science Two parking courts have two distinct lawns. Crown tops were
   triangulated from the September 2013 street panoramas and checked against
   May 2017, April 2025 and January 2026 imagery. Positions and heights are
   estimates. The native pine/cypress keys describe crown habit, not species. */
(function(Y){
'use strict';
const profiles=[
 {id:839260,type:'cypress',variant:4,point:[431.85,293.9],height:7.25,radial:6.55,unitRadius:.26397189104340735,zone:'way/240832260'},
 {id:839264,type:'cypress',variant:2,point:[433.05,287.1],height:7.45,radial:6.95,unitRadius:.2633188877511313,zone:'way/240832260'},
 {id:839262,type:'pine',variant:0,point:[422.3,328],height:15.5,radial:9.7,unitRadius:.4648240705902864,zone:'way/988601884'}
];
const buckets=new Map();
for(const tree of profiles){
 for(const part of ['wood','shade','light'])buckets.set('tree46-'+tree.type+'-'+tree.variant+'-'+part,tree);
}
function records(){
 return profiles.map(t=>({id:t.id,point:t.point.slice(),height:t.height,type:t.type,
  crownRadius:t.radial*t.unitRadius,trunkRadius:t.radial*(t.type==='cypress'?.68:1)*.027,zone:t.zone,species:null,rootUncertaintyM:2,
  zoneLabel:t.type==='pine'?'理科二号楼 · 停车区南侧草地':'理科二号楼 · 东侧草坪',
  basis:'2013 年多机位地面影像和 2017、2025、2026 年航片可辨此处树冠。根位、树高与冠幅依影像拟合；单株树种未经调查。'}));
}
function fit(key,rows,spatial,geometry){
 const tree=buckets.get(key);
 if(!tree||!rows.length||tree.type==='cypress'&&!key.endsWith('-wood'))return null;
 for(let i=21;i<rows.length;i+=28)if(rows[i]===tree.id)return null;
 // Use the destination's original shared mesh, LODs, materials and wind flags.
 // The relief pass subsequently adds the TIN elevation at this exact root.
 const [x,z]=tree.point,y=Y.Landscape42.elevation(x,z)+.035;
 const yaw=Y.M.rng(Y.Trees46.seedOf(tree.id))()*Math.PI*2;
 const row=rows.slice(0,28);
 const branchScale=tree.type==='cypress'?.68:1,leaderScale=tree.type==='cypress'?.84:1;
 row.set(Y.M.transform([x,y,z],[tree.radial*branchScale,tree.height*leaderScale,tree.radial*branchScale],yaw));
 row[21]=tree.id;
 if(tree.radial!==tree.height&&!key.endsWith('-wood'))row[19]=7;
 const data=new Float32Array(rows.length+28),bounds=new Float32Array(spatial.length+5);
 data.set(rows);data.set(row,rows.length);bounds.set(spatial);
 bounds.set(Y.Visibility.prepare(row,geometry),spatial.length);
 return {data,spatial:bounds,count:data.length/28};
}
// A shaded interior is visible between overlapping, upright scale sprays.
// Its irregular outline remains inside the leafy tips even when viewed low.
const envelope=[[0,.54],[.045,.69],[.12,.88],[.26,1],[.40,.96],[.54,.82],[.69,.63],[.83,.39],[.93,.19],[1,0]];
function spread(y,a){
 const i=envelope.findIndex(p=>p[0]>=y),p=envelope[Math.max(0,i-1)],q=envelope[i];
 const r=p===q?p[1]:p[1]+(q[1]-p[1])*(y-p[0])/(q[0]-p[0]);
 return r*(1+.055*Math.sin(5*a-2*y)+.037*Math.cos(9*a+6*y)+.034*Math.sin(3*a+24*y));
}
function position(a,y,r){return [Math.cos(a)*r+.075*y*y,y,Math.sin(a)*r-.05*y*y];}
function crownGeometry(level){
 const G=Y.Geo.Geometry,M=Y.M,inner=new G(),outer=new G(),rings=[26,19,13][level],sides=[44,32,24][level];
 function corePoint(k,j){
  const y=.024+.94*k/rings,a=2*Math.PI*j/sides;
  const v=position(a,y,spread(y,a)*(.69+.047*Math.sin(11*a+22*y)+.04*Math.cos(17*a-28*y)));
  return {v,n:M.norm([Math.cos(a),.22+.16*Math.sin(y*13+a*3),Math.sin(a)])};
 }
 for(let k=0;k<rings;k++)for(let j=0;j<sides;j++){
  const a=corePoint(k,j),b=corePoint(k+1,j),c=corePoint(k+1,j+1),d=corePoint(k,j+1);
  inner.tri(a.v,b.v,c.v,undefined,[a.n,b.n,c.n]);inner.tri(a.v,c.v,d.v,undefined,[a.n,c.n,d.n]);
 }
 // The sprays overlap in irregular columns. Their pointed tips share the
 // existing cypress cutout, lighting, seasonal response and wind animation.
 const R=M.rng(260913),count=1850,ratio=[1,.58,.30][level];
 for(let i=0;i<count;i++){
  const y=.025+.947*R(),a=i*2.399963+.21*(R()-.5),cs=Math.cos(a),sn=Math.sin(a);
  const reach=.86+R()*.17,twist=(R()-.5)*1.2,shine=.9+R()*.2;
  const length=(.038+R()*.045)*(1-.39*y),width=(.052+R()*.065)*(1-.58*y);
  if(i*37%count>=ratio*count)continue;
  const scale=1/Math.sqrt(ratio),r=spread(y,a);
  const flute=.55*Math.sin(21*a+13*y)+.45*Math.cos(13*a-18*y);
  const reachAt=reach+.067*flute,base=position(a,y,r*reachAt);
  const h=Math.min(.993-y,length*scale);
  for(const side of [-1,1]){
   const offset=side*.038*r,tilt=twist+side*.45,ww=width*scale;
   const end=position(a,Math.min(.997,y+h),spread(Math.min(.997,y+h),a)*(reachAt+.025));
   const root=[base[0]-sn*offset,base[1],base[2]+cs*offset];
   const tip=[end[0]-sn*(offset+tilt*ww*.7),end[1],end[2]+cs*(offset+tilt*ww*.7)];
   const wx=-sn*ww, wz=cs*ww;
   const left=[root[0]-wx,root[1]-.01,root[2]-wz],right=[root[0]+wx,root[1]-.01,root[2]+wz];
   const topR=[tip[0]+.52*wx,tip[1],tip[2]+.52*wz],topL=[tip[0]-.52*wx,tip[1],tip[2]-.52*wz];
   const curl=.43*side+.56*flute+.24*twist;
   const n=M.norm([cs-sn*curl,.26+.53*shine*flute,sn+cs*curl]);
   outer.tri(left,topL,topR,[[0,0],[0,1],[1,1]],[n,n,n]);
   outer.tri(left,topR,right,[[0,0],[1,1],[1,0]],[n,n,n]);
  }
 }
 return {inner,outer};
}
function emit(engine){
 const g=crownGeometry(0),lods=[crownGeometry(1),crownGeometry(2)];
 for(const part of ['inner','outer']){
  g[part].qualityRole='tree';g[part].qualityLods=lods.map(l=>l[part]);
 }
 for(const t of profiles.filter(t=>t.type==='cypress')){
  const [x,z]=t.point,r=t.radial*t.unitRadius;
  const yaw=Y.M.rng(Y.Trees46.seedOf(t.id))()*Math.PI*2;
  const m=Y.M.transform([x,Y.Landscape42.elevation(x,z)+.035,z],[r,t.height,r],yaw);
  engine.add('science2-lawn-evergreen-inner',g.inner,m,'#485a40',[33,t.id,1,0]);
  engine.add('science2-lawn-evergreen-outer',g.outer,m,'#657b53',[46,t.id,1,0],[10,0,1,1]);
 }
}
Y.ScienceTwoLawnTrees={records,fit,emit};
})(YY);
