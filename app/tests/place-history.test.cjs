'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const read=name=>fs.readFileSync(path.join(__dirname,'../src',name),'utf8');
const app=read('app-v29.js'),historySource=read('place-history.js');
const visits=app.slice(app.indexOf('const placeWalkButtons='),app.indexOf("$('walk-exit').onclick="));
const restore=app.slice(app.indexOf('function restorePlaceAddress('),app.indexOf('Y.placeAddress=Y.PlaceHistory.create('));
function session(entry,extraPlaces=[],viewport={innerWidth:1280,innerHeight:800}){
 const entries=[entry],listeners={},buttons={},restored=[];
 let index=0;
 const browser={location:{href:entry},addEventListener:(k,fn)=>{listeners[k]=fn;},
  history:{state:{host:'viewer'},pushState(state,_,url){
   assert.deepEqual(state,{host:'viewer'});
   if(url.startsWith('file:'))assert.equal(url.split('#')[0],entry.split('#')[0]);
   entries.splice(++index,Infinity,url);browser.location.href=url;
  },replaceState(_,__,url){entries[index]=url;browser.location.href=url;}}};
 const pose={p:[1,2],yaw:.2,pitch:.1};
 const Y={TeachingHealthWalk:{approach:()=>pose},OfficeQilinFinish:{centres:{north:[-319.16,-154.73],south:[-317.60,-137.70]}},NongyuanFocus:{approach:()=>pose},YannanHallCourt:{approach:()=>pose},XuewuEastCourt:{approach:()=>pose},LinhuCourt:{visitorPath:()=>[]},PhilosophyPorch:{approach:()=>pose},PavilionNorthTerrace:{approach:()=>pose}},state={firstPerson:false},places=new Map([17,128,133,181,144,195,196,134,45,154,187,190,294,390,472,842,854].map(id=>[id,{properties:{kind:'building'}}]));
 for(const f of extraPlaces)places.set(f.properties.pickId,f);
 const el=id=>buttons[id]||=({setAttribute(k,v){this[k]=v;}});
 const c=vm.createContext({...viewport,YY:Y,Y,URL,URLSearchParams,queueMicrotask,$:el,by:places,engine:{},state,selected:0,
  root:{dataset:{ready:'true'},classList:{add(){}}},focusFeature(feature){c.focused=feature.properties.pickId;c.focusCentre=feature.properties.centre;},
  scenicViews:{lake:{}},finishPanelOffset(){},openScenicView(){},architectureView(){Y.placeAddress.change(c.selected,'','roof');},
  landmarkApproach:(id,detail=false,south=false)=>({id,detail,south}),
  select(id){c.selected=id;c.syncLandmarkWalks(id);Y.placeAddress.change(id);return id;},
  closeDetail(){c.selected=0;Y.placeAddress.change();},
  enterFirstPerson(_start,pose,walk,id){const place=id||c.selected;c.closeDetail();state.firstPerson=true;
   c.walk={pose,walk,id:place};Y.placeAddress.change(place,walk);return true;},
  exitFirstPerson(){state.firstPerson=false;c.select(c.walk.id);c.walk=null;}
 });
 for(const file of ['math.js','science-teaching-east-steps.js'])vm.runInContext(read(file),c);
 vm.runInContext(app.slice(app.indexOf('const diningApproaches='),app.indexOf('function courtGateApproach(')),c);
 vm.runInContext(historySource,c);vm.runInContext(visits+'\n'+restore,c);
 Y.placeAddress=Y.PlaceHistory.create(browser,(params,initial)=>{restored.push(initial);c.restorePlaceAddress(params,initial);});
 Y.placeAddress.start();
 return {c,Y,entries,restored,el,params:()=>Y.placeAddress.params(),
  go(by){index+=by;browser.location.href=entries[index];listeners.popstate({});}};
}
const settle=()=>new Promise(resolve=>queueMicrotask(resolve));
test('a place link still opens its card when only the map is available',()=>{
 const h=session('https://maps.example/');
 h.c.root.dataset.ready='plan-only';
 h.c.engine=undefined;
 h.c.restorePlaceAddress(new URLSearchParams('place=144&walk=porch'),false);
 assert.equal(h.c.selected,144);
 assert.equal(h.c.state.firstPerson,false);
});
for(const origin of ['https://maps.example/campus','file:///campus%20map/index.html'])
 test(origin.split(':')[0]+' restores cards and the two distinct inscription entrances without adding synthetic history',async()=>{
  const h=session(origin+'?place=144&walk=porch&hour=13.5&lang=zh#notes');
  assert.equal(h.c.walk.id,144);
  h.c.exitFirstPerson();await settle();
  h.c.select(195);await settle();h.el('walk-north-tablet').onclick();await settle();
  assert.equal(h.c.walk.pose.detail,'north-inscription');assert.equal(h.params().get('walk'),'north-inscription');
  assert.equal(h.params().get('place'),'195');assert.equal(h.params().get('hour'),'13.5');assert.equal(h.params().get('lang'),'zh');
  assert(new URL(h.entries.at(-1)).hash.startsWith('#notes'));
  const n=h.entries.length;h.go(-1);await settle();
  assert(!h.c.state.firstPerson);assert.equal(h.c.selected,195);assert.equal(h.params().get('walk'),null);
  h.go(1);await settle();assert.equal(h.c.walk.pose.detail,'north-inscription');assert.equal(h.entries.length,n);
  const reopened=session(h.entries.at(-1));assert.equal(reopened.c.walk.pose.detail,'north-inscription');
  h.c.exitFirstPerson();await settle();h.el('walk-stone').onclick();await settle();
  assert.equal(h.c.walk.pose.detail,true);assert.equal(h.params().get('walk'),'inscription');
  h.c.exitFirstPerson();h.c.select(134);await settle();
  assert.equal(h.params().get('place'),'134');assert.equal(h.params().get('walk'),null);
  h.c.closeDetail();await settle();assert.equal(h.params().get('place'),null);
  h.go(-1);await settle();assert.equal(h.c.selected,134);
 });
