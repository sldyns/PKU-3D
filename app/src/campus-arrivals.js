/* Public road arrivals on the campus side of the perimeter. The Jingyuan
   spur lengths stop outside the gates on their existing OSM centre lines. */
(function(Y){'use strict';
const sites=new Map([
 // Two court-facing porches share the courtyard junction. At No.19 both
 // halves of the through footway have the same OSM way ID.
 [9,{anchor:[81.9713,598.8548],road:1153752222,spur:1153752223,along:19,kind:'porch',spurEnd:[82.748,623.7365],pitch:.34}],
 [10,{anchor:[81.9713,598.8548],road:1153752222,spur:1153752222,along:19,kind:'porch',spurEnd:[81.202,574.209],pitch:.34}],
 // Science Two's south footway meets a vertex of the registered stepped
 // wing. Finish on the path, 3.44 m before the wall and facing its porch.
 [26,{anchor:[408.128,358.752],road:33457361,spur:1160812178,spurEnd:[405.711,316.382],along:39,kind:'porch',camera:[406.135,323.809],look:[404.420,316.977],pitch:.18,
  portrait:{camera:[406.9195,337.567],look:[404.420,316.977],pitch:.015}}],
 // The mapped footway terminates on the museum apron, directly below the south flight.
 [106,{anchor:[-355.852,-238.569],road:1009051991,kind:'porch',roadName:'博物馆南侧步道',
  camera:[-355.714,-231.61],look:[-357.55,-244.33],pitch:.10,
  portrait:{camera:[-355.696,-230.70],look:[-357.55,-244.33],pitch:.095}}],
 // Linhuxuan's photographed garden path continues from the end of its OSM
 // footway and passes around the existing basin to the foot of the stairs.
 [154,{anchor:[-103.228,-19.098],road:272355335,kind:'garden'}],
 // The east door of Courtyard 1 already touches the lawn road.
 // Courtyard 4 faces west, 4.73 m in from the opposite lawn road.
 [165,{anchor:[-201.006,127.246],road:272360501,spur:1192032411,along:0,kind:'gate',camera:[-199.22,130.05],look:[-201.8645,128.489],pitch:.25}],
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
 let gardenPath=null,along=site.along||0;
 if(site.kind==='garden'){
  if(!Y.LinhuCourt?.visitorPath)return null;
  gardenPath=Y.LinhuCourt.visitorPath(n.p);
  end=gardenPath.at(-1);
  along=gardenPath.slice(1).reduce((d,p,i)=>d+Math.hypot(p[0]-gardenPath[i][0],p[1]-gardenPath[i][1]),0);
 }
 const overlay=along&&graph.edges.length<=9000+id?9000+id:null;
 const result={site,node:n,end,name,overlay,gardenPath,along};group.set(id,result);return result;
}
function plan(campus,start,id){
 const a=station(campus?.network,id);if(!a)return null;
 const route=Y.WalkNetwork.plan(campus,start,a.node.p);
 if(!route||!route.length||route.mapOnly)return route;
 // A changed access mask can make the ordinary planner select a different
 // endpoint. Never append a partial footway from that substituted location.
 if(route.nodeIds[route.nodeIds.length-1]!==a.node.id)return route;
 if(a.along){
  // nodeIds still describe complete graph edges. points additionally carries
  // the short paved approach for map drawing, sampling, and both walk modes.
  if(a.gardenPath)route.points.push(...a.gardenPath.slice(1).map(p=>p.slice()));
  else route.points.push(a.end.slice());
  route.length+=a.along;
  if(a.overlay!=null)route.arrivalOverlay=a.overlay;
 }
 route.arrivalKind=a.site.kind;route.arrivalRoad=a.name;
 return route;
}
function approach(campus,id,aspect=Infinity){
 const a=station(campus?.network,id);if(!a)return null;
 if(a.gardenPath)return Y.LinhuCourt.approach();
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
function emit(engine,graph){
 if(!graph)return;
 for(const [id,site] of sites){
  if(!site.along&&site.kind!=='garden')continue;
  const a=station(graph,id);if(a?.overlay==null)continue;
  let surface;
  if(a.gardenPath)surface=Y.Geo.ribbon(a.gardenPath,.64,0);
  else if(id===168||id===294)surface=courtyardRibbon(a.node.p,a.end);
  else if(id===188&&Y.OldBiologyEntry)surface=Y.OldBiologyEntry.routeRibbon(a.node.p,a.end);
  else surface=Y.Geo.ribbon([a.node.p,a.end],1.8,.32);
  const ribbon=a.gardenPath?surface:Y.Landscape42.warp(surface);
  engine.add('route-'+a.overlay,ribbon,Y.M.identity(),'#3a9a7d',[17,950000+a.overlay,0,0]);
 }
}
Y.CampusArrivals={has:id=>sites.has(id),kind:id=>sites.get(id)?.kind,plan,approach,emit};
})(YY);
