/* Evergreen groups between Jun and Bei halls, matched to existing survey roots.
   The winter image locates canopy groups; it does not identify individual species. */
(function(Y){
'use strict';
const profiles=[
 {id:850218,type:'cypress',variant:2,radius:.2633188877511313},
 {id:850219,type:'pine',variant:3,radius:.48957276970281655}
];
const byId=new Map(profiles.map(profile=>[profile.id,profile]));
const parts=new Map();
for(const part of ['wood','shade','light']){
 parts.set('tree46-spreading-4-'+part,null);
 for(const profile of profiles)parts.set('tree46-'+profile.type+'-'+profile.variant+'-'+part,profile);
}
let roots=new Map();
function configure(trees){
 roots=new Map(trees.filter(tree=>byId.has(tree.id)).map(tree=>[tree.id,tree]));
}
function describe(tree){
 const profile=byId.get(tree.id);
 if(!profile)return tree;
 return {...tree,type:profile.type,crownRadius:tree.height*profile.radius,
  basis:'校方记载四斋间有松柏，备斋门前亦有落叶古槐。冬季影像中均斋与备斋间的两处常绿冠群沿用原有树位与高度，单株树种为形态拟合。'};
}
function fit(key,rows,spatial,geometry){
 if(!parts.has(key)||!roots.size)return null;
 const profile=parts.get(key);
 if(!profile){
  const kept=[];
  for(let offset=0;offset<rows.length;offset+=28)if(!roots.has(rows[offset+21]))kept.push(offset);
  if(kept.length*28===rows.length)return null;
  const data=new Float32Array(kept.length*28),bounds=new Float32Array(kept.length*5);
  kept.forEach((offset,index)=>{
   data.set(rows.subarray(offset,offset+28),index*28);
   const b=offset/28*5;bounds.set(spatial.subarray(b,b+5),index*5);
  });
  return {data,spatial:bounds,count:kept.length};
 }
 const tree=roots.get(profile.id);
 if(!tree||!rows.length)return null;
 for(let offset=0;offset<rows.length;offset+=28)if(rows[offset+21]===tree.id)return null;
 // The destination bucket owns the native foliage/wood material and both LODs.
 // Clone its attributes and place the new row at the original catalogue root.
 const row=new Float32Array(rows.subarray(0,28)),[x,z]=tree.point,h=tree.height;
 const yaw=Y.M.rng(Y.Trees46.seedOf(tree.id))()*Math.PI*2;
 row.set(Y.M.transform([x,Y.Landscape42.elevation(x,z),z],[h,h,h],yaw));row[21]=tree.id;
 const data=new Float32Array(rows.length+28),bounds=new Float32Array(spatial.length+5);
 data.set(rows);data.set(row,rows.length);bounds.set(spatial);
 bounds.set(Y.Visibility.prepare(row,geometry),spatial.length);
 return {data,spatial:bounds,count:data.length/28};
}
Y.ZhaiCourtyardTrees={configure,fit,describe};
})(YY);