test('Zhihua Hall keeps its west entrance and reopens the east lawn from either address format',async()=>{
 for(const origin of ['https://maps.example/campus','file:///campus%20map/index.html']){
  const h=session(origin+'?place=187');await settle();
  assert.equal(h.el('walk-here').textContent,'在附近步行');
  assert.equal(h.el('walk-stone').textContent,'去东草坪');
  assert.equal(h.el('walk-stone').hidden,false);
  h.el('walk-stone').onclick();await settle();assert.equal(h.params().get('walk'),'east-lawn');
  assert.equal(session(h.entries.at(-1)).c.walk.pose.detail,true);
  h.c.exitFirstPerson();await settle();h.el('walk-here').onclick();await settle();
  assert.equal(h.params().get('walk'),'nearby');assert.equal(h.c.walk.pose.detail,false);
 }
});
test('a failed/unsupported entry normalizes the existing URL and an empty first view stays empty',async()=>{
 const h=session('https://maps.example/?place=195&walk=bogus&hour=10');
 assert.equal(h.entries.length,1);assert.equal(h.params().get('walk'),null);assert.equal(h.c.selected,195);
 const empty=session('https://maps.example/?utm_source=map');assert.equal(empty.c.selected,0);assert.equal(empty.entries.length,1);
 empty.c.select(195);empty.c.closeDetail();await settle();assert.equal(empty.entries.length,1);
});
for(const origin of ['https://maps.example/campus','file:///campus%20map/index.html'])
 test(origin.split(':')[0]+' reopens the north terrace and preserves west, south, bridge and inscription bookmarks',async()=>{
  const h=session(origin+'?place=390');
  const fourth=h.el('walk-north-tablet');
  assert.equal(fourth.hidden,false);assert.match(fourth.textContent,/北坡/);
  assert.match(fourth['aria-label'],/校景亭/);
  for(const [button,token] of [['walk-here','slope'],['walk-south','south-stairs'],['walk-stone','road'],['walk-north-tablet','north-slope']]){
   h.el(button).onclick();await settle();
   assert.equal(h.params().get('walk'),token);assert.equal(h.c.walk.id,390);
   if(token==='north-slope'){
    assert.equal(h.c.walk.pose,h.Y.PavilionNorthTerrace.approach());
    const reopened=session(h.entries.at(-1));assert.equal(reopened.c.walk.pose,reopened.Y.PavilionNorthTerrace.approach());
    h.go(-1);await settle();assert.equal(h.c.selected,390);assert(!h.c.state.firstPerson);
    h.go(1);await settle();assert.equal(h.params().get('walk'),'north-slope');
   }
   h.c.exitFirstPerson();await settle();
  }
  for(const [id,button,token] of [[154,'walk-here','garden'],[154,'walk-stone','path'],[294,'walk-here','road'],[294,'walk-stone','porch'],[472,'walk-here','bridge'],[472,'walk-stone','rock'],[842,'walk-south','willow'],[195,'walk-north-tablet','north-inscription']]){
   h.c.select(id);await settle();assert.equal(fourth.hidden,id!==195);
   if(id===195)assert.equal(fourth.textContent,'北侧语录碑');
   h.el(button).onclick();await settle();
   const reopened=session(h.entries.at(-1));assert.equal(reopened.params().get('walk'),token);assert.equal(reopened.c.walk.id,id);
   h.c.exitFirstPerson();await settle();
  }
 });
