// The Changchun pedestrian overpass across Yiheyuan Road. The 2026 winter
// aerial fixes the plan. Roadside panoramas (2023) and the campus-side ramp
// (2013) show a pale box girder, cylindrical piers and open metal railings.
(function(Y){
'use strict';
const source='way/128753717',prefix='changchun-footbridge-',deckKey=prefix+'deck';
const teachingLink='way/628032102';
const half=1.78, edgeOffset=half-.075;
const distance=(a,b)=>Math.hypot(b[0]-a[0],b[1]-a[1]);
const mix=(a,b,t)=>a+(b-a)*t;
const point=(a,b,t)=>a.map((v,i)=>mix(v,b[i],t));
let plan;
function alignment(){
 if(plan)return plan;
 const foot=Y.CAMPUS.features.find(f=>f.properties.id===source&&f.properties.tags?.bridge==='yes');
 if(!foot)return null;
 const points=foot.geometry.coordinates,s=[0],normals=[];
 for(let i=1;i<points.length;i++){
  const a=points[i-1],b=points[i],n=distance(a,b);
  s.push(s[i-1]+n);normals.push([-(b[1]-a[1])/n,(b[0]-a[0])/n]);
 }
 const stations=points.map(([x,z],i)=>{
  const a=normals[Math.max(0,i-1)],b=normals[Math.min(i,normals.length-1)],d=1+a[0]*b[0]+a[1]*b[1];
  return {x,z,s:s[i],nx:(a[0]+b[0])/d,nz:(a[1]+b[1])/d};
 });
 plan={foot,stations,s};return plan;
}
function near(x,z){return x>=-501&&x<=-415&&z>=200&&z<=273;}
// Only a route on this mapped way can start on the upper storey. A fresh
// free walk at the same X/Z keeps its ordinary street-level support.
function enterDeck(walker,point,terrain){
 const floor=terrain?.walkFloor(...point,true);
 if(!Number.isFinite(floor))return false;
 const previous=walker.position,support=walker.supportPoint,height=walker.supportY;
 walker.position=walker.supportPoint=point;walker.supportY=floor;
 if(walker.allowed(point)&&walker.canStand(point,floor))return true;
 walker.position=previous;walker.supportPoint=support;walker.supportY=height;
 return false;
}
function range(terrain){
 const {stations,s}=alignment(),w=stations[0],e=stations.at(-1);
 const toe=p=>terrain.ground(p.x,p.z)+.12;
 const west=toe(w),east=toe(e),deck=terrain.ground(-466,255)+5.85;
 // At a tight bend the inner edge is much shorter than the centerline.
 // Apportion the descent by this usable run, keeping turning bays nearly level.
 const descent=[0];
 for(let i=3;i<stations.length-1;i++){
  const run=Math.min(...[-half,half].map(u=>{
   const a=coordinate(stations[i],u,0),b=coordinate(stations[i+1],u,0);
   return Math.hypot(b[0]-a[0],b[2]-a[2]);
  }));
  descent.push(descent.at(-1)+run);
 }
 const levels=stations.map((q,i)=>i===0?west:i<=3?deck:mix(deck,east,descent[i-3]/descent.at(-1)));
 return at=>{
  const j=s.findIndex((end,i)=>i>0&&end>=at);
  return j<0?east:mix(levels[j-1],levels[j],(at-s[j-1])/(s[j]-s[j-1]));
 };
}
function station(i,t){
 const q=alignment().stations,a=q[i],b=q[i+1];
 return {x:mix(a.x,b.x,t),z:mix(a.z,b.z,t),s:mix(a.s,b.s,t),nx:mix(a.nx,b.nx,t),nz:mix(a.nz,b.nz,t)};
}
function coordinate(q,u,y){return [q.x+u*q.nx,y,q.z+u*q.nz];}
function emit(engine,terrain){
 const {stations,s}=alignment(),level=range(terrain),G=Y.Geo;
 const top=new G.Geometry(),shell=new G.Geometry(),rails=new G.Geometry(),cube=G.box(),cyl=G.cylinder(16);
 const add=(key,g,m,color)=>engine.add(prefix+key,g,m,color,[10,42,0,0]);
 const identity=Y.M.identity();
 function bar(a,b,width,depth){
  const len=Math.hypot(b[0]-a[0],b[2]-a[2]),nx=-(b[2]-a[2])/len*width/2,nz=(b[0]-a[0])/len*width/2;
  const corner=(p,side,up)=>[p[0]+side*nx,p[1]+up*depth/2,p[2]+side*nz];
  const A=corner(a,-1,1),B=corner(b,-1,1),C=corner(b,1,1),D=corner(a,1,1);
  const E=corner(a,-1,-1),F=corner(b,-1,-1),H=corner(b,1,-1),I=corner(a,1,-1);
  rails.quad(D,C,B,A);rails.quad(E,F,H,I);rails.quad(A,B,F,E);rails.quad(C,D,I,H);
 }
 function section(q){
  const y=level(q.s),depth=Math.min(.72,.14+.09*Math.min(q.s,s.at(-1)-q.s));
  return [[-half,y],[-half,y-.12],[-half+.18,y-.16],[-1.17,y-depth],[1.17,y-depth],[half-.18,y-.16],[half,y-.12],[half,y]].map(([u,h])=>coordinate(q,u,h));
 }
 function column(q){
  const y=level(q.s)-.70,ground=terrain.ground(q.x,q.z);
  function round(key,r,bottom,h,color){
   const m=[r,0,0,0,0,h,0,0,0,0,r,0,q.x,bottom,q.z,1];
   add(key,cyl,m,color);
  }
  round('piers',.46,ground-.10,y-ground-.30,'#bfc2bf');
  const cap=G.cylinder(16,1.64);
  add('capitals',cap,[.46,0,0,0,0,.43,0,0,0,0,.46,0,q.x,y-.40,q.z,1],'#b3b6b2');
 }
 for(let i=0;i<stations.length-1;i++){
  const a=stations[i],b=stations[i+1],A=section(a),B=section(b);
  // The selected route uses the same two central triangles, including
  // their diagonal through each turning bay.
  const strips=[-half,-.9,.9,half];
  for(let j=1;j<strips.length;j++){
   const l=strips[j-1],r=strips[j];
   top.quad(coordinate(a,l,level(a.s)),coordinate(a,r,level(a.s)),coordinate(b,r,level(b.s)),coordinate(b,l,level(b.s)));
  }
  for(let j=0;j<7;j++)shell.quad(A[j],B[j],B[j+1],A[j+1]);
  for(const side of [-1,1]){
   const a0=coordinate(a,side*edgeOffset,level(a.s)),b0=coordinate(b,side*edgeOffset,level(b.s));
   for(const [h,w] of [[1.10,.066],[.48,.035],[.12,.038]]){
    bar([a0[0],a0[1]+h,a0[2]],[b0[0],b0[1]+h,b0[2]],w,w);
   }
   const count=Math.max(1,Math.round(distance([a0[0],a0[2]],[b0[0],b0[2]])/.19));
   for(let j=0;j<count+(i===stations.length-2?1:0);j++){
    const p=point(a0,b0,j/count),w=j%9===0?.052:.026;
    add('pickets',cube,[w,0,0,0,0,1.09,0,0,0,0,w,0,p[0],p[1]+.545,p[2],1],'#c1c4c2');
   }
  }
 }
 // The two carriageway columns and the west turn stand in roadside strips.
 // Secondary supports are fitted to the long ramp and the east return.
 for(const [i,t] of [[0,.53],[1,.5],[2,.19],[2,.53],[3,.48],[4,.63],[7,.55]])
  column(station(i,t));
 add('deck',top,identity,'#aeaaa1');add('girder',shell,identity,'#a5a8a5');add('rails',rails,identity,'#c7cac7');
}
// Keep the source edge IDs used by highlights. A street under the main span
// has independent links; only the campus ramp toe meets its street at grade.
function splitLevels(graph,deckSource=source,mapOnly=false){
 const deckEdges=graph.edges.filter(e=>e.source===deckSource);
 if(!deckEdges.length)return graph;
 const nodes=graph.nodes.slice(),edges=graph.edges.slice(),moved=new Map();
 for(const e of deckEdges)for(const id of [e.a,e.b]){
  if(moved.has(id))continue;
  const node=nodes[id],upper=node.links.filter(l=>edges[l.edge].source===deckSource);
  if(upper.length!==2||upper.length===node.links.length)continue;
  moved.set(id,nodes.length);nodes.push({...node,id:nodes.length,links:upper});
  nodes[id]={...node,links:node.links.filter(l=>edges[l.edge].source!==deckSource)};
 }
 if(!moved.size&&(!mapOnly||deckEdges.every(e=>e.mapOnly)))return graph;
 for(const e of deckEdges){
  const a=moved.get(e.a)??e.a,b=moved.get(e.b)??e.b;
  if(a===e.a&&b===e.b&&!mapOnly)continue;
  edges[e.id]=mapOnly?{...e,a,b,mapOnly:true}:{...e,a,b};
  for(const [id,to] of [[a,b],[b,a]])nodes[id]={...nodes[id],links:nodes[id].links.map(l=>l.edge===e.id?{...l,to}:l)};
  if(mapOnly)for(const id of [a,b]){
   if(nodes[id].links.every(l=>edges[l.edge].source===deckSource))nodes[id]={...nodes[id],mapOnly:true};
  }
 }
 return {...graph,nodes,edges};
}
function removeSourceRibbon(src){
 const matches=new Map();
 for(const foot of Y.CAMPUS.features){
  if(foot.properties.id!==source&&foot.properties.id!==teachingLink)continue;
  const expected=Float32Array.from(Y.Geo.ribbon(foot.geometry.coordinates,foot.properties.width,.12).v);
  for(let j=0;j<expected.length;j+=24){
   const tri=expected.subarray(j,j+24),key=tri[0];
   if(!matches.has(key))matches.set(key,[]);
   matches.get(key).push(tri);
  }
 }
 const chunks=[];let from=0;
 for(let i=0;i<src.length;i+=24){
  const match=matches.get(src[i])?.some(tri=>[0,2,8,10,16,18].every(k=>tri[k]===src[i+k]));
  if(match){chunks.push(src.subarray(from,i));from=i+24;}
 }
 if(!from)return src;
 chunks.push(src.subarray(from));const out=new Float32Array(chunks.reduce((n,c)=>n+c.length,0));let p=0;
 for(const chunk of chunks){out.set(chunk,p);p+=chunk.length;}
 return out;
}
function guides(graph,terrain){
 const result={},model=alignment();if(!model)return result;
 const {stations}=model,level=range(terrain);
 for(const e of graph.edges){
  if(e.source!==source)continue;
  const [a,b]=e.points;
  const i=stations.findIndex((q,j)=>{const next=stations[j+1];if(!next)return false;
   const mid=point(a,b,.5),u=[q.x,q.z],v=[next.x,next.z];return distance(u,mid)+distance(mid,v)-distance(u,v)<.00001;
  });
  if(i<0)throw Error('Missing Changchun bridge route section');
  const q=stations[i],len=stations[i+1].s-q.s;
  const ends=[a,b].map(p=>station(i,Math.min(1,distance([q.x,q.z],p)/len)));
  const [A,B]=ends.map(p=>[-.9,.9].map(side=>coordinate(p,side,level(p.s))));
  result[e.id]=[A[0],A[1],B[1],A[0],B[1],B[0]].flat();
 }
 return result;
}
// The roadside imagery places the wall west of the complete campus-side
// switchback. Tie the aerial trace back into the existing perimeter at both
// ends. The offset and its transition lengths are fitted to the winter image.
function shift(x,z){
 if(z<=223||z>=296||Math.abs(x-(-428.30+.11748*(z-251)))>.14)return 0;
 return -8.5*Math.min(1,(z-223)/19,(296-z)/20);
}
function alignBoundary(runs){
 return runs.map(run=>{
  if(!run.campus||run.style!=='rubble')return run;
  const a=shift(...run.a),c=shift(...run.c);
  return a||c?{...run,a:[run.a[0]+a,run.a[1]],c:[run.c[0]+c,run.c[1]]}:run;
 });
}
function fitBoundaryRow(key,row,i){
 const panel=key.startsWith('perimeter335-rubble-');
 if(!panel&&key!=='site-wall-coping')return false;
 const x=row[i+12],z=row[i+14],scale=panel?1.2:.5;
 const ax=row[i]*scale,az=row[i+2]*scale,a=shift(x-ax,z-az),b=shift(x+ax,z+az);
 if(!a&&!b)return false;
 row[i+12]+=(a+b)/2;row[i]+=(b-a)/(2*scale);
 return true;
}
// The two one-way OSM ways run between the already drawn Yiheyuan Road
// frontage ends. The outer edges share the existing end widths exactly.
function approachStreet(add,at){
 const start=[105,-457.945],fork=[123.559,-456.355];
 const west=[start,fork,[140.159,-463.871],[173.014,-468.833],[201.361,-473.112],[263.929,-465.852],[269.403,-465.331],[280.573,-464.272],[289.689,-463.333],[295.663,-462.718],[432.002,-446.927],[504.274,-438.557],[510.215,-437.763],[517.221,-436.841],[555,-432.210]];
 const east=[start,fork,[172.792,-453.332],[180.475,-452.461],[261.775,-443.254],[267.093,-443.015],[278.408,-442.511],[287.602,-442.110],[291.765,-441.922],[505.151,-413.833],[555,-407.273]];
 const uv=([x,z])=>[z,x];
 function edges(z){
  const w=at(west,z),e=at(east,z),t=Math.max(0,Math.min(1,(z-fork[0])/28)),hw=mix(4.05,4.8,t),he=mix(4.05,5.36,t);
  const middle=(w+hw+e-he)/2;
  return [w-hw,Math.min(w+hw,middle),Math.max(e-he,middle),e+he];
 }
 function band(key,z0,z1,x0,x1,h){
  add(key,[[x0[0],z0],[x1[0],z1],[x1[1],z1],[x0[1],z0]],h,uv);
 }
 const stations=[...new Set([...west,...east].map(p=>p[0]).concat([fork[0]+28,263,296]))].sort((a,b)=>a-b);
 for(let i=1;i<stations.length;i++){
  const a=stations[i-1],b=stations[i],A=edges(a),B=edges(b);
  band('asphalt',a,b,A.slice(0,2),B.slice(0,2),.097);
  band('asphalt',a,b,A.slice(2),B.slice(2),.097);
  // The west carriageway and the east carriageway open into the
  // intersection immediately south of the span.
  if(b>263&&a<296)band('asphalt',a,b,A.slice(1,3),B.slice(1,3),.097);
  else if(B[2]>B[1]||A[2]>A[1])band('median',a,b,A.slice(1,3),B.slice(1,3),.098);
 }
 // Paint only the portion covered by the geolocated street photographs.
 for(const [line,halfWidth,crossings] of [[west,4.80,[269.403,289.689]],[east,5.36,[267.093,287.602]]]){
  for(const z of crossings){
   for(let u=-halfWidth+.38;u<halfWidth-.3;u+=.85){
    const atZ=at(line,z),angle=.11;
    const a=z-1.58-angle*u,b=z+1.58-angle*u,x0=atZ+u-.18,x1=atZ+u+.18;
    add('paint',[[x0,a],[x0,b],[x1,b],[x1,a]],.116,uv);
   }
  }
  for(let z=195;z<335;z+=7){
   if(crossings.some(c=>Math.abs(c-z-1.5)<4))continue;
   const a=at(line,z),b=at(line,z+3);
   band('paint',z,z+3,[a-.06,a+.06],[b-.06,b+.06],.116);
  }
 }
}
function isSolid(key){return ['rails','piers','capitals','girder'].some(k=>key===prefix+k);}
function collectWalls(g,rows,add){
 for(let i=0;i<rows.length;i+=28){
  const m=rows.subarray(i,i+16);
  for(let j=0;j<g.v.length;j+=24){
   const tri=[j,j+8,j+16].map(k=>Y.M.apply(m,[g.v[k],g.v[k+1],g.v[k+2],1]));
   add(tri);
  }
 }
}
Y.ChangchunFootbridge={source,teachingLink,prefix,deckKey,near,enterDeck,emit,guides,splitLevels,removeSourceRibbon,alignBoundary,fitBoundaryRow,isSolid,collectWalls,approachStreet};
})(YY);
