/* Public road arrivals on the campus side of the perimeter. Jingyuan visits
   use the fitted courtyard footways wherever the baked gate leaves admit them. */
(function(Y){'use strict';
const sites=new Map([
 // Two court-facing porches share the courtyard junction. At No.19 both
 // halves of the through footway have the same OSM way ID.
 [9,{anchor:[81.9713,598.8548],road:1153752222,spur:1153752223,along:19,kind:'porch',spurEnd:[82.748,623.7365],pitch:.34}],
 [10,{anchor:[81.9713,598.8548],road:1153752222,spur:1153752222,along:19,kind:'porch',spurEnd:[81.202,574.209],pitch:.34}],
 // The Science One west porch faces the existing cross-path. The pedestrian
 // graph uses this same junction's ID on the paving in front of the steps.
 [15,{anchor:[234.314,313.173],road:993418137,spur:993418138,kind:'porch',camera:[226.72091,313.49695],look:[236.403,310.456],pitch:.12,
  portrait:{camera:[220.52654,313.76123],look:[236.403,310.456],pitch:.08}}],
 // Science Two's south footway meets a vertex of the registered stepped
 // wing. Finish on the path, 3.44 m before the wall and facing its porch.
 [26,{anchor:[408.128,358.752],road:33457361,spur:1160812178,spurEnd:[405.711,316.382],along:39,kind:'porch',camera:[406.135,323.809],look:[404.420,316.977],pitch:.18,
  portrait:{camera:[406.9195,337.567],look:[404.420,316.977],pitch:.015}}],
 // The mapped footway terminates on the museum apron, directly below the south flight.
 [106,{anchor:[-355.852,-238.569],road:1009051991,kind:'porch',roadName:'博物馆南侧步道',
  camera:[-355.714,-231.61],look:[-357.55,-244.33],pitch:.10,
  portrait:{camera:[-355.696,-230.70],look:[-357.55,-244.33],pitch:.095}}],
 // The south end of Shaoyuan 7's forecourt is reached from the junction on
 // Shaoyuan Road. The transverse paving clears all three raised planting beds.
 [125,{anchor:[-303.081,312.185],road:240825492,kind:'porch',path:start=>{
  const portico=Y.ShaoyuanEastPortico;
  return portico?.forecourtHeight&&[start,...[[-22.3,15.15],[-22.3,4.2],[-20,3.5],[-17.75,3.5]].map(portico.world)];
 }}],
 // Linhuxuan's photographed garden path continues from the end of its OSM
 // footway and passes around the existing basin to the foot of the stairs.
 [154,{anchor:[-103.228,-19.098],road:272355335,kind:'garden'}],
 // The east door of Courtyard 1 already touches the lawn road.
 // Courtyard 4 faces west, 4.73 m in from the opposite lawn road.
 [165,{anchor:[-201.006,127.246],road:272360501,spur:1192032411,along:0,kind:'gate',camera:[-199.22,130.05],look:[-201.890704,127.258409],pitch:.25}],
 [166,{anchor:[-199.512,179.687],road:272360501,spur:1192032412,along:1.35,kind:'gate',camera:[-198.05,180.76],look:[-202.9625,180.7607],pitch:.17}],
 [167,{anchor:[-197.958,233.916],road:272360501,spur:1192032413,along:.85,kind:'gate',camera:[-196.38,232.48],look:[-200.442,232.422],pitch:.23,portrait:{camera:[-196.4,223],look:[-200.442,232.3],pitch:.105}}],
 [168,{anchor:[-129.669,231.94],road:272360502,spur:1192032414,along:3.10,kind:'gate',camera:[-131.12,231.94],look:[-124.941,231.910],pitch:.17,portrait:{camera:[-130.00,226.1],look:[-124.941,231.910],pitch:.13}}],
 [169,{anchor:[-130.958,178.899],road:272360502,spur:1192032415,along:3.4,kind:'gate',look:[-125.837,178.899],pitch:.23}],
 [170,{anchor:[-132.265,124.892],road:272360502,spur:1192032416,along:3.6,kind:'gate',camera:[-132.428,126.502],look:[-126.7305,126.4015],pitch:.16}],
 // The south footway of the old Biology Building reaches its columned porch.
 [188,{anchor:[144.802,107.359],road:272366717,spur:1159305383,spurEnd:[143.905,83.143],along:22.95,kind:'porch',camera:[144.519,99.715],look:[142.814,87.029],pitch:.24,portrait:{camera:[144.740,105.685],look:[142.814,87.029],pitch:.17}}],
 // The north side of the Philosophy forecourt path ends at a footprint
 // vertex, offset from the photographed west porch. This footway surface
 // is 0.12 m above its terrain datum; keep the guide 0.025 m above it.
 [294,{anchor:[137.184,-357.253],road:1151417005,spur:1075644752,spurEnd:[170.261,-361.117],along:28.7,kind:'road',roadName:'哲学门西侧院道',
  camera:[155.0624,-359.3415],look:[170.8627,-354.3575],pitch:.13,
  portrait:{camera:[149.1029,-358.6454],look:[170.8627,-354.3575],pitch:.11}}],
 // Humanities Building 6: the west courtyard footway ends on the OSM
 // footprint. Stop on its straight centre line, 1.83 m before the wall.
 [296,{anchor:[119.172,-459.017],road:1151417002,spur:1151417003,spurEnd:[155.332,-464.058],along:34.68,kind:'porch',look:[152.649,-459.707],pitch:.16}],
 // These five centres snap to the municipal greenway outside the north wall.
 // Surveyed doors are unavailable, so finish at actual inside road nodes.
 [270,{anchor:[153.283,-663.198],road:1165052003,kind:'road',look:[135,-677],pitch:.15}],
 [283,{anchor:[71.645,-640.525],road:1101010418,kind:'road',look:[64,-653],pitch:.14}],
 [393,{anchor:[-166.537,-488.807],road:1101010417,kind:'road',look:[-185.089,-503.535],pitch:.035}],
 [394,{anchor:[-113.92,-596.055],road:1075644743,kind:'road',look:[-103,-609],pitch:.10}],
 [404,{anchor:[-195.199,-457.018],road:1101010417,kind:'road',look:[-209,-471],pitch:.12}]
]);
const cached=new WeakMap();
function station(graph,id){
 const site=sites.get(id);if(!site||!graph)return null;
 let group=cached.get(graph);if(!group){group=new Map();cached.set(graph,group);}
 if(group.has(id))return group.get(id);
 const n=Y.Network.nearest(graph,site.anchor);
 if(!n||Math.hypot(n.p[0]-site.anchor[0],n.p[1]-site.anchor[1])>.2)return null;
 const linkFor=(source,tip)=>n.links.find(link=>{
  if(graph.edges[link.edge].source!=='way/'+source)return false;
  const p=graph.nodes[link.to].p;
  return !tip||Math.hypot(p[0]-tip[0],p[1]-tip[1])<.2;
 });
 const road=linkFor(site.road),spur=site.spur&&linkFor(site.spur,site.spurEnd);
 if(!road||(site.spur&&!spur))return null;
 const edge=graph.edges[road.edge],name=site.roadName||(edge.name&&edge.name!=='校园道路'?edge.name:'校内步道');
 let end=n.p;
 if(site.along){
  const toward=graph.nodes[spur.to].p,dx=toward[0]-n.p[0],dz=toward[1]-n.p[1],length=Math.hypot(dx,dz);
  if(length<=site.along)return null;
  end=[n.p[0]+dx*site.along/length,n.p[1]+dz*site.along/length];
 }
 let approachPath=null,along=site.along||0;
 if(site.path||site.kind==='garden'){
  approachPath=site.path?site.path(n.p):Y.LinhuCourt?.visitorPath(n.p);
  if(!approachPath)return null;
  end=approachPath.at(-1);
  along=approachPath.slice(1).reduce((d,p,i)=>d+Math.hypot(p[0]-approachPath[i][0],p[1]-approachPath[i][1]),0);
 }
 const overlay=along&&graph.edges.length<=9000+id?9000+id:null;
 const result={site,node:n,spur,end,name,overlay,approachPath,along};group.set(id,result);return result;
}
const humanitiesById=new Map(Array.from(Y.WalkNetwork?.humanitiesDoors?.values()||[],s=>[s.id,s]));
function plan(campus,start,id){
 const hall=humanitiesById.get(id);
 if(hall&&campus?.network&&(campus.walkAccess||!sites.has(id))){
  const stop=hall.point(0,hall.stop),route=Y.WalkNetwork.plan(campus,start,stop);
  if(route){route.arrivalKind='porch';route.arrivalRoad='人文学苑院道';}
  return route;
 }
 const a=station(campus?.network,id);if(!a)return null;
 if(campus.walkAccess&&a.spur&&Y.WalkNetwork.jingyuanCourts?.has('way/'+a.site.spur)){
  const graph=Y.WalkNetwork.walkingGraph(campus.network),node=a.spur.to;
  const stop=graph.nodes[node].p,wall=campus.network.nodes[node].p;
  const fitted=Math.hypot(stop[0]-wall[0],stop[1]-wall[1])>.001;
  const route=fitted&&Y.WalkNetwork.plan(campus,start,stop);
  if(route&&!route.mapOnly&&route.nodeIds.at(-1)===node){
   route.arrivalKind='courtyard';route.arrivalRoad=a.name;return route;
  }
 }
 // The installed stair packet can take a visitor beyond the older courtyard
 // photo viewpoint, all the way to the landing in front of the closed door.
 const door=Y.WalkNetwork.academicDoors?.get(id);
 if(door&&campus.walkAccess){
  const route=Y.WalkNetwork.plan(campus,start,door.door),end=route?.points.at(-1);
  if(end&&!route.mapOnly&&Math.abs(Math.hypot(end[0]-door.door[0],end[1]-door.door[1])-door.stop)<.001){
   route.arrivalKind=a.site.kind;route.arrivalRoad=a.name;return route;
  }
 }
 const route=Y.WalkNetwork.plan(campus,start,a.node.p);
 if(!route||route.mapOnly)return route;
 // A visitor already at the exact junction still has the exterior spur ahead.
 // A remote origin snapped onto that node does not establish a walkable approach.
 if(!route.length&&Math.hypot(start[0]-a.node.p[0],start[1]-a.node.p[1])>.02)return route;
 // A changed access mask can make the ordinary planner select a different
 // endpoint. Never append a partial footway from that substituted location.
 if(route.nodeIds[route.nodeIds.length-1]!==a.node.id)return route;
 if(a.along){
  // nodeIds still describe complete graph edges. points additionally carries
  // the short paved approach for map drawing, sampling, and both walk modes.
  if(a.approachPath)route.points.push(...a.approachPath.slice(1).map(p=>p.slice()));
  else route.points.push(a.end.slice());
  route.length+=a.along;
  if(a.overlay!=null)route.arrivalOverlay=a.overlay;
 }
 route.arrivalKind=a.site.kind;route.arrivalRoad=a.name;
 return route;
}
function approach(campus,id,aspect=Infinity){
 const a=station(campus?.network,id);if(!a)return null;
 if(a.site.kind==='garden')return Y.LinhuCourt.approach();
 if(id===125){
  const portico=Y.ShaoyuanEastPortico;
  const {p,q,pitch}=aspect<.8?{p:portico.world([-2,21.4]),q:portico.world([3.25,3.62]),pitch:.18}:portico.approach;
  return {p:p.slice(),yaw:Math.atan2(q[0]-p[0],p[1]-q[1]),pitch};
 }
 const view=aspect<.8&&a.site.portrait||a.site;
 const p=(view.camera||(a.site.kind==='porch'?a.end:a.node.p)).slice(),q=view.look||a.site.spurEnd;
 return {p,yaw:Math.atan2(q[0]-p[0],p[1]-q[1]),pitch:view.pitch};
}
function courtyardRibbon(start,end){
 // The incoming courtyard guide is 0.32 m above the terrain datum.
 // The right-angle turn overlaps half its 1.8 m width. Keep that whole
 // corner level, then descend to the paving over the following 1.5 m.
 const [dx,dz]=[end[0]-start[0],end[1]-start[1]],length=Math.hypot(dx,dz);
 const at=d=>[start[0]+d*dx/length,start[1]+d*dz/length];
 const mesh=Y.Geo.ribbon([start,at(.91),at(2.41),end],1.8,.145);
 for(let i=0;i<mesh.v.length;i+=8){
  const along=((mesh.v[i]-start[0])*dx+(mesh.v[i+2]-start[1])*dz)/length;
  if(along<.911)mesh.v[i+1]=.32;
 }
 return mesh;
}
function pavingHeight(vertices,x,z){
 // The crossfall is interpolated by the emitted forecourt triangles.
 for(let i=0;i<vertices.length;i+=24){
  const ax=vertices[i],ay=vertices[i+1],az=vertices[i+2];
  const bx=vertices[i+8]-ax,bz=vertices[i+10]-az,cx=vertices[i+16]-ax,cz=vertices[i+18]-az;
  const det=bx*cz-bz*cx;
  if(Math.abs(det)<1e-9)continue;
  const u=((x-ax)*cz-(z-az)*cx)/det,v=(bx*(z-az)-bz*(x-ax))/det;
  if(u>=-1e-7&&v>=-1e-7&&u+v<=1.0000001)return ay+u*(vertices[i+9]-ay)+v*(vertices[i+17]-ay);
 }
 return null;
}
function shaoyuanRibbon(path,paving){
 const portico=Y.ShaoyuanEastPortico,samples=[path[0]];
 for(let j=1;j<path.length;j++){
  const a=path[j-1],b=path[j],count=Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/.45);
  for(let k=1;k<=count;k++)samples.push([a[0]+(b[0]-a[0])*k/count,a[1]+(b[1]-a[1])*k/count]);
 }
 const mesh=Y.Geo.ribbon(samples,.64,0),start=path[0],dx=path[1][0]-start[0],dz=path[1][1]-start[1],first=Math.hypot(dx,dz);
 for(let i=0;i<mesh.v.length;i+=8){
  const x=mesh.v[i],z=mesh.v[i+2],p=portico.local([x,z]);
  // The public road guide is at +.32; the forecourt guide follows the
  // crossfall to the low stone paving outside the southern ramp.
  const along=((x-start[0])*dx+(z-start[1])*dz)/first;
  const join=Math.min(1,Math.max(0,(2.41-along)/1.5));
  const floor=paving?pavingHeight(paving.v,x,z):portico.forecourtHeight(...p);
  mesh.v[i+1]=(floor??.12)+.025+.175*join;
 }
 return mesh;
}
// These stations lie on photographed entrance approaches. The named OSM way
// and centre-line coordinates identify the actual road even at a close fork.
// No path from the centre line to the door is inferred.
const classroomRoads=[
 [48,'south-door',1151227555,[29.9804,73.7700]],
 [91,'southwest-door',1159607772,[300.3154,491.6996]],
 [91,'southeast-door',1159607776,[348.3258,489.0996]],
 [90,'east-door',595592769,[361.4700,436.9392]],
 [183,'west-door',1159305373,[216.8437,184.4086]],
 [178,'west-door',272366719,[109.0387,124.3828]],
 [185,'wide-door',1169804430,[149.7439,197.8628]]
];
const classroomCache=new WeakMap();
function classroomStations(graph){
 if(classroomCache.has(graph))return classroomCache.get(graph);
 const stations=[];
 for(const [index,[id,door,way,p]] of classroomRoads.entries()){
  for(const edge of graph.edges){
   if(edge.source!=='way/'+way||edge.points.length!==2)continue;
   // Every audited leg is a straight segment between distinct mapped nodes.
   // Recheck the published geometry so a later remap falls back to junctions.
   const [a,b]=edge.points,dx=b[0]-a[0],dz=b[1]-a[1],length=Math.hypot(dx,dz);
   if(length<.02||Math.abs(length-edge.length)>.005)continue;
   const t=((p[0]-a[0])*dx+(p[1]-a[1])*dz)/(length*length);
   if(t<=0||t>=1)continue;
   const end=[a[0]+dx*t,a[1]+dz*t];
   if(Math.hypot(end[0]-p[0],end[1]-p[1])>.005)continue;
   const halves=[{node:edge.a,p:a,d:t*length,block:1},{node:edge.b,p:b,d:(1-t)*length,block:2}];
   for(const [side,h] of halves.entries())h.overlay=9700+2*index+side;
   if(graph.edges.length>9700)continue;
   stations.push({id,door,end,edge:edge.id,halves});break;
  }
 }
 classroomCache.set(graph,stations);return stations;
}
function planClassroom(campus,start,target,id,door){
 const base=Y.WalkNetwork.plan(campus,start,target);
 if(!base||base.mapOnly||!campus.walkAccess||Math.hypot(start[0]-target[0],start[1]-target[1])<.001)return base;
 const graph=Y.WalkNetwork.walkingGraph(campus.network);
 const stop=classroomStations(graph).find(s=>s.id===id&&(!door||s.door===door));
 if(!stop||Math.hypot(stop.end[0]-target[0],stop.end[1]-target[1])>1)return base;
 const mask=campus.walkAccess.find(code=>(code>>>2)===stop.edge)||0;
 let best;
 for(const h of stop.halves){
  if(mask&h.block)continue;
  const r=base.nodeIds.at(-1)===h.node?base:Y.WalkNetwork.plan(campus,start,h.p);
  if(!r||r.mapOnly||r.nodeIds.at(-1)!==h.node)continue;
  // A path through the station and back from the other end adds a false
  // return. The alternative entry is evaluated with its own directed flag.
  const previous=r.nodeIds.at(-2);
  if(previous!==undefined&&graph.nodes[h.node].links.some(l=>l.to===previous&&l.edge===stop.edge))continue;
  if(!best||r.length+h.d<best.length)best={r,h,length:r.length+h.d};
 }
 if(!best)return base;
 // Complete road edges remain represented by nodeIds, with an independent
 // last ribbon for this half. The same exact point drives playback and the map.
 const ids=best.r.nodeIds,points=[graph.nodes[ids[0]].p.slice()];
 let length=0;
 function append(p){
  const last=points.at(-1),d=Math.hypot(p[0]-last[0],p[1]-last[1]);
  if(d>1e-7){points.push(p.slice());length+=d;}
 }
 for(const [i,edgeId] of Y.Network.pathEdges(graph,ids).entries()){
  const edge=graph.edges[edgeId],line=edge.a===ids[i]?edge.points:edge.points.slice().reverse();
  for(let j=1;j<line.length;j++)append(line[j]);
 }
 append(stop.end);
 return {...best.r,points,length,arrivalOverlay:best.h.overlay};
}
function emitClassroomRoads(engine,graph){
 for(const stop of classroomStations(graph))for(const h of stop.halves){
  const surface=Y.Landscape42.warp(Y.Geo.ribbon([h.p,stop.end],1.8,.32));
  engine.add('route-'+h.overlay,surface,Y.M.identity(),'#3a9a7d',[17,950000+h.overlay,0,0]);
 }
}
function emit(engine,graph,shaoyuanPaving){
 if(!graph)return;
 Y.NongyuanNorthArrival?.emit(engine,graph);
 emitClassroomRoads(engine,graph);
 for(const [id,site] of sites){
  if(!site.along&&!site.path&&site.kind!=='garden')continue;
  const a=station(graph,id);if(a?.overlay==null)continue;
  let surface;
  if(id===125)surface=shaoyuanRibbon(a.approachPath,shaoyuanPaving);
  else if(site.kind==='garden')surface=Y.Geo.ribbon(a.approachPath,.64,0);
  else if(id===168||id===294)surface=courtyardRibbon(a.node.p,a.end);
  else if(id===188&&Y.OldBiologyEntry)surface=Y.OldBiologyEntry.routeRibbon(a.node.p,a.end);
  else surface=Y.Geo.ribbon([a.node.p,a.end],1.8,.32);
  const ribbon=site.kind==='garden'?surface:Y.Landscape42.warp(surface);
  engine.add('route-'+a.overlay,ribbon,Y.M.identity(),'#3a9a7d',[17,950000+a.overlay,0,0]);
 }
}
Y.CampusArrivals={has:id=>sites.has(id)||humanitiesById.has(id),kind:id=>sites.get(id)?.kind||(humanitiesById.has(id)?'porch':undefined),plan,planClassroom,approach,emit};
})(YY);