function crossingDirectory({campusScope=false,yannanContact=false,healthWalk=false}={}){
 const el=()=>({dataset:{},children:[],setAttribute(){},append(child){this.children.push(child);},replaceChildren(fragment){this.children=fragment.children;}});
 const elements={},document={createElement:el,createDocumentFragment:el};
 const c=vm.createContext({YY:{},document,filter:'园林',selected:0,$:id=>elements[id]||=(el()),select(id){c.selected=id;}});
 vm.runInContext(read('data.js'),c);vm.runInContext(read('footprints.js'),c);
 if(campusScope)vm.runInContext(read('scope-v45.js'),c);
 if(healthWalk)for(const name of ['math.js','geometry.js','teaching-health-walk.js'])vm.runInContext(read(name),c);
 if(yannanContact){
  for(const name of ['math.js','geometry.js','yannan-hall-court.js'])vm.runInContext(read(name),c);
 }
 vm.runInContext("const Y=YY,D=Y.CAMPUS,F=Y.Footprints,by=new Map(D.features.map(f=>[f.properties.pickId,f])),bySource=new Map(D.features.map(f=>[f.properties.id,f]));",c);
 const part=(a,b)=>app.slice(app.indexOf(a),app.indexOf(b));
 vm.runInContext(part('const featured=','const landmarkDescriptions=')+part('function planPlaceAt(','function pointerUp(')+part('function routeOptions(','function setRouteDestination('),c);
 return c;
}
test('the teaching promenade remains visible scenery across searches, route choices and map hit tests',()=>{
 const c=crossingDirectory({healthWalk:true});
 const ids=new Set([36,88]),roads=c.YY.CAMPUS.features.filter(f=>ids.has(f.properties.pickId));
 assert.equal(roads.length,2);
 for(const text of ['理教西路','二教西路','健康步道']){
  c.$('search').value=text;c.renderCatalog();
  assert.ok(c.$('place-list').children.every(b=>!ids.has(b.dataset.place)));
 }
 c.routeOptions();
 for(const name of ['route-from','route-to'])assert.ok(c.$(name).children.every(o=>!ids.has(o.value)));
 for(const line of c.YY.TeachingHealthWalk.mapLines){
  const [a,b]=line.geometry.coordinates;
  const mid=[(a[0]+b[0])/2,(a[1]+b[1])/2];
  assert.ok(!ids.has(c.planPlaceAt(mid,.15)?.properties.pickId));
 }
 // Real 3D pick IDs also pass through select(), including dedicated pavement.
 c.state={firstPerson:false};
 vm.runInContext(app.slice(app.indexOf('function select('),app.indexOf('function closeDetail(')),c);
 for(const road of roads)assert.equal(c.select(road.properties.pickId),undefined);
 assert.equal(c.selected,0);
});
for(const page of ['https://maps.example/campus','file:///campus/index.html']){
 test('old road links keep a camera or walk, with no selected place on '+page.split(':')[0],()=>{
  const roads=[36,88].map(pickId=>({properties:{pickId,kind:'road'}}));
  for(const f of roads){
   const id=f.properties.pickId,entry=page+'?hour=14&place='+id,h=session(entry,roads);
   assert.equal(h.c.focused,id);assert.equal(h.c.selected,0);assert.equal(h.entries.length,1);
   assert.equal(h.params().get('place'),String(id));assert.equal(h.params().get('hour'),'14');
   const walk=session(entry+'&walk=health-walk',roads);
   assert.equal(walk.c.selected,0);assert.equal(walk.c.walk.id,id);
   assert.equal(walk.c.state.firstPerson,true);assert.equal(walk.params().get('walk'),'health-walk');
  }
  const corrected={properties:{kind:'road',pickId:160,centre:[0,0],modelPlanBounds:[-30,-10,-2,4]}};
  const link=session(page+'?place=160',[corrected]);
  assert.deepEqual(Array.from(link.c.focusCentre),[-16,-3]);assert.equal(link.c.selected,0);
  assert.deepEqual(corrected.properties.centre,[0,0]);
 });
}
test('the southeast span is selectable from the directory, route list and its mapped width over water',()=>{
 const c=crossingDirectory();
 const bridge=c.YY.CAMPUS.features.find(f=>f.properties.pickId===472);
 assert.equal(bridge.properties.label,'朗润园东南桥');assert.equal(bridge.properties.category,'园林');
 c.$('search').value='园名石';c.renderCatalog();
 const button=c.$('place-list').children.find(b=>b.dataset.place===472);
 assert(button);button.onclick();assert.equal(c.selected,472);
 c.routeOptions();assert.equal(c.$('route-to').children.filter(o=>o.value===472&&o.textContent==='朗润园东南桥').length,1);
 assert(!c.$('route-from').children.some(o=>o.value===472));
 const [a,b]=bridge.geometry.coordinates,L=Math.hypot(a[0]-b[0],a[1]-b[1]);
 const along=(t,w)=>[a[0]+(b[0]-a[0])*t-(b[1]-a[1])*w/L,a[1]+(b[1]-a[1])*t+(b[0]-a[0])*w/L];
 for(const t of [.1,.5,.9])for(const w of [-1.9,0,1.9])assert.equal(c.planPlaceAt(along(t,w),.1),bridge);
 assert.notEqual(c.planPlaceAt(along(.5,3),.1),bridge);
 assert.equal(c.planPlaceAt(along(.5,3),2),bridge);
 assert.notEqual(c.planPlaceAt(along(.5,6),100),bridge);
});
test('both Weixiu spans can be found and picked, and their walk starts on the approach from the outer bank',()=>{
 const c=crossingDirectory(),features=c.YY.CAMPUS.features;
 c.$('search').value='板桥';c.renderCatalog();c.routeOptions();
 for(const [id,other,roadId,from,head] of [[921,943,922,1,0],[943,921,942,-2,-1]]){
  const span=features.find(f=>f.properties.pickId===id);
  const road=features.find(f=>f.properties.pickId===roadId).geometry.coordinates;
  const p=span.properties,button=c.$('place-list').children.find(b=>b.dataset.place===id);
  assert(button);button.onclick();assert.equal(c.selected,id);
  assert.equal(p.pairedBridge,other);
  assert(c.$('route-from').children.some(o=>o.value===other));
  assert(c.$('route-to').children.some(o=>o.value===id));
  assert.deepEqual(p.walkApproach.p,road.at(from));
  const start=road.at(from),end=road.at(head);
  assert(Math.abs(p.walkApproach.yaw-Math.atan2(end[0]-start[0],start[1]-end[1]))<1e-8);
  const [a,b]=span.geometry.coordinates;
  assert.equal(c.planPlaceAt([(a[0]+b[0])/2,(a[1]+b[1])/2],.1),span);
 }
 c.route=null;
 vm.runInContext(app.slice(app.indexOf('function setRouteDestination('),app.indexOf('const browseBridgeSources=')),c);
 const origin=c.$('route-from');origin.value='761';
 c.setRouteDestination(943);c.offerPairedOrigin(943);assert.equal(origin.value,'921');
 c.setRouteDestination(96);assert.equal(origin.value,'761');
 c.setRouteDestination(921);c.offerPairedOrigin(921);origin.value='762';
 c.setRouteDestination(96);assert.equal(origin.value,'762');
});
test('existing Langrun bridge URLs and offline visits keep their feature, entrance and unrelated settings',()=>{
 for(const [url,walk] of [
  ['https://maps.example/?place=472&hour=15',''],
  ['https://maps.example/?place=472&walk=rock&hour=15','rock'],
  ['file:///campus/index.html?place=472&walk=bridge&hour=15','bridge'],
  ['file:///campus/index.html?place=842&hour=15#map&pku-visit=472/rock','rock']
 ]){
  const h=session(url);
  assert.equal(h.params().get('place'),'472');assert.equal(h.params().get('hour'),'15');assert.deepEqual(h.entries,[url]);
  if(walk){assert.equal(h.c.walk.id,472);assert.equal(h.c.walk.walk,walk);}
  else{assert.equal(h.c.selected,472);assert(!h.c.state.firstPerson);}
 }
});

