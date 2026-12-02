'use strict';
const changchun='854-detail-box';
const north='062-face-north-062-north-vestibule-',east='062-face-east-062-east-vestibule-';
const trim=north+'062-north-entry-trim-box';
const sidePaving='yannan196-focus-north-side-paving',sideRail='yannan196-focus-north-side-handrail';
// Width and projection of the two as-built vestibule meshes in building062-v46.
const yannan=new Map();
for(const [prefix,width,depth,first,count] of [[north,6.05,2.65,12,4],[east,10.50,1.90,20,5]]){
 const box=prefix+'box';
 yannan.set(box,{box,width,depth});
 for(let n=first;n<first+count;n++)yannan.set(prefix+'062-clear-pane-'+n,{pane:true});
}
const near=(a,b)=>Math.abs(a-b)<.002;
function clip(polygon,distance){
 const out=[];let a=polygon.at(-1),da=distance(a);
 for(const b of polygon){
  const db=distance(b);
  if((da<0)!==(db<0)){const f=da/(da-db);out.push(a.map((p,i)=>p+f*(b[i]-p)));}
  if(db>=0)out.push(b);
  a=b;da=db;
 }
 return out;
}
function collect(key,geometry,rows,Y,floor,wall,paving){
 const vestibule=yannan.get(key);
 if(key!==changchun&&key!==trim&&!vestibule&&key!==sidePaving&&key!==sideRail)return;
 const v=geometry().v,id=key===changchun?854:196;
 for(let i=0;i<rows.length;i+=28){
  if(rows[i+21]!==id)continue;
  const m=rows.subarray(i,i+16),mat=rows[i+20];
  const w=Math.hypot(m[0],m[2]),d=Math.hypot(m[8],m[10]);
  const eastFloor=key===changchun&&mat===24&&(near(w,4.35)&&near(d,.62)||near(w,28.10)&&near(d,2.20));
  const tread=key===vestibule?.box&&mat===21&&near(w,vestibule.width+.46)&&near(d,.35);
  const apron=key===vestibule?.box&&mat===21&&near(w,vestibule.width+.44)&&near(d,vestibule.depth+.28);
  const jamb=key===vestibule?.box&&mat===24&&near(w,.24)&&near(d,.22);
  const mullion=key===trim&&mat===24&&near(w,.25)&&near(d,.26);
  const barrier=jamb||mullion||vestibule?.pane||key===sideRail;
  if(!eastFloor&&!tread&&!apron&&!barrier&&key!==sidePaving)continue;
  const draw=p=>Y.M.apply(m,[...p,1]).slice(0,3);
  for(let j=0;j<v.length;j+=24){
   const local=[0,8,16].map(k=>[v[j+k],v[j+k+1],v[j+k+2]]);
   const tri=local.map(draw);
   const n=Y.M.cross(Y.M.sub(tri[1],tri[0]),Y.M.sub(tri[2],tri[0])),len=Math.hypot(...n);
   if(barrier){if(Math.abs(n[1])<(key===sideRail?.5:.15)*len)wall(id,tri);continue;}
   if(n[1]<.98*len)continue;
   if(!apron){paving(tri);continue;}
   // The slab extends underneath the enclosed vestibule. Keep only the
   // exposed lips at the front and sides of the actual glass installation.
   // Coordinates along the slab axes are relative to its centre. The side
   // panes share a -.055 m offset at both jamb centres.
   const front=p=>p[2]*d-(vestibule.depth/2-.055);
   const back=clip(local,p=>-front(p));
   const strips=[clip(local,front)];
   if(back.length)strips.push(clip(back,p=>p[0]*w-(vestibule.width/2-.055)),clip(back,p=>-p[0]*w-(vestibule.width/2+.055)));
   for(const strip of strips)for(let k=2;k<strip.length;k++)paving([strip[0],strip[k-1],strip[k]].map(draw));
  }
 }
}
// The mapped spur ends at the north building envelope. The walking graph
// routes its last metres around the outer rail to the east-facing leaves.
function guides(Y,graph,walkways){
 const {bounds,pavingFaces}=require('./red-lake-guides.cjs').surfaceGeometry;
 const {onFinishedPaving}=require('./teaching-health-guides.cjs');
 const guides={};
 for(const edge of Y.WalkNetwork.walkingGraph(graph).edges){
  const terrace=Y.JiayuanNorthTerrace?.walkWays.has(edge.source);
  const xueyi=Y.WalkNetwork.xueyiLandings?.has(edge.source);
  const yiyuan=edge.source===Y.YiyuanEntrance?.source;
  if(!terrace&&!xueyi&&!yiyuan&&edge.source!=='way/1192032389')continue;
  const strip=Y.Geo.ribbon(edge.points,terrace||yiyuan ? .86 : 1.42,.32);
  const vertices=Y.CampusTerrain.warp('route-'+edge.id,strip).v,xyz=[];
  for(let i=0;i<vertices.length;i+=8)xyz.push([vertices[i],vertices[i+1],vertices[i+2]]);
  const area=bounds(xyz),faces=pavingFaces(walkways,area);
  if(xueyi&&walkways.courts.has(179))faces.push(...pavingFaces({points:walkways.points,paving:walkways.courts.get(179)},area));
  const lift=({tri})=>tri.reduce((total,[x,y,z])=>total+y-Y.CampusTerrain.height(x,z),0);
  faces.sort((a,b)=>lift(b)-lift(a));
  guides[edge.id]=onFinishedPaving(xyz,faces);
 }
 return guides;
}
module.exports={collect,guides};
