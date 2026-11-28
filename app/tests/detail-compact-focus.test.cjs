// Executes production detail and navigation functions; DOM visibility is a CPU model, not native layout acceptance.
const test=require('node:test'),path=require('node:path'),fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'../..');
const src=fs.readFileSync(path.join(root,'app/src/app-v29.js'),'utf8');
const features=JSON.parse(fs.readFileSync(root+'/app/data/campus.json')).features.filter(f=>[96,195].includes(f.properties.pickId));
const feature=features.find(f=>f.properties.pickId===195);
const M=require(root+'/app/src/math.js');
function line(s,n){const q=s.split('\n').find(x=>x.startsWith('function '+n+'('));assert(q,n);return q;}
function fixture({source=src,width=390,height=844,compactHeight=180,reduced=true,weixiuCards=false}={}){
 const elements=new Map(),reads=[];let c,now=0;
 const parents={'detail-category':'detail','detail-title':'detail','detail-overview':'detail','detail-summary':'detail-overview','focus':'detail-overview','isolate':'detail-overview','detail-expand':'detail','detail-information':'detail','walk-here':'detail-information','show-plan':'detail-information','route-open':'detail-information','reference-gallery':'detail-information','detail-facts':'detail-information','detail-links':'detail-information','detail-note':'detail-information','detail-reference':'detail-information','front-view':'detail','side-view':'detail','back-view':'detail','roof-view':'detail','ne-view':'detail','detail-close':'detail','isolation-exit':'isolation-banner','walk-exit':'walk-hud','walk-start':'map-controls'};
 function el(id){if(!elements.has(id)){const classes=new Set();const e={id,hidden:false,scrollTop:0,attrs:{},value:'',style:{},classList:{contains:k=>classes.has(k),add:(...keys)=>keys.forEach(k=>classes.add(k)),remove:(...keys)=>keys.forEach(k=>classes.delete(k)),toggle(k,on){if(on===undefined)on=!classes.has(k);on?classes.add(k):classes.delete(k);return on}},setAttribute(k,v){this.attrs[k]=String(v)},getAttribute(k){return this.attrs[k]??null},toggleAttribute(k,on){if(k==='hidden')this.hidden=on;on?this.attrs[k]='':delete this.attrs[k]},focus(){if(visible(this))c.document.activeElement=this},getClientRects(){return visible(this)?[this.getBoundingClientRect()]:[]},contains(n){while(n){if(n===this)return true;n=parents[n.id]?el(parents[n.id]):null}return false},getBoundingClientRect(){if(id==='detail'){const compact=this.classList.contains('detail-compact');reads.push({compact,overviewHidden:el('detail-overview').hidden,informationHidden:el('detail-information').hidden});return{top:compact?height-65-compactHeight:height*.47,left:width-344}}return{bottom:123,top:height-40}}};elements.set(id,e)}return elements.get(id)}
 // Model only the exact hidden ancestry and map-controls display:none rules used
 // by these lifecycle paths. Production checks real DOM client rects; native QA
 // is still required for CSS/layout visibility beyond this CPU fixture.
 function visible(node){for(let n=node;n;n=parents[n.id]?el(parents[n.id]):null){if(n.hidden)return false;if(n.id==='map-controls'&&(c.state.firstPerson||(c.innerWidth<=650&&(!el('detail').hidden||!c.root.classList.contains('catalog-hidden')))))return false}return true}
 const state={firstPerson:false,isolate:0,routeEdges:new Set(),labels:true};
 c={YY:{},Math,Number,Array,performance:{now:()=>now},innerWidth:width,innerHeight:height,selected:195,by:new Map(features.map(f=>[f.properties.pickId,structuredClone(f)])),bySource:new Map(),state,orbit:{target:[20,0,30],distance:2250,yaw:0,elevation:1.05},planView:{},mode:'3d',root:el('app'),canvas:el('scene'),svg:el('plan'),$:el,document:{activeElement:null,querySelector:()=>({getBoundingClientRect:()=>({bottom:123})}),querySelectorAll:()=>[]},drawPlan(){},renderCatalog(){},renderReferenceGallery(){},credit(){},say(){},developmentReferences:false,esc:x=>String(x),bounds:f=>f.properties.bounds,point:f=>f.properties.centre,engine:{shadowDirty:false,resize(){}},window:{open(){}},route:null,routeDistance:0,routePlaying:false,keys:new Set(),lastInput:null,isolationBackup:null,ready:true,campus:{network:{}},walker:{enter:()=>true,enterNearby:()=>true,placeApproach:()=>null},walkBackup:null,walkDetached:false,syncWalkPosition(){},presets:{campus:[0,0,100,100]},D:{features},mapFrame45:()=>({w:width,h:height})};
 c.Y=c.YY;c.Y.M=M;c.Y.ASSETS={externalMaps:false};c.root.classList.add('catalog-hidden');el('detail-expand').hidden=true;el('detail-expand').attrs['aria-expanded']='true';vm.createContext(c);
 vm.runInContext(source.slice(source.indexOf('/* Time-based orbit transitions.'),source.indexOf('/* Campus viewer */')),c);
 if(weixiuCards){
  const campus=JSON.parse(fs.readFileSync(path.join(root,'app/data/campus.json')));
  for(const f of campus.features.filter(f=>f.properties.pickId>=861&&f.properties.pickId<=866)){
   c.by.set(f.properties.pickId,f);c.bySource.set(f.properties.id,f);
  }
  vm.runInContext(source.slice(source.indexOf('const flatBridge='),source.indexOf('const selectable=')),c);
 }
 const descriptions=source.indexOf('const landmarkDescriptions=');
 if(descriptions>=0)vm.runInContext(source.slice(descriptions,source.indexOf('function select(',descriptions)),c);
 c.touchPan=el('touch-pan');c.touchPan.setAttribute('aria-pressed','false');
 vm.runInContext(source.slice(source.indexOf('function touchBrowseLabel()'),source.indexOf('touchPan.onclick=')),c);
 vm.runInContext(line(source,'panelLayoutOffset'),c);c.panelOffset=new c.Y.PanelOffset(c.panelLayoutOffset());vm.runInContext(line(source,'finishPanelOffset'),c);
 c.browseCamera=new c.Y.BrowseCamera(c.orbit,{clock:()=>now,immediate:()=>reduced});
 if(source.includes('function setDetailCompact('))vm.runInContext(source.slice(source.indexOf('function setDetailCompact('),source.indexOf('function architectureView(')),c);
 for(const n of ['focusFeature','architectureView','select','closeDetail','isolate','exitIsolate'])vm.runInContext(line(source,n),c);
 vm.runInContext(source.slice(source.indexOf('function frontObservation46('),source.indexOf('function changeMode(')),c);
 vm.runInContext(source.slice(source.indexOf('function changeMode('),source.indexOf('function credit(')),c);
 vm.runInContext(source.slice(source.indexOf('function camera(){'),source.indexOf('function el(tag)')),c);
 vm.runInContext(source.slice(source.indexOf('function courtyardEntry('),source.indexOf('function syncWalkPosition(')),c);
 vm.runInContext(source.slice(source.indexOf('function fitRegion('),source.indexOf('function renderReferenceGallery(')),c);
 vm.runInContext(source.slice(source.indexOf('function setRouteDestination('),source.indexOf('function planRoute(')),c);
 vm.runInContext(line(source,'clearRoute'),c);
 c.drawLabels=()=>{};
 vm.runInContext(source.slice(source.indexOf('function syncWalkUI('),source.indexOf('function toggleTravel(')),c);
 const routeChange=source.split('\n').find(s=>s.startsWith("for(const id of ['route-from','route-to'])"));
 assert(routeChange,'route endpoint listeners');vm.runInContext(routeChange,c);
 vm.runInContext(line(source,'resize').split("window.addEventListener")[0],c);
 return {c,el,reads,visible,settle(){for(let i=0;c.browseCamera.goal&&i<240;i++){now+=16;c.browseCamera.step(now)}assert.equal(c.browseCamera.goal,null)}};
}
const diagnostics=[];
test('opening the Li Dazhao card frames the west-facing bust and stone dedication in the exposed viewport',()=>{
 const li=JSON.parse(fs.readFileSync(root+'/app/data/campus.json')).features.find(f=>f.properties.pickId===1111);
 for(const [width,height] of [[390,844],[1024,768],[1440,900]]){
  const h=fixture({width,height}),{c}=h;
  c.by.set(1111,structuredClone(li));
  vm.runInContext(src.slice(src.indexOf('const liSideCameraOverride1111='),src.indexOf('// Quality preference')),c);
  c.Y.CampusTerrain={objectHeight:()=>1.82};
  c.select(1111,true);h.settle();c.finishPanelOffset();
  const cam=c.camera(),panel=h.el('detail').getBoundingClientRect(),[x,z]=li.properties.centre;
  assert.deepEqual([cam.target[0],cam.target[2]],[x,z]);
  assert(cam.eye[0]<x-4&&cam.eye[0]>x-21&&Math.abs(cam.eye[2]-z)<.25,'looks through the clear western aisle');
  const proj=M.perspective(cam.fov,width/height,.15,6500);proj[8]=cam.offsetX;proj[9]=-cam.offsetY;
  const vp=M.multiply(proj,M.lookAt(cam.eye,cam.target));
  // Forehead, dedication and both corners of the lowest stone block in the baked scene.
  for(const pos of [[x-.15,5.499,z],[x-.482,3.73,z],[x-.78,1.94,z-.92],[x-.78,1.94,z+.92]]){
   const q=M.apply(vp,[...pos,1]),px=width*(1+q[0]/q[3])/2,py=height*(1-q[1]/q[3])/2;
   assert(px>=16&&px<=(width>650?panel.left-16:width-16));
   assert(py>=135&&py<=(width<=650?panel.top-12:height-60));
  }
 }
});
// Exact pre-compact desktop endpoints, generated from the unchanged observation fitter.
const desktopEndpoints=[{"width":1440,"height":1000,"roof":false,"offset":0,"orbit":{"target":[78,4,486.48],"distance":14.311701858270656,"yaw":1.6269991174,"elevation":0.2}},{"width":1440,"height":1000,"roof":false,"offset":1.5707963267948966,"orbit":{"target":[67.5545,9.87,486.5475],"distance":124.09165476798555,"yaw":3.1977954441894405,"elevation":0.18}},{"width":1440,"height":1000,"roof":false,"offset":3.141592653589793,"orbit":{"target":[67.5545,9.87,486.5475],"distance":129.26163574287884,"yaw":4.768591770984337,"elevation":0.18}},{"width":1440,"height":1000,"roof":true,"offset":0,"orbit":{"target":[67.5545,9.87,486.5475],"distance":143.0584060127553,"yaw":0,"elevation":1.5}},{"width":1024,"height":768,"roof":false,"offset":0,"orbit":{"target":[78,4,486.48],"distance":20.389571763727528,"yaw":1.6269991174,"elevation":0.2}},{"width":1024,"height":768,"roof":false,"offset":1.5707963267948966,"orbit":{"target":[67.5545,9.87,486.5475],"distance":166.7369943429535,"yaw":3.1977954441894405,"elevation":0.18}},{"width":1024,"height":768,"roof":false,"offset":3.141592653589793,"orbit":{"target":[67.5545,9.87,486.5475],"distance":176.9482017642353,"yaw":4.768591770984337,"elevation":0.18}},{"width":1024,"height":768,"roof":true,"offset":0,"orbit":{"target":[67.5545,9.87,486.5475],"distance":159.55763261608743,"yaw":0,"elevation":1.5}}];
function expanded(h){assert.equal(h.el('detail').classList.contains('detail-compact'),false);for(const id of ['detail-category','detail-overview','detail-information'])assert.equal(h.el(id).hidden,false);assert.equal(h.el('detail-expand').hidden,true);assert.equal(h.el('detail-expand').attrs['aria-expanded'],'true')}
function compact(h){assert.equal(h.el('detail').classList.contains('detail-compact'),true);for(const id of ['detail-category','detail-overview','detail-information'])assert.equal(h.el(id).hidden,true);assert.equal(h.el('detail-expand').hidden,false);assert.equal(h.el('detail-expand').attrs['aria-expanded'],'false')}
test('all four actual mobile view actions compact synchronously before the fitter reads panel geometry',()=>{for(const [roof,offset,id] of [[false,0,'front-view'],[false,Math.PI/2,'side-view'],[false,Math.PI,'back-view'],[true,0,'roof-view']]){const h=fixture();h.el(id).focus();h.c.architectureView(roof,offset);compact(h);assert(h.reads.length>0);assert(h.reads.every(r=>r.compact&&r.overviewHidden&&r.informationHidden));assert.equal(h.c.document.activeElement,h.el(id));}});
test('normal focus remains animated, reduced motion finishes; metadata and chosen pose basis are unchanged',()=>{for(const reduced of [true,false]){const h=fixture({reduced}),before=JSON.stringify(h.c.by.get(195));h.c.architectureView();if(!reduced)assert(h.c.browseCamera.goal);h.settle();assert.deepEqual(Array.from(h.c.orbit.target),feature.properties.frontObservation46.target);assert.equal(h.c.orbit.yaw,feature.properties.frontObservation46.yaw);assert.equal(h.c.orbit.elevation,.2);assert.equal(JSON.stringify(h.c.by.get(195)),before);}});
test('existing canonical fit puts the entrance before Education College for a range of compact panel heights',()=>{for(const [width,height] of [[390,844],[430,932]])for(const compactHeight of [150,180,220,300]){const h=fixture({width,height,compactHeight});h.c.architectureView();const cam=h.c.camera(),box=feature.properties.frontObservation46.bounds;assert(cam.eye[0]<122.068,'eye stays west of Education College source envelope');const p=M.perspective(.8,width/height,.15,6500);p[8]=cam.offsetX;p[9]=-cam.offsetY;const vp=M.multiply(p,M.lookAt(cam.eye,cam.target));let minY=Infinity,maxY=-Infinity;for(const x of[box[0],box[3]])for(const y of[box[1],box[4]])for(const z of[box[2],box[5]]){const q=M.apply(vp,[x,y,z,1]),px=(q[0]/q[3]+1)*width/2,py=(1-q[1]/q[3])*height/2;assert(px>=16&&px<=width-16);assert(py>=135&&py<=height-65-compactHeight-12);minY=Math.min(minY,py);maxY=Math.max(maxY,py)}diagnostics.push({width,height,compactHeight,distance:h.c.orbit.distance,eye:cam.eye,envelopeY:[minY,maxY]});}});
test('desktop front side back roof endpoints retain the original exact poses',()=>{for(const expected of desktopEndpoints){const h=fixture(expected);h.c.architectureView(expected.roof,expected.offset);assert.deepEqual(JSON.parse(JSON.stringify(h.c.orbit)),{...expected.orbit,fov:.8});expanded(h);assert(h.reads.every(r=>!r.compact));}});
test('expanding moves focus off its disappearing control and restores all original content',()=>{const h=fixture();h.el('reference-gallery').hidden=true;h.c.architectureView();h.el('detail-expand').focus();h.c.setDetailCompact(false);expanded(h);assert.equal(h.c.document.activeElement,h.el('detail-title'));assert.equal(h.el('reference-gallery').hidden,true);});
test('programmatic view action does not leave focus in a hidden details section',()=>{const h=fixture();h.el('walk-here').focus();h.c.architectureView(false,Math.PI/2);assert.equal(h.c.document.activeElement,h.el('side-view'));compact(h);});
test('reselect restores full contents; close focuses visible canvas; region reset cannot retain compact state',()=>{const h=fixture();h.c.architectureView();h.c.select(195,false);expanded(h);h.c.architectureView();h.el('detail-close').focus();h.c.closeDetail();expanded(h);assert.equal(h.el('detail').hidden,true);assert.equal(h.c.document.activeElement,h.c.canvas);h.c.select(195,false);h.c.architectureView();h.c.fitRegion('campus');expanded(h);assert.equal(h.el('detail').hidden,true);});
test('plan transitions and desktop resize restore the complete detail card',()=>{const h=fixture();h.c.architectureView();h.c.changeMode('plan');expanded(h);assert.equal(h.c.mode,'plan');h.c.changeMode('3d');h.c.architectureView();h.c.innerWidth=1024;h.c.resize();expanded(h);});
test('isolation entry and exit restore full detail; isolated angle views can compact again',()=>{const h=fixture();h.c.architectureView();h.c.isolate();expanded(h);assert.equal(h.c.state.isolate,195);h.c.architectureView();compact(h);h.c.exitIsolate();expanded(h);assert.equal(h.c.state.isolate,0);});
test('first-person entry closes compact detail, exit reselects the full detail card',()=>{const h=fixture();h.c.architectureView();assert.equal(h.c.enterFirstPerson(),true);expanded(h);assert.equal(h.el('detail').hidden,true);assert.equal(h.c.state.firstPerson,true);h.c.exitFirstPerson();expanded(h);assert.equal(h.el('detail').hidden,false);assert.equal(h.c.selected,195);});
test('isolation keyboard exit focuses visible heading before hiding the focused banner',()=>{for(const useCompact of [true,false]){const h=fixture();h.c.isolate();if(useCompact)h.c.architectureView();h.el('detail').scrollTop=200;h.el('isolation-exit').focus();assert.equal(h.c.document.activeElement,h.el('isolation-exit'));h.c.exitIsolate();assert.equal(h.c.document.activeElement,h.el('detail-title'));assert.equal(h.el('detail').scrollTop,0);assert(h.visible(h.c.document.activeElement));}});
test('isolation exit with closed details chooses canvas or catalogue and preserves unrelated visible focus',()=>{for(const mode of ['3d','plan']){const h=fixture();h.c.isolate();h.el('detail').hidden=true;h.c.mode=mode;h.c.canvas.hidden=mode!=='3d';h.el('isolation-exit').focus();h.c.exitIsolate(false);assert.equal(h.c.document.activeElement,mode==='3d'?h.c.canvas:h.el('catalog-toggle'));assert(h.visible(h.c.document.activeElement));}const h=fixture();h.c.isolate();h.el('isolate').focus();h.c.exitIsolate();assert.equal(h.c.document.activeElement,h.el('isolate'));});
test('first-person keyboard exit falls back from CSS-hidden walk-start to restored detail heading',()=>{const h=fixture();h.c.architectureView();h.c.enterFirstPerson();h.el('walk-exit').focus();assert.equal(h.c.document.activeElement,h.el('walk-exit'));h.c.exitFirstPerson();assert.equal(h.el('walk-start').getClientRects().length,0);assert.equal(h.c.document.activeElement,h.el('detail-title'));assert(h.visible(h.c.document.activeElement));});
test('first-person exit retains visible walk-start and uses canvas only when the return toolbar is hidden',()=>{const desktop=fixture({width:1440,height:1000});desktop.c.enterFirstPerson();desktop.el('walk-exit').focus();desktop.c.exitFirstPerson();assert(desktop.el('walk-start').getClientRects().length);assert.equal(desktop.c.document.activeElement,desktop.el('walk-start'));const mobile=fixture();mobile.el('detail').hidden=true;mobile.c.root.classList.remove('catalog-hidden');mobile.c.enterFirstPerson();mobile.el('walk-exit').focus();mobile.c.exitFirstPerson();assert.equal(mobile.el('walk-start').getClientRects().length,0);assert.equal(mobile.c.document.activeElement,mobile.c.canvas);assert(mobile.visible(mobile.c.document.activeElement));});