test('dining hall footprints can be picked inside the larger west dormitory district',()=>{
 const c=crossingDirectory({campusScope:true});
 const by=vm.runInContext('by',c);
 for(const id of [46,124,125,128,181,190,191]){
  const f=by.get(id),q=f.properties.centre;
  assert.ok(c.YY.Footprints.inside(q,f.geometry),'footprint '+id);
  assert.equal(c.planPlaceAt(q,.1)?.properties.pickId,id);
 }
 const precinct=by.get(844),area=precinct.properties.bounds;
 let around;
 for(let x=area[0];x<area[2]&&!around;x+=7)for(let z=area[1];z<area[3];z+=7){
  if(c.planPlaceAt([x,z],.1)===precinct){around=[x,z];break;}
 }
 assert.ok(around,'the district can still be selected outside other features');
});
test('classroom door bookmarks preserve both entrances and the existing courtyard and eaves walks',async()=>{
 const directory=crossingDirectory({campusScope:true});
 const buildings=Array.from(vm.runInContext('classroomBuildings.map(([id])=>by.get(id))',directory));
 const doors=[[48,'south-door','north-ramp'],[92,'courtyard','west-door'],[90,'east-door'],
  [91,'southwest-door','east-door','southeast-door'],[178,'eaves','west-door'],[183,'west-door'],[185,'wide-door','narrow-door']];
 for(const base of ['https://example.org/campus','file:///offline/campus.html']){
  const h=session(base,buildings);
  for(const [id,...tokens] of doors){
   h.c.select(id);await settle();
   for(const [slot,token] of tokens.entries()){
    const button=h.el(['walk-here','walk-stone','walk-south'][slot]);
    assert.equal(button.hidden||false,false);button.onclick();await settle();
    assert.equal(h.params().get('walk'),token);assert.equal(h.c.walk.id,id);
    const direct=session(h.entries.at(-1),buildings);
    assert.equal(direct.c.walk.id,id);assert.equal(direct.c.walk.walk,token);
    h.c.exitFirstPerson();await settle();
   }
  }
 }
});
test('the modeled Yannan footprint meets the Hall on the plan and leaves the east court open',()=>{
 const c=crossingDirectory({campusScope:true,yannanContact:true}),F=c.YY.Footprints;
 const by=vm.runInContext('by',c),yannan=by.get(196),hall=by.get(45),paper=yannan.properties.modelPlan;
 const raw=yannan.geometry;
 assert.equal(raw.coordinates[0].length,7);
 assert.equal(paper.coordinates[0].length,raw.coordinates[0].length+4);
 for(const x of [1,8,15,25]){
  const [a,b]=hall.geometry.coordinates[0].slice(10,12);
  const wall=a[1]+(x-a[0])*(b[1]-a[1])/(b[0]-a[0]);
  const outside=[x,wall-.02],inside=[x,wall+.02];
  assert.equal(F.inside(outside,raw),false);
  assert.equal(c.planPlaceAt(outside,.01),yannan);
  assert.equal(c.planPlaceAt(inside,.01),hall);
 }
 assert.ok(yannan.properties.modelPlanBounds[3]>324);
 for(const pt of [[-1,322.2],[29.1,318.8],[32,319.7]])assert.ok(!F.inside(pt,paper));
});
test('the public classroom directory resolves all seven buildings and their door targets',()=>{
 const c=crossingDirectory({campusScope:true});
 function results(q){
  c.filter='全部';c.$('search').value=q;c.renderCatalog();
  return c.$('place-list').children.filter(button=>button.dataset.place).map(button=>button.dataset.place);
 }
 assert.deepEqual(results('公共教学楼').sort((a,b)=>a-b),[48,90,91,92,178,183,185]);
 for(const [name,id] of [['一教',48],['老地学楼',185]])assert.ok(results(name).includes(id));
 const ids=results('公共教学楼');
 for(const id of ids){
  const p=vm.runInContext('by.get('+id+').properties',c);
  const doors=p.classroomDoors.filter(Boolean);
  assert.ok(doors.length);
  for(const d of doors){
   assert.ok(d.label&&d.visit);
   assert.ok(Math.hypot(d.p[0]-d.look[0],d.p[1]-d.look[1])>1);
  }
  const landing=new Map([[48,[29.123,59.859]],[91,[299.819,484.355]],[183,[232.811,183.529]],[185,[148.842,182.685]]]).get(id);
  if(landing){
   assert.deepEqual(Array.from(p.routeApproach),landing);
   assert.deepEqual(p.routeOrigin,p.routeApproach);
   assert(Math.hypot(...landing.map((v,i)=>v-doors[0].p[i]))>1);
  }else if(id!==92)assert.deepEqual(p.routeApproach,doors[0].p);
 }
});
test('the dining filter includes the hospital canteen and distinguishes Shaoyuan dining venues',()=>{
 const c=crossingDirectory({campusScope:true});
 function results(q,filter='食堂'){
  c.filter=filter;c.$('search').value=q;c.renderCatalog();
  return c.$('place-list').children.filter(button=>button.dataset.place);
 }
 const byId=(rows,id)=>rows.find(button=>button.dataset.place===id);
 const halls=results('');
 assert.deepEqual(halls.map(button=>button.dataset.place).sort((a,b)=>a-b),[17,46,128,133,179,180,181,190,191,196,854]);
 assert.match(byId(halls,17).innerHTML,/成府园食堂/);
 assert.match(byId(halls,190).innerHTML,/暂停供餐/);
 assert.ok(byId(results('','生活'),17));
 for(const [q,id] of [['合利屋',128],['小北面包',181],['勺园中餐厅',125],['勺园西餐厅',124],['GINKGO',124],['艺园一层',46]]){
  const match=byId(results(q),id);
  assert.ok(match,q);match.onclick();assert.equal(c.selected,id);
 }
});

