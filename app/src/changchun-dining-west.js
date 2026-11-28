/* PKU's Changchunyuan film and the November 2026 view down the west lane.
 * The open footprint anchors the existing building854-v76 longitudinal frame.
 * The flat third-storey enclosure and shorter second-storey bow are distinct. */
(function(Y){
'use strict';
const start=31.4,end=49.4,back=27.68,front=30.92;
const bowStart=35.8,bowEnd=48.0,depth=1.63;
const half=(bowEnd-bowStart)/2,radius=(half*half+depth*depth)/(2*depth);
const axisLength=Math.hypot(7.507,68.641),cos=7.507/axisLength,sin=-68.641/axisLength;
const origin=[-526.617,-112.489],prefix='changchun854-west-';
const door=[40.17,43.31],slits=[[43.96,44.34],[45.94,46.27],[46.66,47.00],[47.41,47.75]];
function coordinate(u,y,v){return [origin[0]+cos*u+sin*v,y,origin[1]-sin*u+cos*v];}
function bow(u){
 const d=u-(bowStart+bowEnd)/2;
 return front+Math.sqrt(Math.max(0,radius*radius-d*d))-(radius-depth);
}
function wall(key){
 return key===prefix+'body'||key===prefix+'skirt'||key===prefix+'door'||key===prefix+'glass';
}
function emit(engine){
 const G=Y.Geo.Geometry;
 const body=new G(),skirt=new G(),doorGlass=new G(),glass=new G(),frame=new G(),sill=new G();
 const base=-.40,stoneTop=1.34,head=3.34,arcBase=4.53,arcTop=9.55,topSill=11.48,roof=14.58;
 function face(g,l,r,lo,hi,v=front,w=v){
  g.quad(coordinate(l,lo,v),coordinate(r,lo,w),coordinate(r,hi,w),coordinate(l,hi,v));
 }
 function ledge(g,l,r,lo,inner,left,right,up){
  const chain=[coordinate(l,lo,inner),coordinate(l,lo,left),coordinate(r,lo,right),coordinate(r,lo,inner)];
  g.quad(...(up?chain:chain.reverse()));
 }
 // Lower masonry, closed glazed doorway and the four narrow openings share
 // one front plane. Each opening cuts the skin, including the stone skirt.
 const apertures=[{l:door[0],r:door[1],lo:base,hi:head,door:true},
  ...slits.map(([l,r])=>({l,r,lo:1.46,hi:head}))];
 let cursor=start;
 for(const o of apertures){
  face(skirt,cursor,o.l,base,stoneTop);face(body,cursor,o.l,stoneTop,head);
  if(!o.door){face(skirt,o.l,o.r,base,stoneTop);face(body,o.l,o.r,stoneTop,o.lo);}
  const panel=o.door?doorGlass:glass;
  face(panel,o.l,o.r,o.lo,o.hi,front-.045);
  // Recesses are closed on all four edges, including at an oblique approach.
  for(const u of [o.l,o.r]){
   const a=coordinate(u,o.lo,front-.045),b=coordinate(u,o.lo,front);
   const c=coordinate(u,o.hi,front),d=coordinate(u,o.hi,front-.045);
   frame.quad(...(u===o.l?[d,c,b,a]:[a,b,c,d]));
  }
  ledge(frame,o.l,o.r,o.hi,front-.045,front,front,false);
  ledge(frame,o.l,o.r,o.lo,front-.045,front,front,true);
  for(const u of [o.l,o.r])face(frame,u-.025,u+.025,o.lo,o.hi,front+.012);
  face(frame,o.l,o.r,head-.045,head,front+.013);
  if(o.door){
   for(const t of [.25,.50,.75]){
    const u=o.l+t*(o.r-o.l);face(frame,u-.022,u+.022,.10,head,front+.01);
   }
   face(frame,o.l,o.r,2.23,2.29,front+.015);
  }
  cursor=o.r;
 }
 face(skirt,cursor,end,base,stoneTop);face(body,cursor,end,stoneTop,head);
 face(body,start,end,head,arcBase);
 face(body,start,bowStart,arcBase,arcTop);face(body,bowEnd,end,arcBase,arcTop);
 face(body,start,end,arcTop,topSill);
 // End returns meet the original west shell inside its wall line.
 for(const u of [start,end]){
  const a=coordinate(u,base,back),b=coordinate(u,base,front),c=coordinate(u,roof,front),d=coordinate(u,roof,back);
  body.quad(...(u===start?[a,b,c,d]:[d,c,b,a]));
 }
 // The upper sash follows the straight edge of the shallow, flat roof.
 face(glass,start,end,topSill,roof-.15,front-.035);
 for(let i=0;i<=8;i++){
  const u=start+(end-start)*i/8;face(frame,u-.024,u+.024,topSill,roof-.12,front+.008);
 }
 for(const y of [topSill,roof-.15])face(frame,start,end,y,y+.045,front+.012);
 face(sill,start,end,roof-.12,roof,front+.045);
 ledge(sill,start,end,roof,back,front+.045,front+.045,true);
 // The aerofilm resolves the outer edge and mullions of the bow. Two
 // short chords per bay keep its stone lip continuous in close side views.
 const bays=7,n=2*bays,baseFace=arcBase+.20,topFace=arcTop-.19;
 const point=i=>bowStart+(bowEnd-bowStart)*i/n;
 for(let i=0;i<n;i++){
  const l=point(i),r=point(i+1),vl=bow(l),vr=bow(r);
  face(glass,l,r,baseFace,topFace,vl,vr);
  for(const y of [baseFace+1.33,baseFace+2.67]){
   face(frame,l,r,y-.022,y+.022,vl+.014,vr+.014);
  }
  for(const [lo,hi] of [[arcBase,baseFace],[topFace,arcTop]]){
   face(sill,l,r,lo,hi,vl+.047,vr+.047);
  }
  ledge(sill,l,r,arcTop,front-.015,vl+.047,vr+.047,true);
  ledge(sill,l,r,arcBase,front-.015,vl+.047,vr+.047,false);
 }
 for(let i=0;i<=bays;i++){
  const u=point(2*i),l=Math.max(bowStart,u-.027),r=Math.min(bowEnd,u+.027);
  face(frame,l,r,baseFace,topFace,bow(l)+.018,bow(r)+.018);
 }
 const parts=[['body',body,'#bcb3a5',27],['skirt',skirt,'#a6a49e',24],
  ['glass',glass,'#899da0',5],['door',doorGlass,'#647477',5],
  ['frame',frame,'#737b7b',9],['sill',sill,'#b7b7b0',24]];
 for(const [name,g,col,kind] of parts)engine.add(prefix+name,g,Y.M.identity(),col,[kind,854,0,.45]);
}
Y.ChangchunDiningWest={emit,wall,coordinate,bow,door};
})(YY);