test('short landscape view actions compact and reset scroll while keeping side-panel projection',()=>{for(const [roof,offset]of[[false,0],[false,Math.PI/2],[false,Math.PI],[true,0]]){const h=fixture({width:844,height:390});h.el('detail').scrollTop=212;h.c.architectureView(roof,offset);compact(h);assert.equal(h.el('detail').scrollTop,0);assert.equal(h.c.camera().offsetX,.22);assert.equal(h.c.camera().offsetY,0);assert(h.reads.every(r=>r.compact));}});
test('compact eligibility includes narrow and bounded short landscape viewports',()=>{for(const [width,height,wanted]of[[650,900,true],[651,560,true],[844,390,true],[1050,560,true],[1051,560,false],[1024,768,false],[1440,1000,false],[1440,390,false]]){const h=fixture({width,height});h.c.architectureView();assert.equal(h.el('detail').classList.contains('detail-compact'),wanted,width+'x'+height);}});
test('resize retains compact disclosure between supported layouts and restores it outside them',()=>{const h=fixture();h.c.architectureView();h.c.innerWidth=844;h.c.innerHeight=390;h.c.resize();compact(h);h.c.innerWidth=390;h.c.innerHeight=844;h.c.resize();compact(h);h.c.innerWidth=1024;h.c.innerHeight=768;h.c.resize();expanded(h);});