for(const origin of ['https://maps.example/campus','file:///campus%20map/index.html']){
 test(origin.split(':')[0]+' dining bookmarks select the canteen, north approach and west aisle independently',async()=>{
  for(const [id,button,walk] of [[17,'walk-south','canteen'],[128,'walk-stone','east-court'],[181,'walk-here','entrance'],[133,'walk-here','entrance'],[133,'walk-stone','escalator'],[196,'walk-stone','north-court'],[196,'walk-south','west-side'],[45,'walk-south','north-court'],[45,'walk-stone','carving'],[190,'walk-here','north-road'],[854,'walk-stone','west-aisle']]){
   const h=session(origin+'?place='+id+'&hour=11');
   assert.notEqual(h.el(button).hidden,true);
   h.el(button).onclick();await settle();
   assert.equal(h.c.walk.id,id);assert.equal(h.params().get('walk'),walk);
   const reopen=session(h.entries.at(-1));
   assert.equal(reopen.c.walk.id,id);assert.equal(reopen.c.walk.walk,walk);
   h.go(-1);await settle();assert.equal(h.c.selected,id);assert.equal(h.c.state.firstPerson,false);
   h.go(1);await settle();assert.equal(h.c.walk.walk,walk);assert.equal(h.params().get('hour'),'11');
  }
  assert.equal(session(origin+'?place=133&walk=nearby').c.walk.id,133);
 });
}


