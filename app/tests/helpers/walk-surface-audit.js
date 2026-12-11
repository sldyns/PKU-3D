// Test-only campus walking-surface & approach geometry audit helpers (not shipped in PKU-3D runtime).
const browseBridgeSources=new Set([
 'way/272351545','way/835960151','way/873446767','way/970687416',
 'way/1159153756','way/1159153759','way/1192032389',
 'way/1098805614','way/1098805615','way/1098805618','way/1101010410',
 'way/1151416998','way/1169804432','way/1192032404','way/1192032405','way/1192032408'
]);
// Each of these outdoor approaches has one public walking level. The guide
// ribbon is clipped independently and its edge can round onto another tread.
const singleLevelEntranceWays=new Set([
 'way/993418137','way/993418138','way/240825571','way/1157605791','way/1157605799',
 'way/1159607772','way/1159607773','way/1159607775','way/1159607776'
]);
const jingjiApproaches=new Set(['way/1151417000','way/1151417001']);
const shoreFloorBridges=new Set(['way/873446767','way/272351545']);
const bridgeAtShoreApproach=new Map([
 ['way/304218700','way/1098805615'],['way/240825571','way/873446767'],
 ...['way/272351544','way/272351547','way/304218701','way/1165051996'].map(way=>[way,'way/272351545']),
 ...Array.from(jingjiApproaches,way=>[way,'way/1151416998']),
 ['way/1098805619','way/1098805618'],['way/1098805620','way/1098805618']
]);
// These three public garden lanes have a single finished paving surface.
const yannanGardenLanes=new Set(['way/866277590','way/866277591','way/1153098575']);
function langrunNorthApproach(edge){
 const bridge=Y.LangrunNorthFootbridge;
 if(!bridge||(edge.source!=='way/595764205'&&edge.source!=='way/1568420010'))return false;
 // The west approach bends across two graph edges before reaching the deck.
 return edge.points.some(([x,z])=>bridge.ends.some(([u,v])=>Math.hypot(x-u,z-v)<=bridge.approachLength));
}
function browseBridgeEdge(graph,id){
 const edge=graph.edges[id];
 if(langrunNorthApproach(edge))return true;
 if(Y.BridgeGuides?.floor&&Y.BridgeGuides.has(id))return true;
 if(edge.source===Y.NewSunNorthCourt?.stairWay||edge.source==='way/1100821748')return true;
 if(Y.ChangchunFootbridge&&edge.source===Y.ChangchunFootbridge.source)return true;
 if(Y.WalkNetwork?.academicEdgeOwner?.(edge.source)||Y.WalkNetwork?.xueyiLandings?.has(edge.source))return true;
 if(yannanGardenLanes.has(edge.source)||edge.healthWalk||Y.JiayuanNorthTerrace?.walkWays.has(edge.source)||Y.CijiGate?.visitorEdge(edge)||browseBridgeSources.has(edge.source)||Y.TeachingCourtyard&&Y.TeachingCourtyard.bridgeLeg(edge)>=0)return true;
 // Beyond the last public tread this way continues through the closed facade.
 if(edge.source==='way/1157605799')return !!Y.BridgeGuides?.has(id);
 // Only the adjoining shore segment shares its bridge's raised paving.
 const bridge=bridgeAtShoreApproach.get(edge.source);
 return bridge!==undefined&&[edge.a,edge.b].some(node=>
  graph.nodes[node].links.some(link=>graph.edges[link.edge].source===bridge));
}
function browseBridgeSpans(graph,route,edgeIds){
 const spans=[];
 if(!edgeIds.some(id=>browseBridgeEdge(graph,id)))return spans;
 let station=0,next=1;
 for(let i=0;i<edgeIds.length;i++){
  const start=station,end=graph.nodes[route.nodeIds[i+1]].p;
  // Use the polyline sampled by the viewer, including bent garden footways.
  // The optional partial approach after the final graph node stays outside.
  while(next<route.points.length){
   const a=route.points[next-1],b=route.points[next++];
   station+=Math.hypot(b[0]-a[0],b[1]-a[1]);
   if(Math.hypot(b[0]-end[0],b[1]-end[1])<1e-6)break;
  }
  if(browseBridgeEdge(graph,edgeIds[i])){
   const edge=graph.edges[edgeIds[i]],court=Y.TeachingCourtyard;
   if(Y.ChangchunFootbridge&&edge.source===Y.ChangchunFootbridge.source)spans.push([start,station,'overpass']);
   else if(edge.source===Y.NewSunNorthCourt?.stairWay||Y.WalkNetwork?.academicEdgeOwner?.(edge.source)||Y.WalkNetwork?.xueyiLandings?.has(edge.source))spans.push([start,station,'entrance']);
   else if(edge.source==='way/272351545')spans.push([start,station,'west-bank-bridge']);
   else if(jingjiApproaches.has(edge.source)||edge.source==='way/1151416998')spans.push([start,station,'jingji']);
   else if(yannanGardenLanes.has(edge.source))spans.push([start,station,'entrance']);
   else if(edge.healthWalk)spans.push([start,station,'health']);
   else if(Y.CijiGate?.visitorEdge(edge))spans.push([start,station,'ciji']);
   else if(court&&court.bridgeLeg(edge)>=0)spans.push([start,station,court.owner]);
   else if((singleLevelEntranceWays.has(edge.source)||Y.JiayuanNorthTerrace?.walkWays.has(edge.source)||edge.source===Y.YingjiePlazaRoute?.entrance)&&Y.BridgeGuides?.has(edgeIds[i]))spans.push([start,station,'entrance']);
   else if(Y.BridgeGuides?.floor&&Y.BridgeGuides.has(edgeIds[i]))spans.push([start,station,'guide',edgeIds[i]]);
   else if(langrunNorthApproach(edge)||edge.source==='way/1100821748'||shoreFloorBridges.has(bridgeAtShoreApproach.get(edge.source)))spans.push([start,station,'shore']);
   else spans.push([start,station]);
  }
 }
 return spans;
}
function browseRouteFloor(route,d,[x,z]){
 const terrain=Y.CampusTerrain;
 const ground=(Y.Landscape42?.elevation(x,z)||0)+(terrain?.height(x,z)||0);
 if(route.nongyuanApproachStart!=null&&d>=route.nongyuanApproachStart){
  const floor=Y.NongyuanNorthArrival.floor(x,z,terrain);
  return floor??(walker ||= makeWalker()).surface(x,z);
 }
 // Edge lengths and accumulated route stations can round to opposite sides
 // of the same end vertex. Keep that vertex on its mapped storey.
 const span=route.browseBridgeSpans?.find(([a,b])=>d>=a-1e-8&&d<=b+1e-8);
 if(span?.[2]==='guide'){
  const floor=Y.BridgeGuides.floor(span[3],x,z);
  if(floor!=null)return floor;
  // The graph retains doubles while the last strip vertex uses Float32.
  // At a shared endpoint, sample just inside this same route and storey.
  const inset=Math.min(.001,(span[1]-span[0])/2);
  const station=Math.max(span[0]+inset,Math.min(span[1]-inset,d));
  if(station!==d){
   const p=Y.Network.sample(route.points,station).point;
   return Y.BridgeGuides.floor(span[3],...p)??ground;
  }
  return ground;
 }
 if(span?.[2]==='overpass')return terrain?.walkFloor(x,z,true)??ground;
 if(span?.[2]==='west-bank-bridge'){
  // At the shared cap use the same fitted joint as the walker's feet.
  if(Math.min(Math.abs(d-span[0]),Math.abs(d-span[1]))<=1e-8)return (walker ||= makeWalker()).surface(x,z);
  return terrain?.walkFloor(x,z)??ground+.12;
 }
 // The rounded outer corner at the south arch falls just outside the deck
 // on one side. Use the same shore paving as a visitor's feet at that point.
 if(span?.[2]==='jingji')return terrain?.walkFloor(x,z)??(walker ||= makeWalker()).surface(x,z);
 if(span?.[2]==='shore'||span?.[2]==='ciji'||span?.[2]==='health'||span?.[2]==='entrance')return (walker ||= makeWalker()).surface(x,z);
 if(terrain?.walkFloor&&span){
  const floor=(span[2]&&terrain.courtFloor?.(span[2],x,z))??terrain.walkFloor(x,z);
  // A few exact endpoints belong to the centre of the ordinary paved road
  // beyond the last deck triangle. Match the walker's road surface there.
  return Number.isFinite(floor)?floor:ground+.12;
 }
 // A grade-level itinerary runs on the finished road or plaza skin. Bound
 // the floor search to one walking step above the terrain so a roof or an
 // upper passage at the same map position cannot lift the preview camera.
 if(!route.mapOnly&&terrain?.ready){
  const support=(walker ||= makeWalker()).surface(x,z,ground+.26);
  if(Number.isFinite(support)&&support>=ground-.26)return support;
 }
 return ground;
}
function planRoute(){
 if(!campus)return;
 const from=by.get(+$('route-from').value),to=by.get(+$('route-to').value);
 if(!from||!to)return;
 const gymLanding=(from.properties.pickId===40||to.properties.pickId===40)&&Y.QiuPlazaRoutes?.landing?.(campus.network);
 const gym=to.properties.pickId===40&&(gymLanding||Y.QiuPlazaRoutes?.apron);
 const forecourt=to.properties.pickId===846&&Y.QiuPlazaRoutes?.square;
 const bridgeHead=to.properties.id==='way/1101010410'&&to.geometry.coordinates[0];
 const teachingEntry=to.properties.pickId===92&&Y.TeachingCourtyard?.entry;
 const teachingOrigin=from.properties.pickId===92&&Y.TeachingCourtyard?.entry;
 const weixiuStart=from.properties.pairedBridge&&from.properties.walkApproach?.p;
 const local=to.properties.localOrigin;
 const diningLanding=id=>id===180?bySource.get('way/1101754973')?.geometry.coordinates.at(-1):id===46?Y.YiyuanEntrance?.landing:id===179?Y.WalkNetwork?.xueyiLandings?.get('way/1159305405')?.landing:null;
 const origin=local?.id===from.properties.pickId?local.p:from.properties.routeOrigin||diningLanding(from.properties.pickId)||weixiuStart||from.properties.pickId===40&&gymLanding||teachingOrigin||Y.CijiGate?.visitorStop(from.properties.pickId)||point(from);
 const weixiuEnd=to.properties.pairedBridge&&to.properties.walkApproach?.p;
 // A routed visit ends on the public walking graph nearest the photographed approach.
 const dining=to.properties.diningCard&&to.properties.pickId!==17?diningApproaches[to.properties.pickId]:null;
 const yannanPorch=to.properties.pickId===263&&Y.WalkNetwork.yannan53Porch?.route.at(-1);
 const target=to.properties.routeApproach||yannanPorch||diningLanding(to.properties.pickId)||dining?.p||weixiuEnd||gym||forecourt||bridgeHead||teachingEntry||Y.CijiGate?.visitorStop(to.properties.pickId)||point(to);
 const arrivalId=to.properties.pickId;
 route=arrivalId===133&&Y.NongyuanNorthArrival?Y.NongyuanNorthArrival.plan(campus,origin):
  Y.CampusArrivals?.has(arrivalId)?Y.CampusArrivals.plan(campus,origin,arrivalId):
  to.properties.classroomDoors&&to.properties.routeApproach&&Y.CampusArrivals?.planClassroom?
  Y.CampusArrivals.planClassroom(campus,origin,target,arrivalId):Y.WalkNetwork.plan(campus,origin,target);
 routePlaying=false;routeDistance=0;
 const progress=$('route-progress'),play=$('route-play'),status=$('route-status');
 progress.value=0;progress.disabled=play.disabled=true;state.routeEdges=new Set();
 if(!route)status.textContent='附近的公开路段未连通。';
 else if(!route.length){route=null;status.textContent='这两个位置之间没有需要浏览的路段。';}
 else{
  const edgeIds=Y.Network.pathEdges(campus.network,route.nodeIds);
  state.routeEdges=new Set(Y.Network.routeEdges(campus.network,route));
  const crossings=browseBridgeSpans(Y.WalkNetwork.walkingGraph(campus.network),route,edgeIds);
  if(crossings.length)route.browseBridgeSpans=crossings;
  const end=route.points[route.points.length-1];
  const gap=Math.round(Math.hypot(target[0]-end[0],target[1]-end[1]));
  const centre=point(to),centreGap=Math.round(Math.hypot(centre[0]-end[0],centre[1]-end[1]));
  const fromGate=from.properties.pickId===761?'从邱门内侧出发，':'';
  const crossesPlaza=Y.QiuPlazaRoutes&&[...state.routeEdges].some(id=>campus.network.edges[id].source===Y.QiuPlazaRoutes.source);
  if(Number.isInteger(route.arrivalOverlay))state.routeEdges.add(route.arrivalOverlay);
  const road=from.properties.pairedBridge===to.properties.pickId?'沿桥面与岛上园路':crossesPlaza?'沿道路与广场铺面':'沿公开道路';
  const trackEntry=arrivalId===248&&bySource.get('way/1157605791')?.geometry.coordinates.at(-1);
  const classroomLanding=to.properties.classroomDoors?.[0]?.landingName;
  const yingjieDoor=arrivalId===184&&Y.YingjiePlazaRoute?.door;
  const atAncientBooks=arrivalId===224&&campus.network.edges[edgeIds.at(-1)]?.source==='way/1165051997';
  const arrival=atAncientBooks?'终点在古籍馆南门的石台上。':yingjieDoor&&Math.hypot(end[0]-yingjieDoor[0],end[1]-yingjieDoor[1])<.05?'终点在英杰交流中心南门的玻璃门前。':arrivalId===133&&route.nongyuanApproachStart!=null?'终点在农园一楼北门前。':arrivalId===125&&route.arrivalKind==='porch'?'终点在东门廊南侧坡脚。':arrivalId===106&&route.arrivalKind==='porch'?'终点在博物馆南阶前的石铺地。':route.arrivalKind==='garden'?'终点在竹径尽头、石盆旁的阶前。':route.arrivalKind==='porch'?'终点在门廊前。':
   route.arrivalKind==='courtyard'?'终点在院内步道尽头、正厅前。':
   route.arrivalKind==='gate'?'终点在院门外。':
   route.arrivalKind==='junction'?`终点在${route.arrivalRoad}通往院门的路口。`:
   route.arrivalKind==='road'?`终点在${route.arrivalRoad}，距地点中心约 ${centreGap} 米。`:
   arrivalId===847&&gap<1?'终点在治贝子园西门外的邱德拔路上。':
   arrivalId===1108&&gap<1?'终点在慈济寺山门护栏外。':arrivalId===1105&&gap<1?'终点在斯诺墓碑前的铺地上。':
   gym&&gymLanding&&gap<1?'终点在体育馆北侧四十级台阶上方、玻璃门前的平台。':
   trackEntry&&Math.hypot(end[0]-trackEntry[0],end[1]-trackEntry[1])<.1?'终点在五四体育场西北门内的跑道外缘。':
   teachingEntry&&gap<1?'终点在二教庭院侧入口的桥面上。':
   arrivalId===1347&&gap<1?`终点在东岸园路北端，距长屋中心约 ${centreGap} 米。`:
   weixiuEnd&&gap<1?'终点在'+to.properties.label+'外侧的园路上。':
   bridgeHead&&gap<1?'终点在朗润园东南桥的园外桥头。':
   yannanPorch&&gap<1?'终点在燕南园 53 号南廊。':
   arrivalId===180&&gap<1?'终点在松林餐厅东门前的台阶平台。':
   classroomLanding?(gap<1?`终点在${classroomLanding}。`:`终点距${classroomLanding}约 ${gap} 米。`):
   to.properties.classroomDoors&&to.properties.routeApproach?`终点距教学楼门前的步行起点约 ${gap} 米。`:
   dining?`终点距${arrivalId===190?'五乙楼北侧观察点':'食堂门前的步行起点'}约 ${gap} 米。`:
   (gym||forecourt)&&gap<1?'终点在体育馆北侧台阶前的广场。':
   `终点距${gym||forecourt?'广场入口':bridgeHead?'东南桥头':'地点中心'}约 ${gym||forecourt||bridgeHead?gap:centreGap} 米。`;
  status.textContent=route.mapOnly?'这条公开路线经过模型中的障碍，可拖动进度从空中查看。':
   `${fromGate}${road}约 ${Math.round(route.length)} 米，${arrival}（步行约 ${Math.max(1,Math.round(route.length/2.1/60))} 分钟）`;
  progress.disabled=false;play.disabled=Boolean(route.mapOnly);play.textContent='开始步行';
 }
 drawPlan();
}
function moveAlong(){browseCamera.cancel();finishPanelOffset();if(!route)return;if(route.mapOnly&&state.firstPerson)exitFirstPerson();const p=Y.Network.sample(route.points,routeDistance);if(state.firstPerson){walker.follow(route,routeDistance);syncWalkPosition();}else if(mode==='3d'){orbit.fov=.8;orbit.target=[p.point[0],1+browseRouteFloor(route,routeDistance,p.point),p.point[1]];orbit.distance=125;orbit.elevation=.73;}else{planView.x=p.point[0];planView.z=p.point[1];planView.w=Math.min(planView.w,310);drawPlan();}$('route-progress').value=String(Math.round(routeDistance/route.length*1000));}
function clearRoute(){if(state.firstPerson)exitFirstPerson();route=null;routePlaying=false;routeDistance=0;$('route-progress').value='0';state.routeEdges=new Set();$('route-status').textContent='选择起点和目的地。';$('route-progress').disabled=$('route-play').disabled=true;drawPlan();}
function makeWalker(){
 return Y.WalkNetwork.createWalker(D,campus,{clock:()=>performance.now(),immediate:()=>browseMotion.matches,
  canRide:()=>!root.querySelector('dialog[open]'),
  escalatorTime:Y.NongyuanTreads&&engine.buckets.get(Y.NongyuanTreads.key)?.escalatorTreads?()=>state.escalatorTime:null});
}
function courtyardEntry(id){
 const model={19:Y.Building008,195:Y.StudentCenterSouth46,286:Y.Building080}[id];
 if(!model||!Y.CampusTerrain?.hasCourt?.(id))return null;
 const stops=id===19?[[31,34],[18,32]]:id===195?[[66.8,28.71],[48,28.71]]:[[81,105.5],[81,96]];
 const [p,q]=stops.map(v=>id===19?model.world(...v):model.world(v));
 return {p,yaw:Math.atan2(q[0]-p[0],p[1]-q[1])};
}
// Door axes come from the fitted façades. At Shaoyuan 5B the
// north road looks towards the exterior stair and the covered link.
const diningApproaches={
 46:{label:'走到艺园东门前',p:[-249.54643,548.17532],look:[-256.946,548.255],pitch:.035},
 128:{front:true,label:'走到学五东门前',p:[-239.60653,484.60404],look:[-250.60286,484.88803],pitch:.129},
 133:{front:true,label:'走向农园北门',p:[167.72,442.89],look:[168.45,458.60],pitch:.15},
 179:{label:'走向学一南门',p:[-196.00401,655.59053],look:[-196.38387,646.59855],pitch:.169},
 180:{label:'走到松林东门前',p:[-150.25205,609.79591],look:[-160.23740,610.33707],pitch:.071},
 181:{front:true,label:'从广场走向家园南门',p:[-191.02937,607.59757],look:[-191.67,585.08],pitch:.20},
 190:{label:'从北侧看五乙楼',p:[-377.55,137.92],look:[-381.05,153.28],pitch:.22},
 191:{label:'走到佟园门厅前',p:[-284.50,261.72],look:[-279.90,257.008],pitch:.13},
 196:{front:true,label:'走向燕南北门',p:[-.68,287.55],look:[-.46,295.13],pitch:.16},
 854:{label:'走向畅春园食堂东门',p:[-513.334,-92.213],look:[-524.269,-91.017],pitch:.12}
};
const yannanGardenGates={
 'northwest-slope':{label:'从西北长坡进园',road:234,fromEnd:false},
 'northeast-slope':{label:'从东北坡进园',road:234,fromEnd:true},
 'south-entrance':{label:'从南口进园',road:465,fromEnd:true}
};
function gardenGateApproach(gate){
 const line=by.get(gate.road).geometry.coordinates;
 const p=gate.fromEnd?line.at(-1):line[0],look=gate.fromEnd?line.at(-2):line[1];
 return {p:[...p],yaw:Math.atan2(look[0]-p[0],p[1]-look[1]),pitch:.045};
}
// Card slots share one pose with the corresponding URL. Offsets are measured
// from the target on the horizontal campus plane.
const namedWalks={
 7:[{visit:'south-forecourt',label:'从南门前庭走近',target:[401.014,-100.993],offset:[.60154,9.187],pitch:.075}],
 15:[null,{visit:'northwest-porch',label:'走到西北门斗',target:[233.323,268.448],offset:[-7.988,.436],pitch:.16}],
 26:[null,{visit:'east-passage',label:'从东侧穿廊进院',target:[412.714,306.477],offset:[12.0,-.466],aim:[0,.38],pitch:.01}],
 40:[null,{visit:'west-ramp',label:'从折返坡脚上行',target:[412.947,441.889],offset:[-.203,-4.496],pitch:.065}],
 133:[null,null,{visit:'south-stairs',label:'从南门步梯上二楼',target:[172.2762,515.7600],offset:[-4.0711,15.7071],pitch:.078}],
 181:[null,{visit:'north-terrace',label:'从北侧台阶上平台',target:[-225.218,509.981],offset:[-.229,-8.022],pitch:.075}],
 183:[null,{visit:'east-steps',label:'从东院登上门前台阶',get target(){return Y.ScienceTeachingEastSteps.visitorStop;},get from(){return Y.ScienceTeachingEastSteps.approachTurn;},pitch:.075}],
 184:[{visit:'south-forecourt',label:'从南广场走近门厅',target:[322.8494,288.6680],offset:[5.8251,16.1254],pitch:.016}],
 137:[{visit:'station-steps',label:'从街边走向南门驿站',target:[155.0243,740.9872],offset:[.2733,7.9953],pitch:.075}],
 138:[{visit:'running-hall',label:'从跑道进跑廊',target:[212.242,640.267],offset:[7.690,-.387],pitch:.06}],
 248:[null,null,{visit:'northwest-gate',label:'从西北门进场',target:[223.963,537.984],offset:[-3.663,-.084],pitch:.02}],
 54:[null,null,
  {visit:'north-lion-cub',label:'看北狮爪下的幼狮',target:[-466.760,-148.210],offset:[-3.070,1.610],pitch:-.144},
  {visit:'south-lion-ball',label:'看南狮爪下的绣球',target:[-466.610,-136.320],offset:[-3.070,-1.610],pitch:-.145}
 ],
 105:[
  {visit:'north-qilin',label:'近看北侧石麒麟',centre:'north',offset:[-4.316,-1.238],aim:[-.052,.169],pitch:-.139},
  {visit:'forecourt',label:'从广场看双麒麟',offset:[-22.52,.015],pitch:.025},
  {visit:'south-qilin',label:'近看南侧石麒麟',centre:'south',offset:[-4.316,1.238],aim:[-.052,-.168],pitch:-.151}
 ],
 402:[{visit:'garden-gate',label:'走到怀宁园门前',target:[-68.796,-347.111],offset:[.388,6.359],pitch:.10}],
 764:[null,{visit:'north-lion',label:'近看东门北石狮',target:[455.55,121.03],offset:[3.20,-2.58],pitch:.1794}],
 1104:[{visit:'portrait',label:'走到蔡元培像前',offset:[-.23,6.41],pitch:.075}],
 1111:[null,{visit:'portrait',label:'近看铜像与题字',offset:[-4.19,.59],pitch:.115}],
 1112:[null,{visit:'manuscript',label:'近看手中的书页',target:[-354.05,60.06],offset:[-.40,2.89],pitch:.2265}]
};
function namedWalkApproach(id,view){
 let look=view.target||by.get(id).properties.centre;
 if(id===105){
  const {north,south}=Y.OfficeQilinFinish.centres;
  look=view.centre==='north'?north:view.centre==='south'?south:[(north[0]+south[0])/2,(north[1]+south[1])/2];
 }
 const from=view.from;
 let [dx,dz]=from?[from[0]-look[0],from[1]-look[1]]:view.offset;
 if(id===105&&view.visit==='forecourt'){
  // With the walk camera's 1.05 rad vertical FOV, 18.5 m of retreat per
  // height/width shows both plinths and a little paving on either side.
  dx=Math.min(dx,-18.5*innerHeight/Math.max(1,innerWidth));
 }
 const [aimX,aimZ]=view.aim||[0,0];
 return {p:[look[0]+dx,look[1]+dz],yaw:Math.atan2(aimX-dx,dz-aimZ),pitch:view.pitch};
}
function syncLandmarkWalks(id){
 const stone=$('walk-stone'),spring=id===Y.AlumniSpring?.feature.properties.pickId,garden=id===842||id===472,westGate=id===54||id===762;
 const fourth=$('walk-north-tablet');
 fourth.hidden=id!==195&&(id!==390||!YY.PavilionNorthTerrace);
 fourth.textContent=id===390?'从北坡看校景亭':'北侧语录碑';
 fourth.setAttribute('aria-label',id===390?'从北侧园路看校景亭台缘':'步行查看新太阳北侧语录碑');
 stone.hidden=!westGate&&id!==17&&id!==96&&id!==1109&&id!==1108&&id!==195&&id!==45&&id!==710&&id!==143&&id!==766&&id!==390&&!spring&&!garden;
 stone.textContent=westGate?'近看门额彩画':id===17?'沿北侧院道走':id===96?'近看塔窗':id===1109?'近看古钟':id===1108?'看湖侧门额':id===710?'从岸边看桥':id===143?'沿岛岸看叠石':id===766?'沿门内大街走':id===390?'沿镜春园南路走':garden?'近看题字':spring?'看冬季砚池':id===45?'看门楣石刻':'南侧语录碑';
 stone.setAttribute('aria-label',westGate?'从西校门外看右侧两幅门额彩画':id===17?'沿校医院北侧院道向东步行':id===96?'从博雅塔西北侧石铺地看首层格窗':id===1109?'从钟亭护栏外看铜钟纹饰':id===1108?'从湖侧看重修慈济寺门额':id===710?'从西南岸看五孔石桥':id===143?'沿石舫西侧岛岸步道看叠石':id===766?'从东南门内大街走向理科五号楼东侧步道':id===390?'沿镜春园南路北侧向西步行':garden?'近看朗润园题字山石':spring?'步行查看校友泉冬季砚池':id===45?'步行查看百讲门楣石刻':'步行查看新太阳南侧语录碑');
 const side=$('walk-south');side.hidden=id!==195&&id!==1108&&id!==842&&id!==390;
 side.textContent=id===390?'看红湖题名石':id===842?'看东桥头垂柳':id===1108?'沿柳岸走走':'南侧台阶';
 side.setAttribute('aria-label',id===390?'从校景亭南坡石阶前看红湖题名石':id===842?'从朗润园东桥头步道看垂柳':id===1108?'沿慈济寺门前的柳岸步行':'从新太阳南侧台阶下行');
 const primary=$('walk-here');
 primary.textContent=id===1108?'到山门前':id===527||id===1120?'穿过石坊上桥':id===710?'走上西桥':garden?'从朗润桥进园':id===195?'北侧台阶':id===92?'走进下沉庭院':id===45?'从广场走近':id===125?'走到东门廊':id===143?'从岛岸登舫':id===144?'到鲁斯亭前':id===154?'沿竹径走近':id===1102?'到西岸看石鱼':id===1103?'到湖石前':id===1109?'从石阶进亭':id===1110?'过桥登岛':id===Y.AlumniSpring?.feature.properties.pickId?'从泉边看百讲':'在附近步行';
 if(id===838){
  const buttons=[primary,stone,side,fourth];
  for(const [i,button] of buttons.entries()){
   const visit=placeWalkButton(id,i);
   const label=yannanGardenGates[visit]?.label||'沿燕南路看园墙';
   button.hidden=false;button.textContent=label;button.setAttribute('aria-label',label);
  }
 }
 if(id===133&&Y.NongyuanFocus?.approach){
  stone.hidden=false;stone.textContent='搭扶梯上二楼';
  stone.setAttribute('aria-label','到农园北门廊下搭扶梯上二楼');
 }
 if((id===196||id===45)&&Y.YannanHallCourt){
  const button=id===45?side:stone;
  button.hidden=false;button.textContent='去东侧下沉入口';
  button.setAttribute('aria-label','从东侧广场下半层，走到燕南咖啡门前');
  if(id===196){
   side.hidden=false;side.textContent='从西侧看两楼相接处';
   side.setAttribute('aria-label',side.textContent);
  }
 }
 if(id===124){
  stone.hidden=false;stone.textContent='走到勺园西餐厅门前';
  stone.setAttribute('aria-label','沿红毯台阶走近勺园六号楼西侧的西餐厅');
 }
 if(id===128&&Y.XuewuEastCourt){
  stone.hidden=false;stone.textContent='从东广场看学五';
  stone.setAttribute('aria-label','从东侧喷泉和草坪看学五食堂');
 }
 if(id===187){
  stone.hidden=false;stone.textContent='去东草坪';
  stone.setAttribute('aria-label','去智华楼东草坪看木平台和石座');
 }
 if(id===248){
  stone.hidden=false;stone.textContent='从跑道看旗台';
  stone.setAttribute('aria-label','从五四体育场东直道看三杆旗台');
 }
 if(id===1121){
  primary.textContent='沿西门路走';
  stone.hidden=false;stone.textContent='走到康桥';
  stone.setAttribute('aria-label','从西门路沿青石引道走到康桥');
 }
 if(id===741)primary.textContent='从西门路走上康桥';
 if(id===298)primary.textContent='沿石板路过桥';
 if(id===1131)primary.textContent='从西门走上校友桥';
 if(id===854){
  stone.hidden=false;stone.textContent='走西侧通道';
  stone.setAttribute('aria-label','沿畅春园食堂西侧通道往59号楼走');
 }
 if(id===392)primary.textContent='沿池岸园路走';
 const arrivalKind=Y.CampusArrivals?.kind(id);
 if(arrivalKind)primary.textContent={gate:'从静园草坪看院门',junction:'从静园东路看四院',road:'从校内道路走近',porch:'走到门廊前',garden:'沿竹径走近'}[arrivalKind];
 if(id===15)primary.textContent='走到西侧门廊';
 if(id===125)primary.textContent='从勺园路看东门廊';
 if(id===106)primary.textContent='从南侧步道走上石阶';
 if(id===154){
  stone.hidden=!Y.LinhuCourt?.visitorPath;stone.textContent='从竹径入口走';
  stone.setAttribute('aria-label','从园外步道尽头进入临湖轩竹径');
 }
 if(id===294){
  primary.textContent='从西侧院道看哲学门';
  stone.hidden=!Y.PhilosophyPorch;stone.textContent='从石阶走近哲学门';
  stone.setAttribute('aria-label','从哲学门前的铺地走上石阶');
 }
 if(id===40)primary.textContent='从北广场登台阶';
 if(id===846)primary.textContent='从东侧通道看北广场';
 if(id===761)primary.textContent='从广场看伸缩门';
 if(id===1)primary.textContent='从东广场看图书馆';
 if(id===57)primary.textContent='从荷花池旁走到馆前';
 if(id===14)primary.textContent='沿近邻宝大街步行';
 if(id===178)primary.textContent='从五四路看文史楼南檐';
 if(id===96)primary.textContent='沿湖岸看博雅塔';
 if(id===1111)primary.textContent='从西侧小路看李大钊像';
 if(id===288)primary.textContent='从场门进入小足球场';
 if(id===289)primary.textContent='从场门进入篮球场';
 if(id===390)primary.textContent='从西坡看校景亭';
 if(id===1117)primary.textContent='沿静园小径看纪念碑';
 if(id===170)primary.textContent='到六院西门前';
 if(id===188)primary.textContent='从文史路看南门廊';
 if(id===847)primary.textContent='从邱德拔路看西门';
 if(id===1105)primary.textContent='从山门登坡看斯诺墓';
 if(id===54||id===762)primary.textContent='到门前看抱鼓石';
 if(id===Y.QianlongStele?.feature.properties.pickId)primary.textContent='从山脚看诗碑';
 if(diningApproaches[id])primary.textContent=diningApproaches[id].label;
 for(const [slot,door] of (by.get(id)?.properties.classroomDoors||[]).entries()){
  if(!door)continue;
  const button=[primary,stone,side,fourth][slot];
  button.hidden=false;button.textContent=door.label;
  button.setAttribute('aria-label',door.label);
 }
 if(id===17){
  side.hidden=false;side.textContent='去成府园食堂';
  side.setAttribute('aria-label','从校医院北侧院路走近成府园食堂门口');
 }
 for(const [slot,view] of (namedWalks[id]||[]).entries()){
  if(!view)continue;
  const button=[primary,stone,side,fourth][slot];
  button.hidden=false;button.textContent=view.label;button.setAttribute('aria-label',view.label);
 }
 primary.setAttribute('aria-label',id===195?'从新太阳北侧台阶下行':primary.textContent);
}
function courtGateApproach(id){
 const shared=(campus.fenceRuns||[]).filter(run=>run.source==='shared-basketball-football-v36');
 // The two runs flanking the gap also define the entry axis if the court shifts.
 for(let i=1;i<shared.length;i++){
  const a=shared[i-1].c,b=shared[i].a,dx=b[0]-a[0],dz=b[1]-a[1],gap=Math.hypot(dx,dz);
  if(gap<1.5||gap>6)continue;
  const x=(a[0]+b[0])/2,z=(a[1]+b[1])/2,[cx,cz]=by.get(id).properties.centre;
  const tx=dx/gap,tz=dz/gap,across=(cz-z)*tx-(cx-x)*tz;
  const along=Math.max(-.22,Math.min(.22,((cx-x)*tx+(cz-z)*tz)/Math.max(1,Math.abs(across))));
  const yaw=Math.atan2(-Math.sign(across)*tz+along*tx,-Math.sign(across)*tx-along*tz);
  return {p:[x-2.25*Math.sin(yaw),z+2.25*Math.cos(yaw)],yaw,pitch:-.045};
 }
 return null;
}
function landmarkApproach(id,stone=false,south=false){
 if(id===196&&south){
  const p=[-7.6,322.1];
  return {p,yaw:Math.PI/2,pitch:.065};
 }
 const door=by.get(id)?.properties.classroomDoors?.[south?2:stone?1:0];
 if(door){
  const {p,look,pitch}=door;
  return {p,yaw:Math.atan2(look[0]-p[0],p[1]-look[1]),pitch};
 }
 if(id===124&&stone){
  // The annex at the northwest end of Building 6 faces north. Stand on
  // the road, looking towards the GINKGO sign above the red canopy.
  const portrait=innerWidth/innerHeight<.85;
  return {p:portrait?[-387.762,237.496]:[-387.409,244.487],yaw:Math.PI-Math.atan2(2.676,53.096),pitch:portrait ? .075 : .135};
 }
 if(id===133&&stone&&Y.NongyuanFocus?.approach)return Y.NongyuanFocus.approach(innerWidth/innerHeight<.85);
 if((id===196&&stone||id===45&&south)&&Y.YannanHallCourt)return Y.YannanHallCourt.approach(innerWidth/innerHeight<.85);
 if(id===17&&south){
  const portrait=innerWidth/innerHeight<.85;
  return {p:portrait?[345.42892,-415.38511]:[348.02357,-412.60882],yaw:2.390,pitch:portrait ? .16 : .20};
 }
 const dining=diningApproaches[id];
 if(dining&&!stone&&!south){
  const {p,look,pitch}=dining;
  return {p,yaw:Math.atan2(look[0]-p[0],p[1]-look[1]),pitch};
 }
 if(id===128&&stone&&Y.XuewuEastCourt){
  // In portrait the eastern stone edge keeps both the nozzles and the hall sign in view.
  return innerWidth/innerHeight<.85 ? {p:[-203.4,480],yaw:-1.57,pitch:-.12} : Y.XuewuEastCourt.approach();
 }
 if(id===187&&stone){
  const world=Y.ZhihuaEastCourt.world,p=world(39.5,8.8),q=world(33.4,4.2);
  return {p,yaw:Math.atan2(q[0]-p[0],p[1]-q[1]),pitch:-.22};
 }
 if(id===248&&stone){
  const p=innerWidth/innerHeight<.85?[295.4,615.6]:[301.2,620.2];
  return {p,yaw:Math.atan2(320.8-p[0],p[1]-628.6),pitch:.16};
 }
 const frontage=(id===847||id===1116)&&by.get(id)?.properties.westRoadView;
 if(frontage)return innerWidth/innerHeight<.85?frontage.portrait:frontage.landscape;
 if(id===1131||id===298){
  const alumni=id===1131,road=by.get(alumni?300:297).geometry.coordinates;
  const a=alumni?road.at(-1):road[0],b=alumni?road.at(-2):road[1];
  const distance=Math.hypot(b[0]-a[0],b[1]-a[1]),back=alumni?3:1.7;
  const p=a.map((v,i)=>v+back*(b[i]-v)/distance),q=by.get(alumni?251:298).properties.centre;
  return {p,yaw:Math.atan2(q[0]-p[0],p[1]-q[1]),pitch:-.07};
 }
 if((id===1121||id===741)&&Y.WestGateRoad)return Y.WestGateRoad.approach(id===741||stone);
 if(id===854&&stone){
  // Start on the mapped aisle south of its elbow, looking toward No. 59.
  const road=by.get(915).geometry.coordinates,a=road[2],b=road[3];
  const dx=b[0]-a[0],dz=b[1]-a[1],length=Math.hypot(dx,dz);
  return {p:[a[0]+5.5*dx/length,a[1]+5.5*dz/length],yaw:Math.atan2(dx,-dz)-.065,pitch:.06};
 }
 if(id===392){
  const p=[-243.8,-380],q=[-239.5,-376.5];
  return {p,yaw:Math.atan2(q[0]-p[0],p[1]-q[1]),pitch:-.09};
 }
 if(id===390&&south&&Y.HonghuMarker){
  const p=Y.HonghuMarker.point(-3.9,-.05),q=Y.HonghuMarker.point(1.85,-.42);
  return {p,yaw:Math.atan2(q[0]-p[0],p[1]-q[1]),pitch:.01};
 }
 if(id===390&&stone){
  const p=[-254.20986,-290.57006],q=[-278.164,-292.690];
  return {p,yaw:Math.atan2(q[0]-p[0],p[1]-q[1]),pitch:-.05};
 }
 if(id===766&&stone){
  const p=[446.577,356.632],q=[423.62,357.897];
  return {p,yaw:Math.atan2(q[0]-p[0],p[1]-q[1]),pitch:-.04};
 }
 if(id===40&&Y.QiuNorthSteps)return Y.QiuNorthSteps.approach(innerWidth/innerHeight);
 if(id===846&&Y.QiuNorthPlaza)return Y.QiuNorthPlaza.approach();
 if(id===761&&Y.QiuPlazaRoutes)return Y.QiuPlazaRoutes.approach(innerWidth/innerHeight);
 if(id===288||id===289)return courtGateApproach(id);
 let p,q,pitch;
 if((id===54||id===762)&&stone){
  // The two photographed fields sit on the western face over the southern bays.
  // Step back in portrait so the passage and lattice bay share the frame.
  q=[-464.66,-136.9];
  const distance=Math.max(4.35,4.75*innerHeight/innerWidth);
  p=[q[0]-distance,q[1]];
  const ground=Y.CampusTerrain.walkFloor(...p)??(Y.CampusTerrain.walkHeight(...p)+Y.Landscape42.elevation(...p));
  const fieldHeight=Y.CampusTerrain.objectHeight(54,...q)+3.925;
  return {p,yaw:Math.PI/2,pitch:Math.atan2(fieldHeight-ground-1.68,distance)};
 }
 if(id===54||id===762){
  // The two hinge stones flank the middle opening. Stand outside its west
  // face and step back on narrow displays to keep both stones in view.
  const centre=[-464.324,-142.294],distance=Math.max(3.25,3.13*innerHeight/innerWidth);
  p=[centre[0]-distance,centre[1]+1.28];q=[centre[0],centre[1]+.28];
  const range=Math.hypot(q[0]-p[0],q[1]-p[1]);
  return {p,yaw:Math.atan2(q[0]-p[0],p[1]-q[1]),pitch:-Math.atan2(1.68-.63,range)};
 }
 if(id===170&&Y.Jingyuan170Details){
  const {centre,r}=Y.Jingyuan170Details.frame();
  const p=[centre[0]+5.7*Math.sin(r),centre[1]+5.7*Math.cos(r)];
  return {p,yaw:Math.atan2(centre[0]-p[0],p[1]-centre[1]),pitch:.16};
 }
 if(id===154&&stone&&Y.LinhuCourt?.visitorPath){
  const p=by.get(159).geometry.coordinates.at(-1),line=Y.LinhuCourt.visitorPath(p);
  const q=Y.Network.sample(line,4).point;
  return {p:p.slice(),yaw:Math.atan2(q[0]-p[0],p[1]-q[1]),pitch:-.045};
 }
 if(id===294&&stone&&Y.PhilosophyPorch)return Y.PhilosophyPorch.approach(innerWidth/innerHeight);
 if(Y.CampusArrivals?.has(id)){
  const approach=Y.CampusArrivals.approach(campus,id,innerWidth/innerHeight);
  if(approach)return approach;
 }
 if(id===Y.QianlongStele?.feature.properties.pickId)return Y.QianlongStele.approach(innerWidth/innerHeight);
 if(id===1108&&south&&Y.CijiWillowBank)return Y.CijiWillowBank.approach(innerWidth/innerHeight);
 if(id===1108&&Y.CijiGate)return Y.CijiGate.approach(stone,innerWidth/innerHeight);
 if(id===1105&&Y.CijiGate)return Y.CijiGate.tombApproach();
 if((stoneCrossings.has(id)||id===1120)&&Y.LangrunCrossings)return Y.LangrunCrossings.approach(id,stone,innerWidth/innerHeight);
 if(id===842&&south){
  const p=[47.16183,-496.58220],q=[43.707,-501.152];
  return {p,yaw:Math.atan2(q[0]-p[0],p[1]-q[1]),pitch:-.156};
 }
 if(id===143&&stone){
  const p=[-19.283689,-166.313],q=[-20.7,-161.214];
  return {p,yaw:Math.atan2(q[0]-p[0],p[1]-q[1]),pitch:-.12};
 }
 if((id===842||id===472)&&Y.LangrunGarden)return Y.LangrunGarden.approach(stone);
 if(id===154&&Y.LinhuCourt)return Y.LinhuCourt.approach();
 if(id===144&&Y.LuceCourt)return Y.LuceCourt.approach(innerWidth/innerHeight);
 if(id===143&&Y.StoneBoat)return Y.StoneBoat.approach();
 if(id===92&&Y.TeachingCourtyard)return Y.TeachingCourtyard.approach();
 if(id===195&&Y.NewSunNorthCourt){
  if(stone)return Y.NewSunTablet.approach(stone==='north-inscription',innerWidth/innerHeight);
  return Y.NewSunNorthCourt.approach(false,south);
 }else if(id===838&&Y.YannanRoadside){
  return Y.YannanRoadside.approach();
 }else if(id===1){
  p=[70,152.75];q=[38,152.5];pitch=.105;
 }else if(id===14){
  p=[34.0,657];q=[37.2,738.67];pitch=-.025;
 }else if(id===178){
  p=[103,150.7];q=[130,132];pitch=.25;
 }else if(id===1117){
  p=innerWidth<innerHeight?[-176.957,137.194]:[-177.068,134.341];q=[-164.4,120.88];pitch=.005;
 }else if(id===17&&stone){
  // From the road centre, walk east across the 2023 and 2025 track sections.
  p=[300.221,-417.618];q=[324.462,-419.866];pitch=-.035;
 }else if(id===57){
  // Face up the centre of the paved link from its junction with the pond path.
  p=[-360.57706,9.33080];q=[-350.94073,.39473];pitch=.08;
 }else if(id===125&&Y.ShaoyuanEastPortico){
  ({p,q,pitch}=Y.ShaoyuanEastPortico.approach);
 }else if(id===1102){
  const [x,z]=by.get(id).properties.centre;
  p=[x-11.4,z+7.2];q=[x,z];pitch=-.102;
 }else if(id===1110){
  const [x,z]=by.get(id).properties.centre;
  p=[x,z-8.2];q=[x,z+7.5];pitch=-.045;
 }else if(id===1111){
  q=by.get(id).properties.centre;
  p=[q[0]-7.2,q[1]+.0074];pitch=.10;
 }else if(id===390){
  p=[-308.98,-335.45];q=by.get(id).properties.centre;pitch=.15;
 }else if(id===96&&stone){
  p=[137.3,-91];q=[150.77,-75.15];
  const eye=(Y.CampusTerrain.walkFloor(...p)??(Y.CampusTerrain.walkHeight(...p)+Y.Landscape42.elevation(...p)))+1.68;
  const windowHeight=Y.CampusTerrain.objectHeight(96,...q)+4.085;
  pitch=Math.atan2(windowHeight-eye,Math.hypot(q[0]-p[0],q[1]-p[1]));
 }else if(id===96){
  p=[119.1,-103];q=by.get(id).properties.centre;pitch=.36;
 }else if(id===1103){
  const [x,z]=by.get(id).properties.centre;
  // On the paved west bank, the tower appears just left of the inscribed face.
  p=[x-5.8,z-2.02];q=[x,z];pitch=.055;
 }else if(id===1109){
  return Y.BellPavilion.approach(stone,innerWidth/innerHeight);
 }else if(id===Y.AlumniSpring?.feature.properties.pickId){
  const site=Y.AlumniSpring.feature.properties,approach=site.walkApproach;
  if(!stone)return approach;
  q=site.centre;
  const dist=Math.max(4.15,1.98*innerHeight/(innerWidth*Math.tan(1.05/2)));
  p=[q[0]-Math.sin(approach.yaw)*dist,q[1]+Math.cos(approach.yaw)*dist];
  pitch=-Math.atan2(1.68-.37,dist);
 }else if(id===45&&Y.Hall45Entry){
  const world=Y.AlumniSpring.world;
  if(stone){
   p=world(0,50.8);q=world(0,30.849);
   const stoneHeight=(Y.CampusTerrain?.objectHeight(45,...q)??0)+10.225*.99788;
   const eyeHeight=(Y.CampusTerrain?.walkHeight(...p)??0)+.23+1.68;
   pitch=Math.atan2(stoneHeight-eyeHeight,Math.hypot(p[0]-q[0],p[1]-q[1]));
  }else{
   // Beside Alumni Spring, the entry view includes the tower above the portico.
   p=world(8,94);q=world(0,28);pitch=.24;
  }
 }else return null;
 return {p,yaw:Math.atan2(q[0]-p[0],p[1]-q[1]),pitch};
}

// end-audit-marker: function enterFirstPerson(