function activeRoute(h,destination){
 const {c,el}=h;
 const route={length:100,points:[[0,0],[100,0]],nodeIds:[4,5]};
 c.route=route;c.routePlaying=true;c.routeDistance=43;c.state.routeEdges=new Set([8]);
 el('route-panel').hidden=false;el('route-to').value=String(destination);
 el('route-progress').disabled=false;el('route-play').disabled=false;
 c.syncWalkUI();assert.equal(el('route-progress').value,'430');
 return route;
}
for(const fromWalk of [false,true])test('selecting a different place clears the old route '+(fromWalk?'during a walk':'from the route panel'),()=>{
 const h=fixture(),{c,el}=h;
 c.select(195);activeRoute(h,195);
 if(fromWalk)assert.equal(c.enterFirstPerson(),true);
 c.select(96);
 assert.equal(c.state.firstPerson,false);
 assert.equal(c.selected,96);assert.equal(el('detail-title').textContent,c.by.get(96).properties.label);
 assert.equal(el('detail').hidden,false);assert.equal(el('route-panel').hidden,true);
 assert.equal(el('route-to').value,'96');
 assert.equal(c.route,null);assert.equal(c.routeDistance,0);assert.equal(c.routePlaying,false);
 assert.equal(c.state.routeEdges.size,0);assert.equal(el('route-progress').value,'0');
 assert.equal(el('route-progress').disabled,true);assert.equal(el('route-play').disabled,true);
 el('route-progress').value='430';c.syncWalkUI();
 assert.equal(el('route-progress').value,'0');assert.equal(el('walk-pause').hidden,true);
});
test('exiting a walk restores the detail while keeping the planned destination and progress',()=>{
 const h=fixture(),{c,el}=h;
 c.select(195);
 // The route panel and its destination are independent of the open detail.
 const route=activeRoute(h,96),edges=c.state.routeEdges;
 assert.equal(c.enterFirstPerson(),true);assert.equal(el('route-panel').hidden,true);
 c.exitFirstPerson();
 assert.equal(c.state.firstPerson,false);assert.equal(c.selected,195);
 assert.equal(el('detail').hidden,false);assert.equal(el('route-panel').hidden,false);
 assert.equal(el('route-to').value,'96');assert.equal(c.route,route);assert.equal(c.state.routeEdges,edges);
 assert.equal(c.routeDistance,43);assert.equal(el('route-progress').value,'430');
 assert.equal(c.routePlaying,false);assert.equal(el('route-play').disabled,false);
});
test('changing either route dropdown clears stale route and slider immediately',()=>{
 for(const endpoint of ['route-from','route-to']){
  const h=fixture(),{c,el}=h;activeRoute(h,96);
  el(endpoint).value='195';el(endpoint).onchange();
  assert.equal(c.route,null);assert.equal(c.routeDistance,0);assert.equal(c.state.routeEdges.size,0);
  assert.equal(el('route-play').disabled,true);assert.equal(el('route-progress').value,'0');
  assert.equal(el('route-panel').hidden,false);
 }
});

