/* Lawn at the south end of the glazed visitor canopy on the Qiu forecourt.
   Two September 2013 ground views resolve the low fork in front of the canopy.
   The 2023-09-14 overhead image resolves the planted strip, not each stem. */
(function(Y){
'use strict';
// The photographic intersection is (425.91,421.97). Keep the full root
// flare on its photographed turf, just west of the retained 2 m footway 511.
const id=839283,x=424.6,z=422,height=6,radius=2.8;
const prefix='tree46-broad-3-',parts=new Set(['wood','shade','light'].map(p=>prefix+p));
// Full-detail broad-3 geometry, measured before placement. Retain both LODs.
const vertical=height/1.04251777,radial=radius/.48418317;
const rotation=()=>Y.M.rng(Y.Trees46.seedOf(id))()*Math.PI*2;
function records(){
 return [{id,point:[x,z],height,type:'broad',crownRadius:radius,trunkRadius:.027*radial,
  zone:'qiu-visitor-lawn',zoneLabel:'邱德拔北广场西侧草坪',species:null,rootUncertaintyM:2,
  basis:'2013 年两处街景可见采光棚南侧草坪上的低分枝阔叶树，根位在视线交会点以西约 1.3 米，树根落在保留步道旁的草面。树高约 6 米，冠幅约 5.6 米。2019 年冠高图与 2023 年航片支持此处的冠群，树种未定。'}];
}
function fit(key,rows,spatial,geometry){
 if(!parts.has(key)||!rows.length)return null;
 for(let i=21;i<rows.length;i+=28)if(rows[i]===id)return null;
 const data=new Float32Array(rows.length+28),bounds=new Float32Array(spatial.length+5);
 data.set(rows);bounds.set(spatial);
 const row=data.subarray(rows.length);
 row.set(rows.subarray(0,28));
 row.set(Y.M.transform([x,Y.Landscape42.elevation(x,z),z],[radial,vertical,radial],rotation()));
 row[21]=id;
 if(key!==prefix+'wood')row[19]=7;
 bounds.set(Y.Visibility.prepare(row,geometry),spatial.length);
 return {data,spatial:bounds,count:data.length/28};
}
function emit(engine){
 const g=new Y.Geo.Geometry();
 // The primary bole is the native mesh. Two secondary stems diverge just
 // above its collar and join the first two native broad-3 limb elbows. Low
 // fork positions are fitted; the hidden crown junctions use model geometry.
 for(const [dx,y,dz] of [[.03011945,.53,.19056238],[-.15155151,.577,-.12885262]]){
  const tx=dx*radial,tz=dz*radial,top=y*vertical;
  const sections=[[tx*.045,.12,tz*.045,.065],[tx*.20,.81,tz*.20,.062],
   [tx*.59,top*.60,tz*.59,.052],[tx,top,tz,.030]];
  const rings=sections.map(([cx,cy,cz,r])=>Array.from({length:8},(_,i)=>{
   const angle=i*Math.PI/4;return [cx+r*Math.cos(angle),cy,cz+r*Math.sin(angle)];
  }));
  for(let i=1;i<rings.length;i++)for(let j=0;j<8;j++){
   const k=(j+1)%8;g.quad(rings[i-1][k],rings[i-1][j],rings[i][j],rings[i][k]);
  }
 }
 const m=Y.M.transform([x,Y.Landscape42.elevation(x,z),z],[1,1,1],rotation());
 engine.add('qiu-visitor-lawn-low-forks',g,m,'#766f60',[6,id,0,0]);
}
Y.QiudebaLawnTree={records,fit,emit};
})(YY);
