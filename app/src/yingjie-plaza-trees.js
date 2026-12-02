/* The southwest crown survives registration to the four corners of the
   Yingjie paving diamond in both the May 2025 and November 2026 releases.
   Its canopy centre fits to within two metres of the 2019 CHMv2 8 m crest. */
(function(Y){
'use strict';
const id=839273,x=307.5,z=342.5,height=8,radius=6;
const prefix='tree46-broad-5-',parts=new Set(['wood','shade','light'].map(part=>prefix+part));
// Full-detail native broad-5 foliage, measured in template coordinates.
const vertical=height/1.0421567,radial=radius/.4828318;
function records(){
 return [{id,point:[x,z],height,type:'broad',crownRadius:radius,trunkRadius:.027*radial,
  zone:'yingjie-south-court',zoneLabel:'英杰交流中心南广场西南树池',species:null,rootUncertaintyM:2,
  basis:'两期航片均见独立阔叶树冠。2019 年冠高图在树池内达到 8 米，冠幅约 12 米；根位按树冠与树池拟合，单株树种未调查。'}];
}
function fit(key,rows,spatial,geometry){
 if(!parts.has(key)||!rows.length)return null;
 for(let i=21;i<rows.length;i+=28)if(rows[i]===id)return null;
 const data=new Float32Array(rows.length+28),bounds=new Float32Array(spatial.length+5);
 data.set(rows);bounds.set(spatial);
 const row=data.subarray(rows.length);
 row.set(rows.subarray(0,28)); // Inherit the original material, wind and atlas attributes.
 const yaw=Y.M.rng(Y.Trees46.seedOf(id))()*Math.PI*2;
 row.set(Y.M.transform([x,Y.Landscape42.elevation(x,z),z],[radial,vertical,radial],yaw));
 row[21]=id;
 if(!key.endsWith('-wood'))row[19]=7; // Non-uniform foliage scale uses inverse-transpose normals.
 bounds.set(Y.Visibility.prepare(row,geometry),spatial.length);
 return {data,spatial:bounds,count:data.length/28};
}
Y.YingjiePlazaTrees={records,fit};
})(YY);
