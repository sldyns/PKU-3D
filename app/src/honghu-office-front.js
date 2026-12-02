// The October and March lake photographs distinguish the two east elevations
// of the archaeology office. Dimensions are fits to the mapped footprint.
(function (Y) {
 'use strict';
 const sill = 1.10, eave = 7.75;
 function emit(builder, feature) {
  const ring = feature.geometry.coordinates[0];
  const cube = builder.geo('box', Y.Geo.box);
  function face(name, start, end, bays, main) {
   const dx = end[0] - start[0], dz = end[1] - start[1];
   const length = Math.hypot(dx, dz);
   const key = '105-east-' + name + '-observed';
   const openings = [];
   for (let i = 0; i < bays; i++) {
    const x = (i + .5) * length / bays;
    if (main && i === 0) {
     openings.push({x, w: 3.98, lo: .12, hi: 3.38, door: true});
     // The October photograph shows the dark upper bay but its southern
     // jamb is occluded. Fit its extent to the adjacent window dimensions.
     openings.push({x, w: 1.76, lo: 4.65, hi: 6.82, upperDoorBay: true});
     continue;
    }
    const w = !main && i === 1 ? 1.12 : 1.76;
    openings.push({x,w,lo:sill,hi:3.12}, {x,w,lo:4.65,hi:6.82});
   }
   builder.local(start[0], 0, start[1], -Math.atan2(dz, dx), () => {
    function box(x,y,z,w,h,d,colour,material,leaf=false) {
     const suffix = leaf ? '-105-closed-red-leaves-box' : '-box';
     builder.mesh(key + suffix,cube,x,y,z,w,h,d,colour,material);
    }
    const levels = [...new Set([0,sill,eave,...openings.flatMap(o => [o.lo,o.hi])])].sort((a,b) => a-b);
    for (let i = 1; i < levels.length; i++) {
     const lo = levels[i-1], hi = levels[i];
     const wall = (left,right) => {
      if (right > left) box((left+right)/2,(lo+hi)/2,-.17,right-left,hi-lo,.34,hi <= sill ? '#a5a69d' : '#e4e2d8',24);
     };
     let left = 0;
     for (const o of openings) {
      if (o.lo > lo || o.hi < hi) continue;
      wall(left,o.x-o.w/2);
      left = o.x+o.w/2;
     }
     wall(left,length);
    }
    for (const {x,w,lo,hi,door,upperDoorBay} of openings) {
     const h = hi-lo, mid = (lo+hi)/2;
     if (door) {
      box(x,mid,-.28,w,h,.07,'#453b34',6);
      for (const side of [-1,1]) {
       box(x+side*(w/2-.07),mid,-.055,.14,h,.25,'#56483c',6);
       box(x+side*w/4,mid,-.22,w/2-.14,h-.22,.04,'#514337',6);
      }
      box(x,hi-.085,-.055,w,.17,.25,'#514337',6);
      box(x,lo+.025,-.11,w,.05,.38,'#aaa99f',24);
     } else if (upperDoorBay) {
      box(x,mid,-.13,w,h,.07,'#59403b',6);
      box(x,lo-.045,.025,w+.16,.09,.24,'#c0bfb4',24);
     } else {
      box(x,mid,-.15,w,h,.04,'#473e33',6);
      for (const side of [-1,1]) {
       box(x+side*w/4,mid,-.106,w/2-.06,h-.10,.038,'#963f32',6,true);
       box(x+side*w/2,mid,-.01,.065,h+.06,.14,'#784334',6);
      }
      box(x,mid,-.073,.052,h-.06,.042,'#784034',6);
      for (const y of [lo+.20,mid,hi-.18]) {
       box(x,y,-.074,w-.10,.036,.036,'#834335',6);
      }
      for (const y of [lo,hi]) box(x,y,-.01,w+.065,.065,.14,'#784334',6);
      box(x,lo-.045,.025,w+.16,.09,.24,'#c0bfb4',24);
     }
    }
    box(length/2,eave-.23,.10,length,.38,.40,'#3c6558',6);
    for (let x=.60; x<length; x+=2.4) box(x,eave-.23,.305,.45,.13,.024,'#bcb69c',9);
   });
  }
  face('main',ring[4],ring[3],6,true);
  face('transverse',ring[6],ring[5],3,false);
 }
 // Continue the sill-height grey base across the short return between the
 // two wings. Keep its original fitted windows, wall geometry and row order.
 const returnKey = '105-face-4-fitted-box';
 function fitReturnWall(source, feature) {
  const ring = feature.geometry.coordinates[0];
  const span = Math.hypot(ring[4][0]-ring[5][0],ring[4][1]-ring[5][1]);
  const near = (a,b) => Math.abs(a-b) < .0001;
  const panels = [], mouldings = [];
  for (let i=0; i<source.length; i+=28) {
   if (source[i+21] !== 337 || source[i+20] !== 24 || !near(Math.hypot(source[i],source[i+2]),span)) continue;
   const y=source[i+13], h=source[i+5], depth=Math.hypot(source[i+8],source[i+10]);
   if (near(depth,.34) && ((near(y,.25) && near(h,.50)) || (near(y,.80) && near(h,.60)))) panels.push(i);
   if (near(y,.50) && near(h,.085) && near(depth,.11)) mouldings.push(i);
  }
  const grey=Float32Array.from(Y.M.color('#a5a69d'));
  if (panels.length===2 && !mouldings.length && panels.every(i=>grey.every((v,k)=>Math.fround(source[i+16+k])===v))) return source;
  if (panels.length!==2 || mouldings.length!==1) throw Error('Unrecognized Red Lake return wall');
  const rows=new Float32Array(source);
  for (const i of panels) rows.set(grey,i+16);
  rows.copyWithin(mouldings[0],mouldings[0]+28);
  return rows.subarray(0,rows.length-28);
 }
 Y.HonghuOfficeFront = {emit,returnKey,fitReturnWall};
})(YY);
