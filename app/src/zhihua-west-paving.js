/* Zhihua west entrance. The completion photographs show grey flagstones up to
 * both flights. The January 2026 orthophoto shows two openings beside the
 * central roadside planting. Retain the mapped outline of way/1091239428 in it. */
(function(Y){
'use strict';
const key='site-walk-zhihua-west-paving',half=29.55/2,toe=6.365;
// Same retained frame as the entrance slab, stairs and columns of Zhihua187Details.
const r=.0467-Math.PI/2,c=Math.cos(r),s=Math.sin(r),origin=[130.679750447,381.894707672];
const world=(u,v)=>[origin[0]+c*u+s*v,origin[1]-s*u+c*v];
const local=(x,z)=>[c*(x-origin[0])-s*(z-origin[1]),s*(x-origin[0])+c*(z-origin[1])];
const runs=[[-half,-8.8,true],[-8.8,6.5,false],[6.5,half,true]],treeEdge=19.15;
// The ground skins rise above the building datum near the bottom riser. Cut
// the bedding through the toe and back to the level entrance platform.
const ring=[[-half,4.395],[half,4.395],[half,14],[-half,14]].map(q=>world(...q));
const cut={cutPolygons:[ring],bounds:[Math.min(...ring.map(p=>p[0])),Math.min(...ring.map(p=>p[1])),
 Math.max(...ring.map(p=>p[0])),Math.max(...ring.map(p=>p[1]))]};
function curb(){
 const road=Y.CAMPUS.features.find(f=>f.properties.pickId===31),v=Y.Geo.ribbon(road.geometry.coordinates,road.properties.width,.12).v;
 // The corrected road runs northward. Its first ribbon edge is its east curb.
 const i=road.geometry.coordinates.findIndex(p=>Math.abs(p[1]-375.596)<.001);
 if(i<1)throw Error('Review Wusi Road at the Zhihua forecourt');
 return [48*i,48*(i-1),48*(i+1)].map(k=>local(v[k],v[k+2]));
}
function shape(){
 const g=new Y.Geo.Geometry(),edge=curb();
 function roadV(u){const [a,b]=u<edge[0][0]?[edge[0],edge[2]]:[edge[0],edge[1]];
  return a[1]+(u-a[0])*(b[1]-a[1])/(b[0]-a[0]);}
 function point(u,v,y){const [x,z]=world(u,v);return [x,y,z];}
 function face(a,b,c,d){const uv=[a,b,c,d].map(([u,v])=>[u*.75,v*.50]);
  const p=[a,b,c,d].map(q=>point(...q));g.tri(p[0],p[1],p[2],uv.slice(0,3));g.tri(p[0],p[2],p[3],[uv[0],uv[2],uv[3]]);}
 // Stop the building-side edge exactly at the step and planter faces. The
 // two orthophoto openings run out to the native 5.5 m carriageway ribbon.
 for(const [lo,hi,opening] of runs){
  const rows=[lo,...(edge[0][0]>lo&&edge[0][0]<hi?[edge[0][0]]:[]),hi];
  for(let i=1;i<rows.length;i++){
   const a=rows[i-1],b=rows[i],depths=[()=>toe,()=>10,()=>14,()=>treeEdge];if(opening)depths.push(roadV);
   for(let j=1;j<depths.length;j++){
    const near=depths[j-1],far=depths[j];
    face([a,near(a),.12],[a,far(a),.12],[b,far(b),.12],[b,near(b),.12]);
    if(a===-half)face([a,near(a),-.20],[a,far(a),-.20],[a,far(a),.12],[a,near(a),.12]);
    if(b===half)face([b,far(b),-.20],[b,near(b),-.20],[b,near(b),.12],[b,far(b),.12]);
   }
   if(!opening)face([a,treeEdge,-.20],[b,treeEdge,-.20],[b,treeEdge,.12],[a,treeEdge,.12]);
  }
  if(opening){const u=hi<0?hi:lo,ends=hi<0?[roadV(u),treeEdge]:[treeEdge,roadV(u)];
   face([u,ends[0],-.20],[u,ends[1],-.20],[u,ends[1],.12],[u,ends[0],.12]);}
 }
 return g;
}
function grade(surface,terrain,anchor){
 const v=surface.v;
 for(let i=0;i<v.length;i+=24){
  const p=[];
  for(let j=i;j<i+24;j+=8){const x=v[j],z=v[j+2],d=local(x,z)[1];
   // The last eight metres meet the roadway and tree band on the native TIN.
   const soil=terrain(x,z),road=soil+.12,weight=Math.max(0,Math.min(1,(14-d)/(14-toe)));
   const top=road+weight*(anchor-road),side=Math.max(0,Math.min(1,(road-v[j+1])/.32));
   v[j+1]=top+side*(soil+.02-top);p.push([x,v[j+1],z]);}
  const normal=Y.M.norm(Y.M.cross(Y.M.sub(p[1],p[0]),Y.M.sub(p[2],p[0])));
  for(let j=i;j<i+24;j+=8)v.set(normal,j+3);
 }
 return surface;
}
function emit(engine){engine.add(key,shape(),Y.M.identity(),'#bcbab6',[55,187,0,0]);}
Y.ZhihuaWestPaving={key,world,local,cut,grade,emit};
})(YY);