test('Yannan Garden bookmarks start on each mapped approach, and the old roadside walk still reopens',async()=>{
 const {features}=JSON.parse(fs.readFileSync(path.join(__dirname,'../data/campus.json'),'utf8'));
 const places=features.filter(f=>[234,465,838].includes(f.properties.pickId));
 const west=places.find(f=>f.properties.pickId===234).geometry.coordinates;
 const south=places.find(f=>f.properties.pickId===465).geometry.coordinates;
 const gates=[
  ['walk-here','northwest-slope',west[0],west[1]],
  ['walk-stone','northeast-slope',west.at(-1),west.at(-2)],
  ['walk-south','south-entrance',south.at(-1),south.at(-2)]
 ];
 for(const base of ['https://maps.example/campus','file:///campus%20map/index.html']){
  const h=session(base+'?place=838&hour=10.5',places);
  for(const [button,token,p,look] of gates){
   assert.equal(h.el(button).hidden,false);
   h.el(button).onclick();await settle();
   assert.equal(h.params().get('walk'),token);
   const reopened=session(h.entries.at(-1),places);
   assert.equal(reopened.c.walk.id,838);
   assert.deepEqual(Array.from(reopened.c.walk.pose.p),p);
   assert.equal(reopened.c.walk.pose.yaw,Math.atan2(look[0]-p[0],p[1]-look[1]));
   assert.equal(reopened.params().get('hour'),'10.5');
   h.go(-1);await settle();assert.ok(!h.c.state.firstPerson);
   h.go(1);await settle();assert.equal(h.c.walk.walk,token);
   h.c.exitFirstPerson();await settle();
  }
  const wall=h.el('walk-north-tablet');assert.equal(wall.textContent,'沿燕南路看园墙');
  wall.onclick();await settle();assert.equal(h.params().get('walk'),'wall');
  const legacy=session(h.entries.at(-1),places);assert.equal(legacy.c.walk.id,838);assert.equal(legacy.c.walk.pose.detail,false);
  legacy.c.select(187);assert.equal(legacy.el('walk-north-tablet').hidden,true);
 }
});

