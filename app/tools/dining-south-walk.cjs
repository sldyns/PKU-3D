'use strict';

// Use the original graded instance transforms and complete visible triangles.
// Only the stair slabs, landings, handrails and closed doors affect walking.
const owners=new Map([
 ['yiyuan46-lower-tread',46],['yiyuan46-porch-guards',46],['yiyuan46-platform-box',46],['yiyuan46-threshold-box',46],
 ...['door-glass','fixed-glass','door-lower-panel','fixed-lower-panel','central-stone','stone-pier'].map(part=>['yiyuan46-'+part+'-box',46]),
 ['xuewu128-focus-door-pier',128], ['035-east-main-035-entrance-box',128],['035-east-main-035-entrance-035-threshold-box',128],
 ['053-face-1-053-east-canopy-user-confirmed-box',179],['053-face-1-053-east-canopy-user-confirmed-cyl8_1',179],
 ['053-face-1-box',179],['053-face-2-box',179]
]);
function part(key,rows,i){
 const owner=owners.get(key);
 if(!owner||rows[i+21]!==owner)return null;
 if(owner===46)return key==='yiyuan46-lower-tread'||key==='yiyuan46-platform-box'||key==='yiyuan46-threshold-box'?'landing':'wall';
 const h=rows[i+5],width=Math.hypot(rows[i],rows[i+2]),depth=Math.hypot(rows[i+8],rows[i+10]);
 const close=(value,expected)=>Math.abs(value-expected)<.002;
 if(owner===128){
  if(key==='xuewu128-focus-door-pier')return 'wall';
  if(close(h,.20)&&(key.endsWith('-threshold-box')||close(depth,2.20)))return 'landing';
  return rows[i+20]===5?'wall':null;
 }
 if(key.endsWith('-cyl8_1'))return 'wall';
 if(key==='053-face-1-box'||key==='053-face-2-box')return rows[i+20]===5&&width>4?'wall':null;
 if(close(width,7.34)&&(close(depth,1.94)||close(depth,.35)))return 'stair';
 return close(width,1)&&close(h,4.34)?'wall':null;
}
module.exports={owners,part};