test('390px catalog hides restored route and environment panels while retaining the trip until selection',()=>{
 const {c,el}=fixture({width:390,height:844});
 c.drawLabels=()=>{};
 vm.runInContext(src.slice(src.indexOf('const syncDisclosure='),src.indexOf('const disclosureObserver=')),c);
 vm.runInContext(src.slice(src.indexOf("$('catalog-toggle').onclick="),src.indexOf("$('detail-close').onclick=")),c);
 vm.runInContext(src.slice(src.indexOf("$('environment-open').onclick="),src.indexOf("document.querySelectorAll('[data-close]')")),c);
 c.select(195);
 const route=activeRoute({c,el},195),edges=c.state.routeEdges;
 assert.equal(c.enterFirstPerson(),true);c.exitFirstPerson();
 assert.equal(el('route-panel').hidden,false);
 function checkOpenCatalog(){
  assert.equal(c.root.classList.contains('catalog-hidden'),false);
  assert.equal(el('catalog-toggle').attrs['aria-expanded'],'true');
  assert.equal(el('route-panel').hidden,true);assert.equal(el('environment').hidden,true);
  assert.equal(el('detail').hidden,true);assert.equal(c.route,route);assert.equal(c.state.routeEdges,edges);
  assert.equal(el('route-to').value,'195');assert.equal(c.routeDistance,43);assert.equal(el('route-progress').value,'430');
 }
 el('catalog-restore').onclick();checkOpenCatalog();
 el('catalog-collapse').onclick();el('environment-open').onclick();
 assert.equal(el('environment').hidden,false);
 el('catalog-toggle').onclick();checkOpenCatalog();
 c.select(96);
 assert.equal(el('detail').hidden,false);assert.equal(el('detail-title').textContent,c.by.get(96).properties.label);
 assert.equal(el('route-to').value,'96');assert.equal(el('route-panel').hidden,true);
 assert.equal(c.route,null);assert.equal(c.routeDistance,0);assert.equal(c.state.routeEdges.size,0);
 assert.equal(el('route-progress').value,'0');
});