test('the office pair and both portrait walks reopen at the selected sculpture',async()=>{
 const {features}=JSON.parse(fs.readFileSync(path.join(__dirname,'../data/campus.json'),'utf8'));
 const places=features.filter(f=>[54,105,764,1104,1111,1112].includes(f.properties.pickId));
 const centres=new Map(places.map(f=>[f.properties.pickId,f.properties.centre]));
 for(const base of ['https://maps.example/campus','file:///campus%20map/index.html']){
  for(const [id,button,token,label,anchor] of [
   [105,'walk-here','north-qilin','近看北侧石麒麟','north'],
   [105,'walk-south','south-qilin','近看南侧石麒麟','south'],
   [105,'walk-stone','forecourt','从广场看双麒麟','middle'],
   [1104,'walk-here','portrait','走到蔡元培像前'],
   [1111,'walk-stone','portrait','近看铜像与题字'],
   [54,'walk-south','north-lion-cub','看北狮爪下的幼狮',[-466.760,-148.210]],
   [54,'walk-north-tablet','south-lion-ball','看南狮爪下的绣球',[-466.610,-136.320]],
   [764,'walk-stone','north-lion','近看东门北石狮',[455.55,121.03]],
   [1112,'walk-stone','manuscript','近看手中的书页',[-354.05,60.06]]
  ]){
   const h=session(base+'?place='+id+'&hour=12',places);
   const action=h.el(button);
   assert.equal(action.hidden,false);assert.equal(action['aria-label'],label);
   action.onclick();await settle();
   const {north,south}=h.Y.OfficeQilinFinish.centres;
   const target=Array.isArray(anchor)?anchor:anchor==='middle'?north.map((v,i)=>(v+south[i])/2):anchor?h.Y.OfficeQilinFinish.centres[anchor]:centres.get(id);
   const [aimX,aimZ]=anchor==='north'?[-.052,.169]:anchor==='south'?[-.052,-.168]:[0,0];
   const pose=h.c.walk.pose,dx=target[0]+aimX-pose.p[0],dz=target[1]+aimZ-pose.p[1];
   assert(Math.hypot(dx,dz)>2 && Math.hypot(dx,dz)<30);
   assert(Math.abs(Math.atan2(dx,-dz)-pose.yaw)<1e-8);
   assert.equal(h.params().get('walk'),token);
   const direct=session(h.entries.at(-1),places);
   assert.equal(direct.c.walk.id,id);assert.deepEqual(Array.from(direct.c.walk.pose.p),Array.from(pose.p));
   h.go(-1);await settle();assert.equal(h.c.selected,id);assert(!h.c.state.firstPerson);
   h.go(1);await settle();assert.equal(h.c.walk.walk,token);assert.equal(h.params().get('hour'),'12');
  }
  for(const original of ['drums','paintings'])assert.equal(session(base+'?place=54&walk='+original,places).c.walk.walk,original);
  const portrait=session(base+'?place=105&walk=forecourt',places,{innerWidth:390,innerHeight:844});
  const {north,south}=portrait.Y.OfficeQilinFinish.centres;
  const setback=(north[0]+south[0])/2-portrait.c.walk.pose.p[0];
  const fieldWidth=2*setback*Math.tan(1.05/2)*390/844;
  assert(fieldWidth>Math.abs(north[1]-south[1])+3.5);
  assert.equal(session(base+'?place=1111&walk=forecourt',places).c.walk.pose.detail,false);
  assert.equal(session(base+'?place=1104&walk=nearby',places).c.walk.pose.detail,false);
 }
});

