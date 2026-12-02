/* Three stems and their perforated square grates are visible in PKU Capital
 * Construction's 9 Nov 2020 north elevation. Stations were fitted to both
 * ends of the broad stair, the side flight and its projecting landing.
 * Crown sizes, grate openings and paving heights are photographic fits. */
(function(Y){
'use strict';
const prefix='site-walk-jiayuan-tree-',road=.12,top=.195,soilTop=.165,half=.47;
const west=10.85,east=33.74,front=-5.72,landingEnd=24;
const trees=[
 // ID, station, cross-street offset, height, horizontal scale, native crown extents.
 [839280,13.50,-5.12,7.1,3.10,.42764668,1.03896034],
 [839281,19.93,-5.12,6.4,3.00,.44692489,1.02659130],
 [839282,32.13,-4.96,5.8,2.85,.44230049,1.03631902]
];
const treeBuckets=new Map();
for(const tree of trees){
 for(const part of ['wood','shade','light'])treeBuckets.set('tree46-upright-'+tree[0]%6+'-'+part,tree);
}
function records(){
 return trees.map(([id,u,v,height,radial,radius])=>({
  id,point:Y.JiayuanNorthTerrace.point(u,v),height,type:'upright',trunkRadius:radial*.027,crownRadius:radial*radius,
  zone:'jiayuan-north-street',zoneLabel:'家园北侧沿街树穴',species:null,rootUncertaintyM:.7,
  basis:'2020 年 11 月 9 日校方竣工照可辨树脚和三处方形孔箅；根位按相邻台阶和挡墙配准，树高、冠宽依照片拟合。'
 }));
}
function fit(key,rows,spatial,geometry){
 const tree=treeBuckets.get(key);
 if(!tree||!rows.length)return null;
 const [id,u,v,height,radial,,unitHeight]=tree;
 for(let i=21;i<rows.length;i+=28)if(rows[i]===id)return null;
 const [x,z]=Y.JiayuanNorthTerrace.point(u,v),row=rows.slice(0,28);
 const yaw=Y.M.rng(Y.Trees46.seedOf(id))()*Math.PI*2;
 row.set(Y.M.transform([x,Y.Landscape42.elevation(x,z)+.08,z],[radial,height/unitHeight,radial],yaw));
 row[21]=id;
 if(!key.endsWith('-wood'))row[19]=7;
 const data=new Float32Array(rows.length+28),bounds=new Float32Array(spatial.length+5);
 data.set(rows);data.set(row,rows.length);bounds.set(spatial);bounds.set(Y.Visibility.prepare(row,geometry),spatial.length);
 return {data,spatial:bounds,count:data.length/28};
}
function emit(engine){
 const paving=new Y.Geo.Geometry(),metal=new Y.Geo.Geometry(),earth=new Y.Geo.Geometry();
 const xyz=(u,v,y)=>{const p=Y.JiayuanNorthTerrace.point(u,v);return [p[0],y,p[1]];};
 function rect(g,x0,z0,x1,z1,h0,h1=h0){
  g.quad(xyz(x0,z0,h0),xyz(x0,z1,h0),xyz(x1,z1,h1),xyz(x1,z0,h1));
 }
 function panel(u,v){
  // Four groups of small open slots flank the round collar. The plates and
  // paving have disjoint top faces; soil shows through all openings.
  const cell=half*2/7,slot=.035,centre=1.5*cell;
  function vents(x0,z0,cols,rows){
   const x1=x0+cols*cell;
   for(let j=0;j<rows;j++){
    const z=z0+j*cell,near=z+(cell-slot)/2,far=near+slot;
    rect(metal,x0,z,x1,near,top);rect(metal,x0,far,x1,z+cell,top);
    let left=x0;
    for(let i=0;i<cols;i++){
     const border=x0+(i+.5)*cell-slot/2;
     rect(metal,left,near,border,far,top);left=border+slot;
    }
    rect(metal,left,near,x1,far,top);
   }
  }
  vents(u-half,v-half,7,2);vents(u-half,v+centre,7,2);
  vents(u-half,v-centre,2,3);vents(u+centre,v-centre,2,3);
  function rim(i,square){
   const angle=Math.PI/4-i*Math.PI/8,dx=Math.cos(angle),dz=Math.sin(angle);
   const r=square?centre/Math.max(Math.abs(dx),Math.abs(dz)):.17;
   return xyz(u+dx*r,v+dz*r,top);
  }
  for(let i=0;i<16;i++)metal.quad(rim(i,true),rim(i+1,true),rim(i+1,false),rim(i,false));
  rect(earth,u-half,v-half,u+half,v+half,soilTop);
 }
 function strip(left,right,back,profiles){
  let edge=left;
  for(const [,u,v] of profiles){
   rect(paving,edge,front,u-half,back,top);
   rect(paving,u-half,front,u+half,v-half,top);
   rect(paving,u-half,v+half,u+half,back,top);
   panel(u,v);edge=u+half;
  }
  rect(paving,edge,front,right,back,top);
 }
 // The narrow strip follows the outside of the side flight, the retaining
 // wall and the two shrub boxes. Its ends meet the existing street surface.
 strip(west,landingEnd,-4.60,trees.slice(0,2));
 strip(landingEnd,east,-4.44,trees.slice(2));
 rect(paving,west-.60,front,west,-4.60,road,top);
 rect(paving,east,front,east+.60,-4.44,top,road);
 for(const [u0,u1,y0,y1] of [[west-.60,west,road,top],[west,east,top,top],[east,east+.60,top,road]]){
  paving.quad(xyz(u0,front,road-.04),xyz(u0,front,y0),xyz(u1,front,y1),xyz(u1,front,road-.04));
 }
 for(const [key,geometry,colour,material] of [
  ['paving',paving,'#969795',26],['grates',metal,'#6c7474',9],['soil',earth,'#514940',38]
 ])engine.add(prefix+key,geometry,Y.M.identity(),colour,[material,181,0,0]);
}
function collect(key,geometry,rows,Y,court,wall,paving){
 if(!key.startsWith(prefix))return;
 const vertices=geometry().v;
 for(let i=0;i<rows.length;i+=28){
  const m=rows.subarray(i,i+16);
  for(let j=0;j<vertices.length;j+=24){
   if(vertices[j+4]<.85)continue;
   const tri=[0,8,16].map(k=>Y.M.apply(m,[vertices[j+k],vertices[j+k+1],vertices[j+k+2],1]).slice(0,3));
   paving(tri);
  }
 }
}
Y.JiayuanStreetTrees={records,fit,emit,collect};
})(YY);