test('the public Weixiu cards identify the two main bars and link the university map',()=>{
 const {c,el}=fixture({weixiuCards:true});
 for(const [id,number,neighbour] of [[863,27,26],[864,29,24]]){
  const p=c.by.get(id).properties;
  c.select(id);
  assert.equal(el('detail-title').textContent,'蔚秀园'+number+'号楼');
  assert.ok(el('detail-summary').textContent.includes(neighbour+'号楼'));
  assert.ok(el('detail-summary').textContent.includes('28号楼'));
  assert.ok(el('detail-facts').innerHTML.includes(p.architecture.summary));
  assert.match(el('detail-links').innerHTML,/isd\.pku\.edu\.cn[^"]+\.pdf/);
  assert.ok(p.aliases.some(a=>a.includes('未核名')));
 }
 assert.match(el('detail-links').innerHTML,/3341831\.htm/);
 for(const id of [861,862,865])assert.match(c.by.get(id).properties.label,/未核名/);
});

test('the public pond details show all three field references',()=>{
 const {c,el}=fixture({weixiuCards:true});c.select(866);
 const p=c.by.get(866).properties,links=el('detail-links').innerHTML;
 assert.equal(p.publicReferences.length,3);
 for(const reference of p.publicReferences)assert.ok(links.includes(reference.url),reference.title);
 assert.match(el('detail-note').textContent,/2017/);
});