test('the Stone Boat can be picked inside its hull and the lake beside it',()=>{
 const c=crossingDirectory();
 const boat=c.YY.CAMPUS.features.find(f=>f.properties.pickId===143);
 const [x,z]=boat.properties.centre;
 for(const offset of [-5,0,5])assert.equal(c.planPlaceAt([x,z+offset],.1)?.properties.pickId,143);
 assert.equal(c.planPlaceAt([x+12,z],.1)?.properties.pickId,252);
});

test('landmark entrances reopen at their public approaches',async()=>{
 const {features}=JSON.parse(fs.readFileSync(path.join(__dirname,'../data/campus.json'),'utf8'));
 const {approachTurn,visitorStop}=session('https://maps.example/').Y.ScienceTeachingEastSteps;
 const visits=[
  [40,'walk-stone','west-ramp','从折返坡脚上行',[412.744,437.393],[412.947,441.889],'north'],
  [15,'walk-stone','northwest-porch','走到西北门斗',[225.335,268.884],[233.323,268.448],'west-porch'],
  [26,'walk-stone','east-passage','从东侧穿廊进院',[424.714,306.011],[412.714,306.857],'nearby'],
  [181,'walk-stone','north-terrace','从北侧台阶上平台',[-225.447,501.959],[-225.218,509.981],'entrance'],
  [183,'walk-stone','east-steps','从东院登上门前台阶',approachTurn,visitorStop,'nearby'],
  [133,'walk-south','south-stairs','从南门步梯上二楼',[168.2051,531.4671],[172.2762,515.7600],'entrance'],
  [7,'walk-here','south-forecourt','从南门前庭走近',[401.61554,-91.806],[401.014,-100.993],'south-forecourt'],
  [402,'walk-here','garden-gate','走到怀宁园门前',[-68.408,-340.752],[-68.796,-347.111],'garden-gate'],
  [184,'walk-here','south-forecourt','从南广场走近门厅',[328.6745,304.7934],[322.8494,288.6680],'south-forecourt'],
  [138,'walk-here','running-hall','从跑道进跑廊',[219.932,639.880],[212.242,640.267],'running-hall'],
  [248,'walk-south','northwest-gate','从西北门进场',[220.300,537.900],[223.963,537.984],'nearby']
 ];
 for(const base of ['https://maps.example/campus','file:///campus/index.html']){
  const h=session(base,features);
  for(const [id,key,token,label,start,target,legacy] of visits){
   h.c.select(id);await settle();
   const button=h.el(key);
   assert.equal(button.hidden,false);assert.equal(button.textContent,label);assert.equal(button['aria-label'],label);
   assert.equal(h.el('walk-south').hidden,key!=='walk-south');assert.equal(h.el('walk-north-tablet').hidden,true);
   if(id===248)assert.equal(h.el('walk-stone').textContent,'从跑道看旗台');
   button.onclick();await settle();
   const pose=h.c.walk.pose;
   assert.ok(Math.hypot(pose.p[0]-start[0],pose.p[1]-start[1])<.0001);
   assert.ok(Math.abs(pose.yaw-Math.atan2(target[0]-start[0],start[1]-target[1]))<.0001);
   const reopened=session(h.entries.at(-1),features);
   assert.equal(reopened.params().get('walk'),token);assert.equal(reopened.c.walk.id,id);
   assert.deepEqual([...reopened.c.walk.pose.p],[...pose.p]);
   h.go(-1);await settle();assert.equal(h.c.selected,id);assert.equal(h.c.state.firstPerson,false);
   h.go(1);await settle();assert.equal(h.c.walk.walk,token);
   h.c.exitFirstPerson();await settle();h.el('walk-here').onclick();await settle();
   assert.equal(h.params().get('walk'),legacy);
   if(id===248){h.c.exitFirstPerson();await settle();h.el('walk-stone').onclick();await settle();assert.equal(h.params().get('walk'),'flag-platform');}
   h.c.exitFirstPerson();await settle();
  }
 }
});
