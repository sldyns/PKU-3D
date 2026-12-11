'use strict';
const { test, assert, fs, path, vm, crypto, zlib, ...H } = require('./helpers/vm-harness.cjs');
// === detail-compact-focus.test.cjs ===
{
// Executes production detail and navigation functions; DOM visibility is a CPU model, not native layout acceptance.
const root=path.resolve(__dirname,'../..'); const src=fs.readFileSync(path.join(root,'app/src/app-v29.js'),'utf8');
const features=JSON.parse(fs.readFileSync(root+'/app/data/campus.json')).features.filter(f=>[96,195].includes(f.properties.pickId)); const feature=features.find(f=>f.properties.pickId===195); const M=require(root+'/app/src/math.js');
function line(s,n){const q=s.split('\n').find(x=>x.startsWith('function '+n+'('));assert(q,n);return q;}
function fixture({source=src,width=390,height=844,compactHeight=180,reduced=true,weixiuCards=false}={}){ const elements=new Map(),reads=[];let c,now=0;
const parents={'detail-category':'detail','detail-title':'detail','detail-overview':'detail','detail-summary':'detail-overview','focus':'detail-overview','isolate':'detail-overview','detail-expand':'detail','detail-information':'detail','show-plan':'detail-information','reference-gallery':'detail-information','detail-facts':'detail-information','detail-links':'detail-information','detail-note':'detail-information','detail-reference':'detail-information','front-view':'detail','side-view':'detail','back-view':'detail','roof-view':'detail','ne-view':'detail','detail-close':'detail','isolation-exit':'isolation-banner'};
function el(id){if(!elements.has(id)){const classes=new Set();const e={id,hidden:false,scrollTop:0,attrs:{},value:'',style:{},classList:{contains:k=>classes.has(k),add:(...keys)=>keys.forEach(k=>classes.add(k)),remove:(...keys)=>keys.forEach(k=>classes.delete(k)),toggle(k,on){if(on===undefined)on=!classes.has(k);on?classes.add(k):classes.delete(k);return on}},setAttribute(k,v){this.attrs[k]=String(v)},getAttribute(k){return this.attrs[k]??null},toggleAttribute(k,on){if(k==='hidden')this.hidden=on;on?this.attrs[k]='':delete this.attrs[k]},focus(){if(visible(this))c.document.activeElement=this},getClientRects(){return visible(this)?[this.getBoundingClientRect()]:[]},contains(n){while(n){if(n===this)return true;n=parents[n.id]?el(parents[n.id]):null}return false},querySelector(){return null},getBoundingClientRect(){if(id==='detail'){const compact=this.classList.contains('detail-compact');reads.push({compact,overviewHidden:el('detail-overview').hidden,informationHidden:el('detail-information').hidden});return{top:compact?height-12-compactHeight:height*.45,left:width-334}}return{bottom:62,top:height-24}}};elements.set(id,e)}return elements.get(id)}
// Model only the exact hidden ancestry and map-controls display:none rules used
// by these lifecycle paths. Production checks real DOM client rects; native QA
// is still required for CSS/layout visibility beyond this CPU fixture.
function visible(node){for(let n=node;n;n=parents[n.id]?el(parents[n.id]):null){if(n.hidden)return false;if(n.id==='map-controls'&&(c.innerWidth<=720&&(!el('detail').hidden||!c.root.classList.contains('catalog-hidden'))))return false}return true}
const state={firstPerson:false,isolate:0,routeEdges:new Set(),labels:true};
c={YY:{},Math,Number,Array,performance:{now:()=>now},innerWidth:width,innerHeight:height,selected:195,by:new Map(features.map(f=>[f.properties.pickId,structuredClone(f)])),bySource:new Map(),state,orbit:{target:[20,0,30],distance:2250,yaw:0,elevation:1.05},planView:{},mode:'3d',root:el('app'),canvas:el('scene'),svg:el('plan'),$:el,document:{activeElement:null,querySelector:()=>({getBoundingClientRect:()=>({bottom:62})}),querySelectorAll:()=>[]},drawPlan(){},renderCatalog(){},renderReferenceGallery(){},credit(){},say(){},developmentReferences:false,esc:x=>String(x),bounds:f=>f.properties.bounds,point:f=>f.properties.centre,engine:{shadowDirty:false,resize(){}},window:{open(){}},lastInput:null,isolationBackup:null,ready:true,campus:{network:{}},presets:{campus:[0,0,100,100]},D:{features},mapFrame45:()=>({w:width,h:height})};
c.Y=c.YY;c.Y.M=M;c.Y.ASSETS={externalMaps:false};c.root.classList.add('catalog-hidden');el('detail-expand').hidden=true;el('detail-expand').attrs['aria-expanded']='true';vm.createContext(c);
vm.runInContext(source.slice(source.indexOf('/* Time-based orbit transitions.'),source.indexOf('/* Campus viewer */')),c); if(weixiuCards){ const campus=JSON.parse(fs.readFileSync(path.join(root,'app/data/campus.json')));
for(const f of campus.features.filter(f=>f.properties.pickId>=861&&f.properties.pickId<=866)){ c.by.set(f.properties.pickId,f);c.bySource.set(f.properties.id,f); }
vm.runInContext(source.slice(source.indexOf('const flatBridge='),source.indexOf('const selectable=')),c); }
const descriptions=source.indexOf('const landmarkDescriptions='); if(descriptions>=0)vm.runInContext(source.slice(descriptions,source.indexOf('function select(',descriptions)),c);
c.touchPan=el('touch-pan');c.touchPan.setAttribute('aria-pressed','false'); vm.runInContext(source.slice(source.indexOf('function touchBrowseLabel()'),source.indexOf('touchPan.onclick=')),c);
vm.runInContext(line(source,'panelLayoutOffset'),c);c.panelOffset=new c.Y.PanelOffset(c.panelLayoutOffset());vm.runInContext(line(source,'finishPanelOffset'),c);
c.browseCamera=new c.Y.BrowseCamera(c.orbit,{clock:()=>now,immediate:()=>reduced});
if(source.includes('function setDetailCompact('))vm.runInContext(source.slice(source.indexOf('function setDetailCompact('),source.indexOf('function architectureView(')),c);
for(const n of ['focusFeature','architectureView','select','closeDetail','isolate','exitIsolate'])vm.runInContext(line(source,n),c);
vm.runInContext(source.slice(source.indexOf('function frontObservation46('),source.indexOf('function changeMode(')),c); vm.runInContext(source.slice(source.indexOf('function changeMode('),source.indexOf('function credit(')),c);
vm.runInContext(source.slice(source.indexOf('function camera(){'),source.indexOf('function el(tag)')),c);
vm.runInContext(source.slice(source.indexOf('function fitRegion('),source.indexOf('function renderReferenceGallery(')),c);
c.drawLabels=()=>{};
vm.runInContext(line(source,'resize').split("window.addEventListener")[0],c);
return {c,el,reads,visible,settle(){for(let i=0;c.browseCamera.goal&&i<240;i++){now+=16;c.browseCamera.step(now)}assert.equal(c.browseCamera.goal,null)}}; }
const diagnostics=[];
test('opening the Li Dazhao card frames the west-facing bust and stone dedication in the exposed viewport',()=>{ const li=JSON.parse(fs.readFileSync(root+'/app/data/campus.json')).features.find(f=>f.properties.pickId===1111);
for(const [width,height] of [[390,844],[1024,768],[1440,900]]){ const h=fixture({width,height}),{c}=h; c.by.set(1111,structuredClone(li));
vm.runInContext(src.slice(src.indexOf('const liSideCameraOverride1111='),src.indexOf('// Quality preference')),c); c.Y.CampusTerrain={objectHeight:()=>1.82}; c.select(1111,true);h.settle();c.finishPanelOffset();
const cam=c.camera(),panel=h.el('detail').getBoundingClientRect(),[x,z]=li.properties.centre; assert.deepEqual([cam.target[0],cam.target[2]],[x,z]);
assert(cam.eye[0]<x-4&&cam.eye[0]>x-21&&Math.abs(cam.eye[2]-z)<.25,'looks through the clear western aisle'); const proj=M.perspective(cam.fov,width/height,.15,6500);proj[8]=cam.offsetX;proj[9]=-cam.offsetY;
const vp=M.multiply(proj,M.lookAt(cam.eye,cam.target));
// Forehead, dedication and both corners of the lowest stone block in the baked scene.
for(const pos of [[x-.15,5.499,z],[x-.482,3.73,z],[x-.78,1.94,z-.92],[x-.78,1.94,z+.92]]){ const q=M.apply(vp,[...pos,1]),px=width*(1+q[0]/q[3])/2,py=height*(1-q[1]/q[3])/2; assert(px>=16&&px<=(width>720?panel.left-16:width-16));
assert(py>=72&&py<=(width<=720?panel.top-12:height-60)); } } });
function expanded(h){assert.equal(h.el('detail').classList.contains('detail-compact'),false);assert.equal(h.el('detail-information').hidden,false);assert.equal(h.el('detail-expand').hidden,true);assert.equal(h.el('detail-expand').attrs['aria-expanded'],'true')}
function compact(h){assert.equal(h.el('detail').classList.contains('detail-compact'),true);assert.equal(h.el('detail-category').hidden,false);assert.equal(h.el('detail-overview').hidden,false);assert.equal(h.el('detail-information').hidden,true);assert.equal(h.el('detail-expand').hidden,false);assert.equal(h.el('detail-expand').attrs['aria-expanded'],'false')}
test('mobile portrait detail defaults to peek state and expands on pull-up with full overview visible',()=>{const h=fixture({width:390,height:844});h.c.select(195,false);compact(h);h.el('detail-expand').focus();h.c.setDetailCompact(false);expanded(h);assert.equal(h.c.document.activeElement,h.el('detail-title'));});
test('normal focus remains animated, reduced motion finishes; metadata and chosen pose basis are unchanged',()=>{for(const reduced of [true,false]){const h=fixture({reduced}),before=JSON.stringify(h.c.by.get(195));h.c.architectureView();if(!reduced)assert(h.c.browseCamera.goal);h.settle();assert.deepEqual(Array.from(h.c.orbit.target),feature.properties.frontObservation46.target);assert.equal(h.c.orbit.yaw,feature.properties.frontObservation46.yaw);assert.equal(h.c.orbit.elevation,.2);assert.equal(JSON.stringify(h.c.by.get(195)),before);}});
test('existing canonical fit puts the entrance before Education College for a range of compact panel heights',()=>{for(const [width,height] of [[390,844],[430,932]])for(const compactHeight of [150,180,220,260]){const h=fixture({width,height,compactHeight});h.c.architectureView();const cam=h.c.camera(),box=feature.properties.frontObservation46.bounds;assert(cam.eye[0]<122.068,'eye stays west of Education College source envelope');const p=M.perspective(.8,width/height,.15,6500);p[8]=cam.offsetX;p[9]=-cam.offsetY;const vp=M.multiply(p,M.lookAt(cam.eye,cam.target));for(const x of[box[0],box[3]])for(const y of[box[1],box[4]])for(const z of[box[2],box[5]]){const q=M.apply(vp,[x,y,z,1]),px=(q[0]/q[3]+1)*width/2,py=(1-q[1]/q[3])*height/2;assert(px>=16&&px<=width-16);assert(py>=72&&py<=height-12-compactHeight-12);} }});
test('desktop front side back roof endpoints stay expanded and never enter mobile peek',()=>{for(const [width,height] of [[1440,1000],[1024,768]])for(const [roof,offset] of [[false,0],[false,Math.PI/2],[false,Math.PI],[true,0]]){const h=fixture({width,height});h.c.architectureView(roof,offset);expanded(h);assert(h.reads.every(r=>!r.compact));}});
test('expanding moves focus off its disappearing control and restores all original content',()=>{const h=fixture();h.el('reference-gallery').hidden=true;h.c.architectureView();h.el('detail-expand').focus();h.c.setDetailCompact(false);expanded(h);assert.equal(h.c.document.activeElement,h.el('detail-title'));assert.equal(h.el('reference-gallery').hidden,true);});
test('programmatic view action moves focus out of hidden detail-information',()=>{const h=fixture();h.el('show-plan').focus();h.c.architectureView(false,Math.PI/2);assert.equal(h.c.document.activeElement,h.el('side-view'));compact(h);});
test('reselect restores peek on portrait, close focuses visible canvas, region reset clears compact',()=>{const h=fixture();h.c.select(195,false);compact(h);h.c.setDetailCompact(false);expanded(h);h.c.select(195,false);compact(h);h.el('detail-close').focus();h.c.closeDetail();expanded(h);assert.equal(h.el('detail').hidden,true);assert.equal(h.c.document.activeElement,h.c.canvas);h.c.select(195,false);compact(h);h.c.fitRegion('campus');expanded(h);assert.equal(h.el('detail').hidden,true);});
test('plan transitions and desktop/landscape resize restore full detail card',()=>{const h=fixture();h.c.select(195,false);compact(h);h.c.changeMode('plan');expanded(h);assert.equal(h.c.mode,'plan');h.c.changeMode('3d');h.c.architectureView();compact(h);h.c.innerWidth=844;h.c.innerHeight=390;h.c.resize();expanded(h);h.c.innerWidth=1024;h.c.innerHeight=768;h.c.resize();expanded(h);});
test('isolation entry and exit restore full detail; isolated angle views can compact again on portrait',()=>{const h=fixture();h.c.architectureView();h.c.isolate();expanded(h);assert.equal(h.c.state.isolate,195);h.c.architectureView();compact(h);h.c.exitIsolate();expanded(h);assert.equal(h.c.state.isolate,0);});
test('isolation keyboard exit focuses visible heading before hiding the focused banner',()=>{for(const useCompact of [true,false]){const h=fixture();h.c.isolate();if(useCompact)h.c.architectureView();h.el('detail').scrollTop=200;h.el('isolation-exit').focus();assert.equal(h.c.document.activeElement,h.el('isolation-exit'));h.c.exitIsolate();assert.equal(h.c.document.activeElement,h.el('detail-title'));assert.equal(h.el('detail').scrollTop,0);assert(h.visible(h.c.document.activeElement));}});
test('isolation exit with closed details chooses canvas or catalogue and preserves unrelated visible focus',()=>{for(const mode of ['3d','plan']){const h=fixture();h.c.isolate();h.el('detail').hidden=true;h.c.mode=mode;h.c.canvas.hidden=mode!=='3d';h.el('isolation-exit').focus();h.c.exitIsolate(false);assert.equal(h.c.document.activeElement,mode==='3d'?h.c.canvas:h.el('catalog-toggle'));assert(h.visible(h.c.document.activeElement));}const h=fixture();h.c.isolate();h.el('isolate').focus();h.c.exitIsolate();assert.equal(h.c.document.activeElement,h.el('isolate'));});
test('compact eligibility targets mobile portrait only while landscape uses side card',()=>{for(const [width,height,wanted]of[[390,844,true],[720,900,true],[844,390,false],[1050,560,false],[1024,768,false],[1440,1000,false]]){const h=fixture({width,height});h.c.architectureView();assert.equal(h.el('detail').classList.contains('detail-compact'),wanted,width+'x'+height);}});
test('the public Weixiu cards identify the two main bars and link the university map',()=>{ const {c,el}=fixture({weixiuCards:true}); for(const [id,number,neighbour] of [[863,27,26],[864,29,24]]){ const p=c.by.get(id).properties;
c.select(id); assert.equal(el('detail-title').textContent,'蔚秀园'+number+'号楼'); assert.ok(el('detail-summary').textContent.includes(neighbour+'号楼')); assert.ok(el('detail-summary').textContent.includes('28号楼'));
assert.ok(el('detail-facts').innerHTML.includes(p.architecture.summary)); assert.match(el('detail-links').innerHTML,/isd\.pku\.edu\.cn[^"]+\.pdf/); assert.ok(p.aliases.some(a=>a.includes('未核名'))); }
assert.match(el('detail-links').innerHTML,/3341831\.htm/); for(const id of [861,862,865])assert.match(c.by.get(id).properties.label,/未核名/); });
test('the public pond details show all three field references',()=>{ const {c,el}=fixture({weixiuCards:true});c.select(866); const p=c.by.get(866).properties,links=el('detail-links').innerHTML; assert.equal(p.publicReferences.length,3);
for(const reference of p.publicReferences)assert.ok(links.includes(reference.url),reference.title); assert.match(el('detail-note').textContent,/2017/); }); }
// === label-layout-phases.test.cjs ===
{
// Production label selection/application with synthetic projection and DOM rectangles; not browser timing.
const src=fs.readFileSync(path.resolve(__dirname,'../src/app-v29.js'),'utf8'); function harness(){ const events=[],nodes=[],clicks=[],panels={};let c; const record=(type,detail)=>events.push({type,detail});
function node(){const n={attrs:{},_style:{},_hidden:false};Object.defineProperty(n,'hidden',{get:()=>n._hidden,set(v){n._hidden=v;record(v?'hide':'write','hidden')}});for(const k of ['className','textContent','onclick'])Object.defineProperty(n,k,{get:()=>n['_'+k],set(v){n['_'+k]=v;record('write',k)}});n.style=new Proxy(n._style,{set(o,k,v){o[k]=v;record('write','style.'+k);return true}});n.setAttribute=(k,v)=>{n.attrs[k]=String(v);record('write',k)};n.getAttribute=k=>n.attrs[k]??null;return n}
for(const id of ['catalog','detail','environment','more-menu'])panels[id]={hidden:true,rect:{left:0,top:0,right:0,bottom:0},getBoundingClientRect(){record('read',id);return this.rect}};
const container={append(n){record('write','append');nodes.push(n)}};
c={ready:true,mode:'3d',selected:0,state:{labels:true,isolate:0},orbit:{distance:800,target:[0,0,0]},planView:{w:800},innerWidth:1440,innerHeight:1000,selectable:[],featured:['f2','f4'],labelNodes:new Map(),Math,root:{classList:{contains:()=>c.catalogHidden}},catalogHidden:false,$:id=>id==='labels'?container:panels[id],document:{createElement(){record('write','create');return node()}},select:(id,flag)=>clicks.push([id,flag]),Y:{Landscape42:{elevation(x,z){record('elevation',[x,z]);return c.elevation}},Dorm45Basement338:{hide(){record('dorm','hide')},draw3D(){record('dorm','draw3D')}}},elevation:0,people:[],engine:{people:{labelBoxes(){record('people',null);return c.people.map(x=>[...x])}},project(p){record('read','project');return{x:p[0],y:p[2]-p[1],visible:p[0]>=0}}}};
vm.createContext(c);vm.runInContext(src.slice(src.indexOf('function labelCandidates('),src.indexOf('let labelNodes=')),c);vm.runInContext(src.slice(src.indexOf('function drawLabels('),src.indexOf('function zoom(')),c);
function snap(){return{nodes:[...c.labelNodes].map(([id,n])=>({id,hidden:n.hidden,text:n.textContent,className:n.className,attrs:n.attrs,style:n._style})),appendOrder:nodes.map(n=>n.textContent),clicks:JSON.parse(JSON.stringify(clicks))}}
return{c,events,panels,run(){events.length=0;c.drawLabels();return JSON.parse(JSON.stringify(snap()))},click(){for(const n of c.labelNodes.values())n.onclick();return snap().clicks}}; }
function feature(i,x,y){return{properties:{id:'f'+i,pickId:i,name:i===1?'未名湖':'name'+i,label:'Label'+i,displayName:'D'+i,height:10,centre:[x,y],precinct32:i%7===0}}}
function shown(h){return [...h.c.labelNodes].filter(([,n])=>!n.hidden).map(([id])=>id)}
function assertReadPhase(h){const firstWrite=h.events.findIndex(e=>e.type==='write'||e.type==='hide'),lastRead=h.events.findLastIndex(e=>e.type==='read');assert(firstWrite>=0,'fixture must update labels');assert(lastRead>=0,'fixture must project/read layout');assert(lastRead<firstWrite,'all projection and blocker reads must precede chosen-label DOM writes')}
test('label planning finishes layout reads before updates on both creation and retained nodes',()=>{ const h=harness();h.c.featured=[];h.c.selectable=[feature(10,150,230),feature(11,420,340),feature(12,690,450)];
h.panels.detail.hidden=false;h.panels.detail.rect={left:1100,top:100,right:1400,bottom:800}; h.run();assertReadPhase(h);assert.deepEqual(shown(h),[10,11,12]);assert.equal(h.events.filter(e=>e.type==='read'&&e.detail==='detail').length,1);
const original=h.c.labelNodes.get(10);h.c.selectable[0].properties.centre=[200,240];h.run();assertReadPhase(h);assert.equal(h.c.labelNodes.get(10),original);
const firstRead=h.events.findIndex(e=>e.type==='read');assert.equal(h.events.slice(0,firstRead).filter(e=>e.type==='hide').length,0,'retained labels stay visible through layout reads so focus is preserved');
h.run();assert(!h.events.some(e=>e.type==='write'||e.type==='hide'),'an unchanged label set needs no DOM writes'); });
test('feature and panel changes between calls remain live while retained labels keep their handlers',()=>{
const h=harness();h.c.featured=[];h.c.selectable=[feature(10,150,230),feature(11,420,340)];h.run();const retained=h.c.labelNodes.get(10),handler=retained.onclick;
h.c.selectable[0].properties.centre=[210,270];h.c.selectable[0].properties.height=20;h.c.elevation=3;h.c.selected=10;
h.panels.detail.hidden=false;h.panels.detail.rect={left:380,top:290,right:470,bottom:360};h.c.selectable.push(feature(12,690,450));h.run();
assert.deepEqual(shown(h),[10,12]);assert.equal(retained.style.left,'210px');assert.equal(retained.style.top,'243px');assert.equal(retained.attrs['aria-current'],'true');assert.equal(retained.onclick,handler);
const fresh=h.c.labelNodes.get(12);assert.equal(fresh.textContent,'Label12');assert.equal(fresh.attrs['aria-label'],'查看Label12');assert.deepEqual(h.click(),[[10,true],[11,true],[12,true]]);
h.panels.detail.hidden=true;h.c.selectable=h.c.selectable.filter(f=>f.properties.pickId!==12);h.c.state.isolate=11;h.run();assert.deepEqual(shown(h),[11]);assert.equal(fresh.hidden,true); });
test('priority, collision occupancy, and mobile or desktop label budgets preserve chosen order',()=>{ for(const [width,height,limit]of[[390,1000,8],[1440,1400,18]]){
const h=harness();h.c.featured=[];h.c.innerWidth=width;h.c.innerHeight=height;h.c.selectable=Array.from({length:24},(_,i)=>feature(100+i,80+(i%2)*190,200+Math.floor(i/2)*60));h.c.selected=105;h.run();
const expected=[105,...Array.from({length:24},(_,i)=>100+i).filter(id=>id!==105)].slice(0,limit);assert.deepEqual(shown(h),expected);assert.equal(h.c.labelNodes.get(105).attrs['aria-current'],'true'); }
const h=harness();h.c.featured=[];h.c.selectable=[feature(10,150,230),feature(11,150,230),feature(12,420,340)];h.c.people=[[100,200,100,40]];h.run();assert.deepEqual(shown(h),[12],'people occupancy blocks overlapping label candidates');
h.c.people=[];h.run();assert.deepEqual(shown(h).sort((a,b)=>a-b),[10,12],'first chosen label blocks its overlapping successor'); });
test('plan, not-ready and disabled-label paths preserve their original hide and projection behavior',()=>{ const h=harness();h.c.selectable=[feature(10,150,230)];h.run();const retained=h.c.labelNodes.get(10);
h.c.mode='plan';h.run();assert.equal(retained.hidden,false);assert.deepEqual(h.events,[{type:'dorm',detail:'hide'}]);
h.c.mode='3d';h.c.ready=false;h.run();assert.equal(retained.hidden,false);assert.deepEqual(h.events,[{type:'dorm',detail:'hide'}]);
h.c.ready=true;h.c.state.labels=false;h.run();assert.equal(retained.hidden,true);assert.deepEqual(h.events.map(e=>e.type),['dorm','hide']); });
test('all points in the exact clip viewport survive the height-independent label filter',()=>{ const M=require('../src/math.js'),h=harness(),rng=M.rng(1129);let visible=0,rejected=0;
for(const aspect of [390/844,1.44])for(const elevation of [-1.52,-.4,0,.12,1.22,1.56])for(const offset of [-.35,0,.22]){ const target=[30,7,-110],eye=[30+125*Math.cos(elevation),7+125*Math.sin(elevation),-110+130*Math.cos(elevation)];
const projection=M.perspective(.72,aspect,.25,6500);projection[8]=offset;projection[9]=-.17; const m=M.multiply(projection,M.lookAt(eye,target)),contains=h.c.labelFootprint(m); for(let i=0;i<1500;i++){
const x=rng()*1100-490,z=rng()*1700-920,y=rng()*150-40; const w=m[3]*x+m[7]*y+m[11]*z+m[15],clipX=m[0]*x+m[4]*y+m[8]*z+m[12],clipY=m[1]*x+m[5]*y+m[9]*z+m[13]; const accepted=!contains||contains([x,z]);
if(w>0&&Math.abs(clipX)<=w&&Math.abs(clipY)<=w){assert(accepted);visible++;}
if(!accepted)rejected++; } }
assert(visible>1000&&rejected>1000); });
test('switching to plan, hiding and reopening 3D labels preserves the existing nodes and live order',()=>{ const h=harness();h.c.featured=[];h.c.selectable=[feature(10,150,230),feature(11,430,340)];h.run();
const label=h.c.labelNodes.get(10),handler=label.onclick; h.c.mode='plan';h.run();h.c.selected=11;h.c.state.labels=false;h.c.mode='3d';h.run(); assert.deepEqual(shown(h),[]);h.c.drawLabels();h.events.length=0;
for(let i=0;i<50;i++)h.c.drawLabels(); assert.deepEqual(h.events,[],'no repeated annotation or DOM work while hidden'); h.c.state.labels=true;h.c.selectable.reverse();h.c.selectable[0].properties.height+=8;h.run();
assert.deepEqual(Array.from(h.c.labelCandidates(),f=>f.properties.pickId),[11,10]); assert.deepEqual(shown(h),[10,11]);assert.equal(h.c.labelNodes.get(10),label);assert.equal(label.onclick,handler);
assert.equal(h.c.labelNodes.get(11).attrs['aria-current'],'true');handler();assert.deepEqual(h.click().slice(0,1),[[10,true]]); }); }
// === observation-framing.test.cjs ===
{ const source=fs.readFileSync('app/src/app-v29.js','utf8'); const start=source.indexOf('function architectureDistance46('),end=source.indexOf('function fitArchitectureView(',start);
const ctx={Math};vm.createContext(ctx);vm.runInContext(source.slice(start,end),ctx);
test('all envelope corners fit the unobscured view at front, side, rear and roof angles',()=>{ for(const aspect of [390/844,1440/1000])for(const yaw of [0,.72,Math.PI/2,Math.PI])for(const elevation of [.18,.55,1.5]){
const box=[-29,2,-7,15,31,38],target=[-5,14,13],sx=.62,sy=.24; const d=ctx.architectureDistance46(box,target,yaw,elevation,aspect,sx,sy); for(const x of [box[0],box[3]])for(const y of [box[1],box[4]])for(const z of [box[2],box[5]]){
const a=x-target[0],b=y-target[1],c=z-target[2],along=a*Math.sin(yaw)+c*Math.cos(yaw),depth=b*Math.sin(elevation)+along*Math.cos(elevation); assert.ok(d-depth>0);
assert.ok(Math.abs((a*Math.cos(yaw)-c*Math.sin(yaw))/((d-depth)*Math.tan(.4)*aspect))<=sx); assert.ok(Math.abs((b*Math.cos(elevation)-along*Math.sin(elevation))/((d-depth)*Math.tan(.4)))<=sy); } } });
test('view changes fit long wings without inheriting a blanket mobile distance',()=>{ const box=[-30,0,-4,30,8,4],target=[0,3.36,0]; const front=ctx.architectureDistance46(box,target,0,.18,390/844,.9,.24);
const side=ctx.architectureDistance46(box,target,Math.PI/2,.18,390/844,.9,.24); assert.ok(front>side*1.5);assert.ok(front<60*2.05*2.5); });
function interaction({width=1440,height=1000,observation,displayBounds,isolate=0,panelLeft=1120,panelTop=540,reducedMotion=false}={}){
const elements=new Map(),el=id=>{if(!elements.has(id))elements.set(id,{hidden:false,scrollTop:0,classList:{compact:false,contains(){return this.compact},toggle(key,on){this.compact=on}},contains:()=>false,setAttribute(){},getBoundingClientRect:()=>({left:panelLeft,top:panelTop})});return elements.get(id);};const feature={properties:{id:'test/long-wing',pickId:7,kind:'building',bounds:[-30,-6,70,25],centre:[20,9.5],height:12,frontAngle46:.4,frontElevation46:.31,...(observation===undefined?{}:{frontObservation46:observation}),...(displayBounds===undefined?{}:{displayBounds46:displayBounds})}};
const c={Math,Number,Array,selected:7,by:new Map([[7,feature]]),state:{isolate},orbit:{target:[-20,0,30],distance:2250,yaw:0,elevation:1.05},planView:{},innerWidth:width,innerHeight:height,Y:{Landscape42:{elevation:()=>2}},YY:{},$ :el,root:{classList:{contains:()=>true}},document:{querySelector:()=>({getBoundingClientRect:()=>({bottom:78})})},drawPlan(){},changeMode(next){c.browseCamera.cancel();c.mode=next;}};vm.createContext(c);
let now=0; const helperStart=source.indexOf("/* Time-based orbit transitions."),helperEnd=source.indexOf("/* Campus viewer */",helperStart);assert(helperStart>=0&&helperEnd>helperStart);
vm.runInContext(source.slice(helperStart,helperEnd),c); const panelLayout=source.split('\n').find(line=>line.startsWith('function panelLayoutOffset('));assert(panelLayout,'actual panel layout function must be present');
vm.runInContext(panelLayout,c);c.panelOffset=new c.YY.PanelOffset(c.panelLayoutOffset()); c.browseCamera=new c.YY.BrowseCamera(c.orbit,{clock:()=>now,immediate:()=>reducedMotion});
vm.runInContext(source.slice(source.indexOf('function setDetailCompact('),source.indexOf('function architectureView(')),c);
// The public buttons call the actual animated wrapper, which now precedes the pose calculators.
for(const name of ["focusFeature","architectureView"]){const line=source.split("\n").find(line=>line.startsWith(`function ${name}(`));assert(line);vm.runInContext(line,c);}
vm.runInContext(source.slice(source.indexOf('function frontObservation46('),source.indexOf('function changeMode(')),c); vm.runInContext(source.slice(source.indexOf('function camera(){'),source.indexOf('function el(')),c);
vm.runInContext('function bounds(f){return f.properties.bounds}function point(f){return f.properties.centre}',c);
const buttons=source.slice(source.indexOf("$('front-view').onclick="),source.indexOf("$('ne-view').onclick="));vm.runInContext(buttons,c);
return{c,feature,click:id=>{el(id).onclick();if(!reducedMotion)assert(c.browseCamera.goal,'actual wrapper must create a transition');for(let frames=0;c.browseCamera.goal&&frames<240;frames++){now+=16;c.browseCamera.step(now);}assert.equal(c.browseCamera.goal,null,'transition must settle');return JSON.parse(JSON.stringify(c.orbit));}};
}
const observation={target:[-18,3,11],bounds:[-23,2,9,-13,8,13],yaw:1.6,elevation:.29};
function assertScreenFit(c,box){const view=c.camera(),o=c.orbit,sy=Math.sin(o.yaw),cy=Math.cos(o.yaw),se=Math.sin(o.elevation),ce=Math.cos(o.elevation),aspect=c.innerWidth/c.innerHeight,cx=c.innerWidth*(1-(view.offsetX||0))/2,centerY=c.innerHeight*(1-(view.offsetY||0))/2,mobile=c.innerWidth<=650,rect=c.$('detail').getBoundingClientRect(),right=mobile?c.innerWidth-16:rect.left-16,bottom=mobile?rect.top-12:c.innerHeight-60;
for(const x of[box[0],box[3]])for(const y of[box[1],box[4]])for(const z of[box[2],box[5]]){const dx=x-o.target[0],dy=y-o.target[1],dz=z-o.target[2],along=dx*sy+dz*cy,depth=o.distance-dy*se-along*ce;assert.ok(depth>0);const px=cx+(dx*cy-dz*sy)/(depth*Math.tan(.4)*aspect)*c.innerWidth/2,py=centerY-(dy*ce-along*se)/(depth*Math.tan(.4))*c.innerHeight/2;assert.ok(px>=16&&px<=right,`horizontal crop ${px}`);assert.ok(py>=90&&py<=bottom,`vertical crop ${py}`);}
}
test('actual front button focuses optional entrance bounds and fits real desktop/mobile panels',()=>{
for(const layout of[{width:1440,height:1000,panelLeft:1120},{width:1024,height:768,panelLeft:680},{width:390,height:844,panelTop:470},{width:430,height:932,panelTop:550}]){const h=interaction({...layout,observation});const o=h.click('front-view');assert.deepEqual(o.target,observation.target);assert.equal(o.yaw,observation.yaw);assert.equal(o.elevation,observation.elevation);assertScreenFit(h.c,observation.bounds);assert.notEqual(h.c.orbit.target,observation.target,'do not alias metadata');h.c.orbit.target[0]++;assert.equal(observation.target[0],-18);}
const narrow=interaction({observation,panelLeft:650}).click('front-view'),wide=interaction({observation,panelLeft:1250}).click('front-view');assert.ok(narrow.distance>wide.distance,'distance follows actual available panel space'); });
test('side back roof and isolated front buttons ignore entrance framing and preserve default interaction',()=>{
for(const isolate of[0,7])for(const id of['front-view','side-view','back-view','roof-view']){if(!isolate&&id==='front-view')continue;const configured=interaction({observation,isolate}),baseline=interaction({isolate});assert.deepEqual(configured.click(id),baseline.click(id));}
const fresh=interaction({observation});fresh.click('front-view');assert.deepEqual(fresh.click('side-view'),interaction().click('side-view'),'front target must not leak into following side click'); });
test('invalid or missing observation metadata falls back atomically to default front fit',()=>{
const invalid=[null,{}, {...observation,target:[0,NaN,0]}, {...observation,target:[-18,3,Infinity]}, {...observation,target:[-18,3]}, {...observation,target:Array(3)}, {...observation,bounds:[-23,2,9,-13,8]}, {...observation,bounds:[-23,2,9,-23,8,13]}, {...observation,bounds:[-23,2,9,-24,8,13]}, {...observation,bounds:[-23,2,9,-13,Infinity,13]}, {...observation,target:[-100,3,11]}, {...observation,yaw:NaN}, {...observation,yaw:'1.6'}, {...observation,elevation:0}, {...observation,elevation:-.1}, {...observation,elevation:Math.PI/2}, {...observation,elevation:Infinity}];
const expected=interaction().click('front-view');for(const value of invalid)assert.deepEqual(interaction({observation:value}).click('front-view'),expected); }); const displayBounds=Object.freeze([-48,-5,-30,97,30,50]);
const viewButtons=['front-view','side-view','back-view','roof-view'];
test('actual view buttons include cantilevers and below-grade display extents on desktop and mobile',()=>{
for(const layout of[{width:1440,height:1000,panelLeft:1120},{width:1024,height:768,panelLeft:680},{width:390,height:844,panelTop:470},{width:430,height:932,panelTop:550}])for(const isolate of[0,7]){
const h=interaction({...layout,isolate,displayBounds}),before=JSON.stringify(h.feature);
for(const id of viewButtons){const o=h.click(id),old=interaction({...layout,isolate}).click(id);assertScreenFit(h.c,displayBounds);assert.ok(o.distance>old.distance,`${id} must include the added extent`);assert.deepEqual(o.target,old.target);assert.equal(o.yaw,old.yaw);assert.equal(o.elevation,old.elevation);}
assert.equal(JSON.stringify(h.feature),before,'view changes must not mutate source bounds or display metadata'); } });
test('entrance observation wins over display extent only on the actual front button',()=>{ for(const layout of[{width:1440,height:1000},{width:390,height:844,panelTop:470}]){ const both=interaction({...layout,observation,displayBounds});
assert.deepEqual(both.click('front-view'),interaction({...layout,observation}).click('front-view')); assertScreenFit(both.c,observation.bounds);
for(const id of viewButtons.slice(1)){assert.deepEqual(both.click(id),interaction({...layout,displayBounds}).click(id));assertScreenFit(both.c,displayBounds);} } });
test('invalid display bounds preserve legacy front side back and roof framing',()=>{
const invalid=[null,{},'[-48,-5,-30,97,30,50]',[-48,-5,-30,97,30],[-48,-5,-30,97,30,50,60],Array(6),[-48,-5,-30,97,30,undefined],[-48,-5,-30,97,30,'50'],[-48,-5,-30,97,30,NaN],[-48,-5,-30,Infinity,30,50],[-Infinity,-5,-30,97,30,50],[-48,-5,-30,-48,30,50],[-48,-5,-30,-49,30,50],[-48,30,-30,97,30,50],[-48,-5,50,97,30,50]];
for(const layout of[{width:1440,height:1000},{width:390,height:844,panelTop:470}])for(const value of invalid)for(const id of viewButtons){assert.deepEqual(interaction({...layout,displayBounds:value}).click(id),interaction(layout).click(id));}
});
test('world display bounds are not ground-offset or replaced by point-feature displayRadius',()=>{
const h=interaction({displayBounds});h.feature.properties.bounds=[20,9.5,20,9.5];h.feature.properties.displayRadius=1000;h.click('side-view');assertScreenFit(h.c,displayBounds);
const distance=h.c.orbit.distance;h.c.Y.Landscape42.elevation=()=>200;h.c.fitArchitectureView(h.feature);assert.equal(h.c.orbit.distance,distance,'already-world bounds must not acquire terrain height');
h.feature.properties.displayRadius=1;h.c.fitArchitectureView(h.feature);assert.equal(h.c.orbit.distance,distance,'explicit extent wins over fallback radius'); });
test('registered rear entrance uses only the rear button and preserves independent front observation',()=>{ const rear={target:[35,4,-2],bounds:[29,2,-5,41,9,1],yaw:3.26,elevation:.16};
for(const layout of[{width:1440,height:1000,panelLeft:1120},{width:390,height:844,panelTop:470}]){ const h=interaction({...layout,observation});h.feature.properties.backObservation46=rear;
const o=h.click('back-view');assert.deepEqual(o.target,rear.target);assert.equal(o.yaw,rear.yaw);assertScreenFit(h.c,rear.bounds);
for(const id of['front-view','side-view','roof-view'])assert.deepEqual(h.click(id),interaction({...layout,observation}).click(id));
h.c.state.isolate=7;assert.deepEqual(h.click('back-view'),interaction({...layout,observation,isolate:7}).click('back-view')); } });
test('invalid rear metadata falls back to whole-building rear view without borrowing front target',()=>{ for(const q of[null,{}, {...observation,target:[NaN,3,11]}, {...observation,bounds:[-23,2,9,-23,8,13]}, {...observation,elevation:0}]){
const h=interaction({observation});h.feature.properties.backObservation46=q; assert.deepEqual(h.click('back-view'),interaction({observation}).click('back-view')); } });
// Exercise the same actual wrappers in immediate accessibility mode as in animated mode.
test('reduced motion view buttons arrive at identical framing without queued movement',()=>{
for(const id of viewButtons){const smooth=interaction({observation,displayBounds}),immediate=interaction({observation,displayBounds,reducedMotion:true});assert.deepEqual(immediate.click(id),smooth.click(id));assert.equal(immediate.c.browseCamera.goal,null);}
});
// Reverse against unfinished input in the real smoother, including no GPU submission yet.
test('reversed zoom responds on the next frame instead of chasing the previous distance goal',()=>{ for(const firstFactor of [.5,2])for(const elapsed of [0,50]){ const {c}=interaction(),o=c.orbit,smoother=c.browseCamera;
o.distance=1000;let now=0;smoother.clock=()=>now; const anchor=JSON.stringify(o.target),yaw=o.yaw,elevation=o.elevation; smoother.zoom(firstFactor);now=elapsed;smoother.step(now); const visible=o.distance,reverseFactor=firstFactor<1?1.1:.9;
smoother.zoom(reverseFactor);const goal=visible*reverseFactor; assert.equal(smoother.goal.distance,goal,'reverse input starts from the currently visible distance'); now+=50;smoother.step(now);
assert.ok((o.distance-visible)*(reverseFactor-1)>0,'first accepted frame must move in the new direction'); assert.ok(o.distance>=Math.min(visible,goal)&&o.distance<=Math.max(visible,goal),'no overshoot');
now+=2000;smoother.step(now);assert.equal(o.distance,goal);assert.equal(smoother.goal,null); assert.equal(JSON.stringify(o.target),anchor);assert.equal(o.yaw,yaw);assert.equal(o.elevation,elevation); } }); }
// === panel-layout-transition.test.cjs ===
{ const source=fs.readFileSync(path.join(__dirname,'../src/app-v29.js'),'utf8'); function fixture(width=1440){ let now=0,available=true,detail=false,catalog=true,compact=false;
const rendered=[],labels=[],c={YY:{},qualityPreset:'high',Math,performance:{now:()=>now},innerWidth:width,innerHeight:1000, state:{firstPerson:false,time:0,routeEdges:new Set()},orbit:{target:[20,5,9.5],distance:500,yaw:.4,elevation:.31},
root:{classList:{contains:()=>!catalog}},document:{hidden:false},$:id=>({hidden:id==='detail'?!detail:true,classList:{contains:k=>k==='detail-compact'&&compact}}),canvas:{width,height:1000},
ready:true,mode:'3d',last:0,lastInput:null,lastDraw:0,frameRequest:0,animation:false,
labelTick:0,labelsPending:false,lastVisualKey:'',lastLabelCameraKey:'',browseMotion:{matches:false},pendingWheelDelta:0,orbitInertia:{vyaw:0,velev:0,lastAt:0},clearOrbitInertia(){},zoom(){},gesture:null,orbitMinElevation:()=>0,
requestAnimationFrame:()=>1,drawLabels(){labels.push({...rendered.at(-1)});}}; c.Y=c.YY;c.engine={software:false,shadowDirty:false,frameAvailable:()=>available,render:view=>rendered.push({...view})};vm.createContext(c);
const helpers=source.indexOf('/* Time-based orbit transitions.'),viewer=source.indexOf('/* Campus viewer */',helpers); assert(helpers>=0&&viewer>helpers,'production camera helper boundary');vm.runInContext(source.slice(helpers,viewer),c);
for(const name of ['panelLayoutOffset','finishPanelOffset']){const line=source.split('\n').find(s=>s.startsWith('function '+name+'('));assert(line,'production '+name);vm.runInContext(line,c);}
vm.runInContext(source.slice(source.indexOf('function camera(){'),source.indexOf('function el(tag)')),c);
c.panelOffset=new c.YY.PanelOffset(c.panelLayoutOffset());c.browseCamera=new c.YY.BrowseCamera(c.orbit,{clock:()=>now,immediate:()=>c.browseMotion.matches});
const start=source.indexOf('function tick(now){'),end=source.indexOf('\nasync function loadRenderResources',start); assert(start>=0&&end>start,'production tick boundary');vm.runInContext(source.slice(start,end),c);
return{c,rendered,labels,set(options){if('detail'in options)detail=options.detail;if('catalog'in options)catalog=options.catalog;if('compact'in options)compact=options.compact;if('available'in options)available=options.available;if('now'in options)now=options.now;},tick(t){now=t;c.tick(t)}};
}
test('camera reads never advance a panel transition, including after a pending layout change',()=>{ const h=fixture();h.tick(200);const before=JSON.stringify(h.c.camera());h.set({detail:true,now:250});
for(let i=0;i<5;i++)assert.equal(JSON.stringify(h.c.camera()),before); assert.equal(h.c.panelOffset.active,false);h.tick(260);h.tick(300); const displayed=JSON.stringify(h.c.camera()),start=h.c.panelOffset.start;h.set({now:800});
for(let i=0;i<5;i++)assert.equal(JSON.stringify(h.c.camera()),displayed); assert.equal(h.c.panelOffset.start,start);assert.equal(h.c.panelOffset.active,true); });
test('GPU queue gate prevents transition advancement; accepted frames finish exactly and return to idle',()=>{ const h=fixture();h.tick(200);h.set({detail:true,available:false});h.tick(250);
assert.equal(h.c.panelOffset.active,false);assert.equal(h.rendered.length,1); h.set({available:true});h.tick(260);assert.equal(h.c.panelOffset.offsetX,-.18);assert.equal(h.c.panelOffset.active,true);
h.tick(300);const intermediate=h.c.panelOffset.offsetX;assert(intermediate>-.18&&intermediate<.22); h.set({available:false});h.tick(350);assert.equal(h.c.panelOffset.offsetX,intermediate);
h.set({available:true});h.tick(420);assert.equal(h.c.panelOffset.offsetX,.22);assert.equal(h.c.panelOffset.active,false); const count=h.rendered.length;h.tick(620);assert.equal(h.rendered.length,count); });
test('reduced-motion close and reopen refresh labels on the changed rendered projection within 170 ms',()=>{ for(const width of [1440,390]){const h=fixture(width),axis=width>720?'offsetX':'offsetY',open=width>720?.22:.32;
h.c.browseMotion.matches=true;h.set({detail:true});h.tick(200);assert.equal(h.labels.at(-1)[axis],open); const count=h.labels.length;h.set({detail:false,catalog:false});h.tick(250);
assert.equal(h.labels.length,count+1);assert.equal(h.labels.at(-1)[axis],0);assert.equal(h.c.labelsPending,false);
h.set({detail:true});h.tick(290);assert.equal(h.labels.length,count+2);assert.equal(h.labels.at(-1)[axis],open);assert.equal(h.c.panelOffset.active,false); } });
test('pre-tick immediate finish survives queue blocking and refreshes labels on the first accepted frame',()=>{ const h=fixture();h.tick(200);h.set({detail:true});h.tick(210);h.tick(250);const count=h.labels.length;
h.c.finishPanelOffset();assert.equal(h.c.panelOffset.active,false);assert.equal(h.c.panelOffset.offsetX,.22); h.set({available:false});h.tick(260);assert.equal(h.labels.length,count);assert.notEqual(h.rendered.at(-1).offsetX,.22);
h.set({available:true});h.tick(270);assert.equal(h.labels.length,count+1);assert.equal(h.labels.at(-1).offsetX,.22);assert.equal(h.c.labelsPending,false); });
test('unchanged projection preserves the original label cadence during normal animation',()=>{ const h=fixture();h.c.animation=true;h.tick(200);const count=h.labels.length;
h.tick(230);h.tick(260);assert.equal(h.labels.length,count);assert.equal(h.rendered.length,3); h.tick(380);assert.equal(h.labels.length,count+1);assert(h.c.state.time>0); });
test('environment and more-menu popovers refresh labels on a stationary paused view without a scene submission',()=>{ const h=fixture(),get=h.c.$;let open=''; h.c.$=id=>id==='environment'||id==='more-menu'?{hidden:id!==open}:get(id);
h.tick(200);const count=h.rendered.length,n=h.labels.length; open='environment';h.tick(216);open='more-menu';h.tick(232); assert.equal(h.rendered.length,count);assert.equal(h.labels.length,n+2);
h.c.state.weather=2;h.tick(248);assert.equal(h.rendered.length,count+1); });
test('mobile portrait peek sheet uses compact offsetY=0.16 and expanded uses 0.32',()=>{ const h=fixture(390);h.c.browseMotion.matches=true;h.set({detail:true,compact:true});h.tick(200);assert.equal(h.c.panelOffset.offsetY,.16);h.set({compact:false});h.tick(230);assert.equal(h.c.panelOffset.offsetY,.32); }); }
// === place-catalog-corrections.test.cjs ===
{ const app = process.env.PKU_APP_ROOT || path.resolve(__dirname, '..'); const read = file => fs.readFileSync(path.join(app, file), 'utf8'); const run = (ctx, name) => vm.runInContext(read('src/'+name+'.js'), ctx, {filename:name+'.js'});
const html = read('index.html'), viewer = read('src/app-v29.js'); const ctx = vm.createContext({YY:{}}); for (const name of ['data','scope-v45','architecture-data','scene-package46']) run(ctx, name);
const y = ctx.YY, source = JSON.parse(read('data/campus.json')), archive = JSON.parse(JSON.stringify(y.ARCHIVE.rows)); const props = (rows, id) => rows.find(f => f.properties.pickId === id).properties;
const row = (rows, id) => rows.find(r => r.pickId === id); const raw = JSON.stringify(y.CAMPUS.rawFeatures);
const otherFeatures = () => JSON.stringify(y.CAMPUS.features.filter(f => ![7,15,22,25,26,92,154,184,402,989].includes(f.properties.pickId))); const unaffected = otherFeatures(); const geometries = y.CAMPUS.features.map(f => f.geometry);
const originalPackage = JSON.stringify(y.SCENE_PACKAGE46.campus); const correction = 'place-catalog-corrections', bio = '国际生物岛（原华腾科技大厦）', west = '承泽园西侧院落'; run(ctx, correction);
test('both source entry points retain the measured geometry and original OSM names', () => { assert.equal(props(source.features,22).label,'东北侧北部楼群东翼（名称待核）'); assert.equal(props(source.features,989).tags['name:en'],'Xiuhua Building');
assert.equal(row(archive,989).label,'绣花楼'); assert.equal(row(archive,22).label,'东北侧北部楼群东翼（名称待核）'); assert.equal(JSON.stringify(y.CAMPUS.rawFeatures),raw); assert.equal(props(y.CAMPUS.rawFeatures,989).tags.name,'绣花楼');
assert.equal(otherFeatures(),unaffected); y.CAMPUS.features.forEach((f,i) => assert.equal(f.geometry,geometries[i])); assert.equal(props(y.CAMPUS.features,989).tags.operator,'北京大学');
assert.equal(props(y.CAMPUS.features,989).tags.name,undefined); assert.equal(props(y.CAMPUS.features,22).name,'国际生物岛'); assert.equal(row(y.ARCHIVE.rows,22).label,bio); assert.equal(row(y.ARCHIVE.rows,989).label,west);
assert.equal(row(y.ARCHIVE.rows,1134).label,'绣花楼'); assert.deepEqual(Array.from(props(y.CAMPUS.features,22).frontObservation46.target),[362.37,4.28,-641.12]); });
test('the offline prepared registry resolves both source IDs to the corrected features', () => { assert.equal(JSON.stringify(y.SCENE_PACKAGE46.campus),originalPackage); const registrySource = read('src/scene-cache46.js');
const start = registrySource.indexOf('const by=new Map(Y.CAMPUS.features'); const selected = registrySource.slice(start, registrySource.indexOf('Y.sceneLoad46=', start));
const campus = vm.runInContext('(function(Y,m){'+selected+'return campus})(YY,YY.SCENE_PACKAGE46)',ctx);
for (const [id, osm, label] of [[25,'relation/14962080','理科楼群连廊与裙房'],[184,'way/444991873','英杰交流中心'],[22,'relation/14320159',bio],[989,'way/1122569396',west],[1134,'museum/clof5ghu001powlewpgvez2t9','绣花楼']]) {
const p = campus.registry.get(id).properties; assert.equal(p.id,osm); assert.equal(p.label,label); }
const saved = {campus:{places:[{id:22,name:'华腾科技大厦'},{properties:{id:'way/1122569396',name:'绣花楼'}},{id:1134,name:'绣花楼'}]}};
const legacy = vm.createContext({YY:{CAMPUS:{features:[]}, ARCHIVE:{rows:[]}, SCENE_PACKAGE46:saved, DATA:{places:{989:{name:'绣花楼'}}}}}); run(legacy,correction);
assert.deepEqual(saved.campus.places.map(p => p.label || p.properties?.label || p.name), [bio,west,'绣花楼']); assert.equal(legacy.YY.DATA.places[989].label,west); });
test('the source and offline viewers register metadata before building their searchable lists and route menu', () => { const script = '<script data-runtime-only src="src/'+correction+'.js"></script>'; const at = html.indexOf(script);
assert.ok(at > html.indexOf('src/scene-package46.js') && at < html.indexOf('src/app-v29.js')); const entries = new Map();
const element = () => ({dataset:{},children:[],setAttribute(){},append(v){this.children.push(v);},replaceChildren(f){this.children=f.children;}});
const $ = key => {if (!entries.has(key)) entries.set(key,element());return entries.get(key);}; const ui = vm.createContext({D:y.CAMPUS, $, filter:'全部', selected:0, featured:[], esc:s=>s,
document:{createElement:element,createDocumentFragment:element}}); const slice = (from,to) => viewer.slice(viewer.indexOf(from),viewer.indexOf(to,viewer.indexOf(from)));
vm.runInContext(slice('const selectable=','\n') + '\n' + slice('function title(f)','const landmarkDescriptions'),ui); const search = text => { $('search').value=text; vm.runInContext('renderCatalog()',ui);
return $('place-list').children.map(button => [button.dataset.place,button.innerHTML]); }; for (const alias of ['国际生物岛','华腾科技大厦','北化国际生物岛','科方孵化器','东北侧北部楼群东翼']) { const results = search(alias);
assert.ok(results.some(([id,html])=>id===22 && html.includes(bio)),alias); }
for (const [text,id] of [[west,989],['绣花楼',1134],['英杰（范围待核）',184],['阳光厅',184],['月光厅',184],['理科楼连接段',25],['理科2号楼',26]]) { assert.deepEqual(search(text).map(item=>item[0]),[id], text); }
const link = props(y.CAMPUS.features,25), centre = props(y.CAMPUS.features,184); assert.equal(link.relatedPlaceId, centre.pickId); assert.equal(centre.label, '英杰交流中心'); assert.match(link.scopeNote, /理科三号楼/);
assert.match(centre.scopeNote, /一、二层的部分空间/); assert.equal(row(y.ARCHIVE.rows,184).label, centre.label); assert.equal(row(y.ARCHIVE.rows,25).label, link.label); assert.match(centre.publicReferences[0].url,/4378/);
assert.match(viewer,/\$\('detail-title'\)\.textContent=p\.label/); });
test('the teaching building card and lazy photo dialog use the verified north and west elevations', () => { const p = props(y.CAMPUS.features, 92); assert.match(p.architecture.summary, /东北角北墙.*西立面北端有四组通高窗/);
assert.match(p.scopeNote, /屋|坡顶/); assert.match(p.scopeNote, /仍按影像估计/); assert.match(p.publicReferences[0].url, /pkuef.org\/info\/1034\/4372/); assert.match(p.publicReferences[1].url, /brdr.com.cn/);
assert.match(viewer, /建筑形制<\/dt><dd>\$\{esc\(p\.architecture\.summary\)/); assert.match(viewer, /\$\('detail-note'\)\.textContent=p\.scopeNote/);
assert.match(viewer, /developmentReferences\?\(p\.references\|\|\[\]\):\(p\.publicReferences\|\|\[\]\)/); const directory = 'https://www.brdr.com.cn/uploads/150420/';
const urls = [directory+'26-150420093304b2.jpg', directory+'26-1504200933552M.jpg', directory+'26-150420093414940.jpg', 'https://cetl.pku.edu.cn/peking/cetl/view1/jiaoxuezhicheng/pic/15.jpg',
'https://photo.tuchong.com/493/f/133179.jpg', 'https://photo.tuchong.com/493/f/412905.jpg', 'example.jpg']; const stored = urls.map((url,key)=>({url,key,title:'未修正来源标题',direction:'未修正来源方位'}));
const buttons = stored.map((_,i)=>({dataset:{photo:String(i)}})); const elements = new Map(); let opens = 0; function $(key) {
if (!elements.has(key)) elements.set(key,{querySelectorAll:()=>buttons,showModal(){opens++;},replaceChildren(){}}); return elements.get(key); }
const media = {places:{92:stored},images:urls.map((_,i)=>'image-'+i)}; const ui = vm.createContext({$,YY:{},developmentReferences:true,esc:v=>v,p}); const start = viewer.indexOf('function renderReferenceGallery(');
vm.runInContext(viewer.slice(start,viewer.indexOf('function frontObservation46(',start)),ui);
// The optional local gallery arrives after the place catalogue has been corrected.
ui.YY.REFERENCE_GALLERY = media; vm.runInContext('renderReferenceGallery(p)',ui); for (const [index,re] of [/北立面/,/西立面/,/西立面北端/,/北立面/,/西立面/,/内院/,/未修正来源标题/].entries()) { buttons[index].onclick();
assert.match($('photo-title').textContent,re); assert.equal($('photo-large').alt,$('photo-title').textContent); assert.equal($('photo-large').src,'image-'+index); assert.equal($('photo-source').href,urls[index]);
assert.ok($('reference-gallery').innerHTML.includes('alt="'+$('photo-title').textContent+'"')); if ([0,3].includes(index)) assert.match($('photo-caption').textContent,/北侧道路/);
if (index===6) assert.match($('photo-caption').textContent,/未修正来源方位/); }
assert.equal(opens,stored.length); assert.ok(stored.every(photo=>photo.title==='未修正来源标题')); ui.developmentReferences = false; vm.runInContext('renderReferenceGallery(p)',ui); assert.equal($('reference-gallery').hidden,true); });
test('the connector label is on its horizontal wing and the centre opens on its signed frontage',()=>{ const link=props(y.CAMPUS.features,25),venue=props(y.CAMPUS.features,184); assert.deepEqual(Array.from(link.labelPoint),[343,248]);
assert.deepEqual(Array.from(link.centre),Array.from(props(source.features,25).centre)); assert.equal(link.labelHeight,13.5); assert.deepEqual(Array.from(venue.focusObservation46.target),[322.8,4.6,287.67]);
assert.equal(venue.frontObservation46.yaw,venue.focusObservation46.yaw); assert.ok(venue.publicReferences.some(ref=>ref.url.endsWith('#page=124'))); assert.match(viewer,/\[x,z\]=p\.labelPoint\|\|p\.centre/);
assert.match(viewer,/anchor=p\.labelPoint\|\|p\.centre,\[x,z\]=anchor/); });
test('documented entrances are described separately from unsurveyed interiors',()=>{ for(const [id,text] of [[7,'沥青前庭'],[154,'绕过石盆'],[402,'怀宁园']]){ const place=props(y.CAMPUS.features,id);
assert.ok(place.architecture.summary.includes(text)); assert.equal(place.architecture.summary,row(y.ARCHIVE.rows,id).description); assert.ok(place.references[0].url.startsWith('https://')); }
const gate=props(y.CAMPUS.features,402); assert.ok(gate.aliases.includes('怀宁园')); assert.ok(gate.scopeNote.includes('院内楼房')); }); }
// === place-history.test.cjs ===
{ const read=name=>fs.readFileSync(path.join(__dirname,'../src',name),'utf8'); const app=read('app-v29.js'),historySource=read('place-history.js');
const restore=app.slice(app.indexOf('function restorePlaceAddress('),app.indexOf('Y.placeAddress=Y.PlaceHistory.create('));
function session(entry,extraPlaces=[],viewport={innerWidth:1280,innerHeight:800}){ const entries=[entry],listeners={},buttons={},restored=[]; let index=0; const browser={location:{href:entry},addEventListener:(k,fn)=>{listeners[k]=fn;},
history:{state:{host:'viewer'},pushState(state,_,url){ assert.deepEqual(state,{host:'viewer'}); if(url.startsWith('file:'))assert.equal(url.split('#')[0],entry.split('#')[0]); entries.splice(++index,Infinity,url);browser.location.href=url;
},replaceState(_,__,url){entries[index]=url;browser.location.href=url;}}};
const Y={},state={firstPerson:false},places=new Map([17,128,133,181,144,195,196,134,45,154,187,190,294,390,472,842,854].map(id=>[id,{properties:{kind:'building'}}]));
for(const f of extraPlaces)places.set(f.properties.pickId,f); const el=id=>buttons[id]||=({setAttribute(k,v){this[k]=v;}});
const c=vm.createContext({...viewport,YY:Y,Y,URL,URLSearchParams,queueMicrotask,$:el,by:places,engine:{},state,selected:0,
root:{dataset:{ready:'true'},classList:{add(){}}},focusFeature(feature){c.focused=feature.properties.pickId;c.focusCentre=feature.properties.centre;},
scenicViews:{lake:{}},finishPanelOffset(){},openScenicView(){},architectureView(){Y.placeAddress.change(c.selected,'','roof');},
select(id){c.selected=id;Y.placeAddress.change(id);return id;}, closeDetail(){c.selected=0;Y.placeAddress.change();} });
vm.runInContext(historySource,c);vm.runInContext(restore,c);
Y.placeAddress=Y.PlaceHistory.create(browser,(params,initial)=>{restored.push(initial);c.restorePlaceAddress(params,initial);}); Y.placeAddress.start(); return {c,Y,entries,restored,el,params:()=>Y.placeAddress.params(),
go(by){index+=by;browser.location.href=entries[index];listeners.popstate({});}}; }
const settle=()=>new Promise(resolve=>queueMicrotask(resolve));
test('a place link still opens its card when only the map is available or carries a legacy walk param',()=>{ const h=session('https://maps.example/'); h.c.root.dataset.ready='plan-only'; h.c.engine=undefined;
h.c.restorePlaceAddress(new URLSearchParams('place=144&walk=porch'),false); assert.equal(h.c.selected,144); });
for(const origin of ['https://maps.example/campus','file:///campus%20map/index.html'])
test(origin.split(':')[0]+' restores cards and browser history navigation cleanly',async()=>{ const h=session(origin+'?place=144&hour=13.5&lang=zh#notes'); assert.equal(h.c.selected,144);
h.c.select(195);await settle();assert.equal(h.params().get('place'),'195');assert.equal(h.params().get('hour'),'13.5');assert.equal(h.params().get('lang'),'zh');assert(new URL(h.entries.at(-1)).hash.startsWith('#notes'));
h.c.select(134);await settle();assert.equal(h.params().get('place'),'134');
h.c.closeDetail();await settle();assert.equal(h.params().get('place'),null);
h.go(-1);await settle();assert.equal(h.c.selected,134); });
test('an empty first view stays empty and legacy walk query params normalize cleanly',async()=>{ const h=session('https://maps.example/?place=195&walk=bogus&hour=10');
assert.equal(h.entries.length,1);assert.equal(h.params().get('walk'),null);assert.equal(h.c.selected,195); const empty=session('https://maps.example/?utm_source=map');assert.equal(empty.c.selected,0);assert.equal(empty.entries.length,1);
empty.c.select(195);empty.c.closeDetail();await settle();assert.equal(empty.entries.length,1); });
function crossingDirectory({campusScope=false,yannanContact=false,healthWalk=false}={}){
const el=()=>({dataset:{},children:[],setAttribute(){},append(child){this.children.push(child);},replaceChildren(fragment){this.children=fragment.children;}}); const elements={},document={createElement:el,createDocumentFragment:el};
const c=vm.createContext({YY:{},document,filter:'园林',selected:0,$:id=>elements[id]||=(el()),select(id){c.selected=id;}}); vm.runInContext(read('data.js'),c);vm.runInContext(read('footprints.js'),c);
if(campusScope)vm.runInContext(read('scope-v45.js'),c); if (healthWalk || yannanContact) H.loadScripts(c, ['math.js', 'geometry.js', 'm2c2-runtime-live-east.js']);
vm.runInContext("const Y=YY,D=Y.CAMPUS,F=Y.Footprints,by=new Map(D.features.map(f=>[f.properties.pickId,f])),bySource=new Map(D.features.map(f=>[f.properties.id,f]));",c); const part=(a,b)=>app.slice(app.indexOf(a),app.indexOf(b));
vm.runInContext(part('const featured=','const landmarkDescriptions=')+part('function planPlaceAt(','function pointerUp('),c); return c; }
test('the teaching promenade remains visible scenery across searches and map hit tests',()=>{ const c=crossingDirectory({healthWalk:true});
const ids=new Set([36,88]),roads=c.YY.CAMPUS.features.filter(f=>ids.has(f.properties.pickId)); assert.equal(roads.length,2); for(const text of ['理教西路','二教西路','健康步道']){ c.$('search').value=text;c.renderCatalog();
assert.ok(c.$('place-list').children.every(b=>!ids.has(b.dataset.place))); }
for(const line of c.YY.TeachingHealthWalk.mapLines){ const [a,b]=line.geometry.coordinates;
const mid=[(a[0]+b[0])/2,(a[1]+b[1])/2]; assert.ok(!ids.has(c.planPlaceAt(mid,.15)?.properties.pickId)); }
c.state={firstPerson:false}; vm.runInContext(app.slice(app.indexOf('function select('),app.indexOf('function closeDetail(')),c); for(const road of roads)assert.equal(c.select(road.properties.pickId),undefined); assert.equal(c.selected,0);
}); for(const page of ['https://maps.example/campus','file:///campus/index.html']){
test('old road links keep a camera focus with no selected place on '+page.split(':')[0],()=>{ const roads=[36,88].map(pickId=>({properties:{pickId,kind:'road'}})); for(const f of roads){
const id=f.properties.pickId,entry=page+'?hour=14&place='+id,h=session(entry,roads); assert.equal(h.c.focused,id);assert.equal(h.c.selected,0);assert.equal(h.entries.length,1);
assert.equal(h.params().get('place'),String(id));assert.equal(h.params().get('hour'),'14'); }
const corrected={properties:{kind:'road',pickId:160,centre:[0,0],modelPlanBounds:[-30,-10,-2,4]}}; const link=session(page+'?place=160',[corrected]); assert.deepEqual(Array.from(link.c.focusCentre),[-16,-3]);assert.equal(link.c.selected,0);
assert.deepEqual(corrected.properties.centre,[0,0]); }); }
test('the southeast span is selectable from the directory and its mapped width over water',()=>{ const c=crossingDirectory(); const bridge=c.YY.CAMPUS.features.find(f=>f.properties.pickId===472);
assert.equal(bridge.properties.label,'朗润园东南桥');assert.equal(bridge.properties.category,'园林'); c.$('search').value='园名石';c.renderCatalog(); const button=c.$('place-list').children.find(b=>b.dataset.place===472);
assert(button);button.onclick();assert.equal(c.selected,472);
const [a,b]=bridge.geometry.coordinates,L=Math.hypot(a[0]-b[0],a[1]-b[1]); const along=(t,w)=>[a[0]+(b[0]-a[0])*t-(b[1]-a[1])*w/L,a[1]+(b[1]-a[1])*t+(b[0]-a[0])*w/L];
for(const t of [.1,.5,.9])for(const w of [-1.9,0,1.9])assert.equal(c.planPlaceAt(along(t,w),.1),bridge); assert.notEqual(c.planPlaceAt(along(.5,3),.1),bridge); assert.equal(c.planPlaceAt(along(.5,3),2),bridge);
assert.notEqual(c.planPlaceAt(along(.5,6),100),bridge); });
test('both Weixiu spans can be found and picked on the plan',()=>{ const c=crossingDirectory(),features=c.YY.CAMPUS.features; c.$('search').value='板桥';c.renderCatalog();
for(const [id,other] of [[921,943],[943,921]]){ const span=features.find(f=>f.properties.pickId===id);
const p=span.properties,button=c.$('place-list').children.find(b=>b.dataset.place===id); assert(button);button.onclick();assert.equal(c.selected,id); assert.equal(p.pairedBridge,other);
const [a,b]=span.geometry.coordinates; assert.equal(c.planPlaceAt([(a[0]+b[0])/2,(a[1]+b[1])/2],.1),span); } });
test('dining hall footprints can be picked inside the larger west dormitory district',()=>{ const c=crossingDirectory({campusScope:true}); const by=vm.runInContext('by',c); for(const id of [46,124,125,128,181,190,191]){
const f=by.get(id),q=f.properties.centre; assert.ok(c.YY.Footprints.inside(q,f.geometry),'footprint '+id); assert.equal(c.planPlaceAt(q,.1)?.properties.pickId,id); }
const precinct=by.get(844),area=precinct.properties.bounds; let around; for(let x=area[0];x<area[2]&&!around;x+=7)for(let z=area[1];z<area[3];z+=7){ if(c.planPlaceAt([x,z],.1)===precinct){around=[x,z];break;} }
assert.ok(around,'the district can still be selected outside other features'); });
test('the modeled Yannan footprint meets the Hall on the plan and leaves the east court open',()=>{ const c=crossingDirectory({campusScope:true,yannanContact:true}),F=c.YY.Footprints;
const by=vm.runInContext('by',c),yannan=by.get(196),hall=by.get(45),paper=yannan.properties.modelPlan; const raw=yannan.geometry; assert.equal(raw.coordinates[0].length,7);
assert.equal(paper.coordinates[0].length,raw.coordinates[0].length+4); for(const x of [1,8,15,25]){ const [a,b]=hall.geometry.coordinates[0].slice(10,12); const wall=a[1]+(x-a[0])*(b[1]-a[1])/(b[0]-a[0]);
const outside=[x,wall-.02],inside=[x,wall+.02]; assert.equal(F.inside(outside,raw),false); assert.equal(c.planPlaceAt(outside,.01),yannan); assert.equal(c.planPlaceAt(inside,.01),hall); }
assert.ok(yannan.properties.modelPlanBounds[3]>324); for(const pt of [[-1,322.2],[29.1,318.8],[32,319.7]])assert.ok(!F.inside(pt,paper)); });
test('the public classroom directory resolves all seven buildings and their door targets',()=>{ const c=crossingDirectory({campusScope:true}); function results(q){ c.filter='全部';c.$('search').value=q;c.renderCatalog();
return c.$('place-list').children.filter(button=>button.dataset.place).map(button=>button.dataset.place); }
assert.deepEqual(results('公共教学楼').sort((a,b)=>a-b),[48,90,91,92,178,183,185]); for(const [name,id] of [['一教',48],['老地学楼',185]])assert.ok(results(name).includes(id)); });
test('the dining filter includes the hospital canteen and distinguishes Shaoyuan dining venues',()=>{ const c=crossingDirectory({campusScope:true}); function results(q,filter='食堂'){ c.filter=filter;c.$('search').value=q;c.renderCatalog();
return c.$('place-list').children.filter(button=>button.dataset.place); }
const byId=(rows,id)=>rows.find(button=>button.dataset.place===id); const halls=results(''); assert.deepEqual(halls.map(button=>button.dataset.place).sort((a,b)=>a-b),[17,46,128,133,179,180,181,190,191,196,854]);
assert.match(byId(halls,17).innerHTML,/成府园食堂/); assert.match(byId(halls,190).innerHTML,/暂停供餐/); assert.ok(byId(results('','生活'),17)); for(const [q,id] of [['合利屋',128],['小北面包',181],['勺园中餐厅',125],['勺园西餐厅',124],['GINKGO',124],['艺园一层',46]]){
const match=byId(results(q),id); assert.ok(match,q);match.onclick();assert.equal(c.selected,id); } });
test('the Stone Boat can be picked inside its hull and the lake beside it',()=>{ const c=crossingDirectory(); const boat=c.YY.CAMPUS.features.find(f=>f.properties.pickId===143); const [x,z]=boat.properties.centre;
for(const offset of [-5,0,5])assert.equal(c.planPlaceAt([x,z+offset],.1)?.properties.pickId,143); assert.equal(c.planPlaceAt([x+12,z],.1)?.properties.pickId,252); }); }
// === rendered-label-camera.test.cjs ===
{
// Real camera/tick/label functions with a simulated GPU gate and the production math/project functions.
const root=path.resolve(__dirname,'../..'); const source=fs.readFileSync(path.join(root,'app/src/app-v29.js'),'utf8');
const campus=JSON.parse(fs.readFileSync(root+'/app/data/campus.json')),M=require(root+'/app/src/math.js'),engineSource=fs.readFileSync(root+'/app/src/engine.js','utf8');
const line=(s,n)=>{const q=s.split('\n').find(l=>l.startsWith('function '+n+'('));assert(q,n);return q};
function fixture(){let available=true,now=0;const elements=new Map(),data=structuredClone(campus),f=data.features.find(f=>f.properties.pickId===195).properties;
const el=id=>{if(!elements.has(id))elements.set(id,{hidden:true,style:{},children:[],append(n){this.children.push(n)},getBoundingClientRect:()=>({left:1120,right:1440,top:540,bottom:930})});return elements.get(id)};
const c={YY:{},qualityPreset:'high',M,Math,Number,Array,Map,Set,D:data,performance:{now:()=>now},innerWidth:1440,innerHeight:1000,canvas:{width:1440,height:1000,clientWidth:1440,clientHeight:1000},state:{firstPerson:false,labels:true,isolate:0,selected:195,routeEdges:new Set(),time:0},selected:195,orbit:{target:[f.centre[0],f.height*.42,f.centre[1]],distance:400,yaw:.4,elevation:.45},planView:{w:500},mode:'3d',root:{classList:{contains:()=>true},querySelector:()=>null},$:el,document:{hidden:false,createElement:()=>({hidden:false,style:{},attrs:new Map(),setAttribute(k,v){this.attrs.set(k,String(v))},getAttribute(k){return this.attrs.get(k)??null}})},ready:true,last:0,lastDraw:0,labelTick:0,animation:false,routePlaying:false,route:null,routeDistance:0,browseMotion:{matches:false},keys:new Set(),pendingWheelDelta:0,orbitInertia:{vyaw:0,velev:0,lastAt:0},clearOrbitInertia(){},zoom(){},gesture:null,orbitMinElevation:()=>0,requestAnimationFrame:()=>1,select(){},pauseTravel(){},syncWalkUI(){},syncWalkPosition(){},drawPlan(){},labelDraws:0,renders:[]};
c.Y=c.YY;c.Y.Dorm45Basement338={hide(){c.labelDraws++},draw3D(){}}; vm.createContext(c);vm.runInContext(source.slice(source.indexOf('/* Time-based orbit transitions.'),source.indexOf('/* Campus viewer */')),c);
vm.runInContext(line(source,'panelLayoutOffset'),c);c.panelOffset=new c.Y.PanelOffset(c.panelLayoutOffset());vm.runInContext(line(source,'finishPanelOffset'),c);vm.runInContext(source.slice(source.indexOf('function camera(){'),source.indexOf('function el(tag)')),c);
c.browseCamera=new c.Y.BrowseCamera(c.orbit,{clock:()=>now,immediate:()=>c.browseMotion.matches});
vm.runInContext(source.split('\n').find(l=>l.startsWith('const featured=')),c);vm.runInContext(source.split('\n').find(l=>l.startsWith('const selectable=')),c);
vm.runInContext(source.slice(source.indexOf('function labelCandidates('),source.indexOf('function zoom(')),c);
const projectMethod=engineSource.match(/^ project\(p,[\s\S]*?\n \}/m);assert(projectMethod);vm.runInContext('function '+projectMethod[0].trim(),c);
c.engine={software:false,shadowDirty:false,canvas:c.canvas,frameAvailable:()=>available,render(view){this.camera=JSON.parse(JSON.stringify(view));const d=Math.hypot(...M.sub(view.eye,view.target)),p=M.perspective(view.fov||.8,c.canvas.width/c.canvas.height,M.clamp(d*.012,.15,18),Math.max(6500,d*2.3));p[8]=view.offsetX||0;p[9]=-(view.offsetY||0);this.vp=M.multiply(p,M.lookAt(view.eye,view.target,view.up||[0,1,0]));c.renders.push(JSON.parse(JSON.stringify(view)))}};c.engine.project=c.project.bind(c.engine);
vm.runInContext(source.slice(source.indexOf('const noWalkRoute=new Set();'),source.indexOf('\nasync function loadRenderResources')),c);
return{c,el,tick(t){now=t;c.tick(t)},available(on){available=on},nodes:()=>vm.runInContext('labelNodes',c),assertAligned(){let count=0;for(const[id,n]of vm.runInContext('labelNodes',c)){if(n.hidden)continue;const p=data.features.find(f=>f.properties.pickId===id).properties,q=c.engine.project([p.centre[0],p.height+4,p.centre[1]]),error=Math.hypot(parseFloat(n.style.left)-q.x,parseFloat(n.style.top)-q.y);assert(error<1,'label drift '+p.label+' '+error);count++}return count}};
}
test('accepted direct-camera movement synchronizes actual DOM labels inside the former 170ms gap',()=>{const h=fixture();h.tick(200);assert(h.assertAligned()>0);const n=h.c.labelDraws;h.c.orbit.target[0]+=12;h.tick(216);assert(h.assertAligned()>0);assert.equal(h.c.labelDraws,n+1);h.c.orbit.yaw+=.08;h.tick(232);h.assertAligned();});
test('queue-blocked input never advances label positions or the rendered tracker',()=>{const h=fixture();h.tick(200);const before=JSON.stringify([...h.nodes()].map(([id,n])=>[id,n.hidden,n.style.left,n.style.top])),n=h.c.labelDraws,r=h.c.renders.length;h.available(false);h.c.orbit.target[0]+=12;h.tick(216);assert.equal(h.c.labelDraws,n);assert.equal(h.c.renders.length,r);assert.equal(JSON.stringify([...h.nodes()].map(([id,n])=>[id,n.hidden,n.style.left,n.style.top])),before);h.assertAligned();h.available(true);h.tick(232);assert.equal(h.c.labelDraws,n+1);h.assertAligned();});
test('actual BrowseCamera goal stays aligned through every rendered frame and the exact settling frame',()=>{const h=fixture();h.tick(200);h.c.browseCamera.focus(()=>{h.c.orbit.target=[78,4,486.48];h.c.orbit.distance=32.095656756331465;h.c.orbit.yaw=1.6269991174;h.c.orbit.elevation=.2});let t=200,n=h.c.labelDraws,r=h.c.renders.length;for(let i=0;h.c.browseCamera.goal&&i<240;i++){t+=16;h.tick(t);if(h.c.renders.length>r){assert.equal(h.c.labelDraws,n+1);h.assertAligned();n=h.c.labelDraws;r=h.c.renders.length}}assert.equal(h.c.browseCamera.goal,null);assert.equal(h.c.orbit.distance,32.095656756331465);const settledCount=h.c.labelDraws;h.tick(t+16);h.tick(t+200);assert.equal(h.c.labelDraws,settledCount);assert.equal(h.c.renders.length,r);});
test('ordinary animated stationary frames retain 170ms cadence and deferred idle labels flush once',()=>{const h=fixture();h.c.animation=true;h.tick(200);const n=h.c.labelDraws;for(const t of[216,250,300,360])h.tick(t);assert.equal(h.c.labelDraws,n);h.tick(380);assert.equal(h.c.labelDraws,n+1);h.tick(400);h.c.animation=false;h.tick(560);assert.equal(h.c.labelDraws,n+2);const r=h.c.renders.length;h.tick(800);assert.equal(h.c.labelDraws,n+2);assert.equal(h.c.renders.length,r);});
test('reduced-motion panel projection and direct panel finish still refresh after accepted render',()=>{const h=fixture();h.tick(200);h.c.browseMotion.matches=true;h.el('detail').hidden=false;h.tick(216);assert.equal(h.c.labelDraws,2);h.assertAligned();h.el('detail').hidden=true;h.c.finishPanelOffset();h.available(false);h.tick(232);assert.equal(h.c.labelDraws,2);h.available(true);h.tick(248);assert.equal(h.c.labelDraws,3);h.assertAligned();});
test('resize and hidden/lifecycle pose changes refresh on first accepted render',()=>{const h=fixture();h.tick(200);Object.assign(h.c.canvas,{width:1300,height:950,clientWidth:1300,clientHeight:950});h.c.innerWidth=1300;h.c.innerHeight=950;h.tick(216);assert.equal(h.c.labelDraws,2);h.assertAligned();h.c.document.hidden=true;h.c.orbit.target[2]+=10;h.tick(232);assert.equal(h.c.labelDraws,2);h.c.document.hidden=false;h.c.ready=false;h.tick(248);assert.equal(h.c.labelDraws,2);h.c.ready=true;h.tick(264);assert.equal(h.c.labelDraws,3);h.assertAligned();});
test('label eligibility and priority react to live names, selection and precinct thresholds',()=>{ const h=fixture(),list=vm.runInContext('selectable',h.c),ids=()=>Array.from(h.c.labelCandidates(),f=>f.properties.pickId);
const precinct=list.find(f=>f.properties.precinct32&&(f.properties.name||f.properties.displayName));assert(precinct);
for(const mode of ['3d','plan'])for(const distance of [649,650,651]){h.c.mode=mode;h.c.selected=195;h.c.orbit.distance=distance;h.c.planView.w=distance;assert.equal(ids().includes(precinct.properties.pickId),distance>650);h.c.selected=precinct.properties.pickId;assert.equal(ids()[0],precinct.properties.pickId);}
h.c.mode='3d';h.c.orbit.distance=400;h.c.selected=195;assert.equal(ids()[0],195);const lake=list.find(f=>f.properties.name==='未名湖');assert.equal(ids()[1],lake.properties.pickId);
const p=list.find(f=>f.properties.pickId===195).properties;p.name='';p.displayName='';assert(!ids().includes(195));p.displayName='changed live display';assert.equal(ids()[0],195);
const featured=vm.runInContext('featured',h.c),ordinary=list.filter(f=>(f.properties.name||f.properties.displayName)&&!f.properties.precinct32&&f.properties.pickId!==195&&f.properties.name!=='未名湖'&&!featured.includes(f.properties.id));
const regularIds=ordinary.map(f=>f.properties.pickId);assert.deepEqual(ids().filter(id=>regularIds.includes(id)),regularIds); });
test('context loss cancels navigation; actual recovery init renders fresh labels only after the queue accepts',async()=>{ const h=fixture();h.tick(200);const events=new Map(),old=h.c.engine;let disposed=0,next;
h.c.document={...h.c.document,getElementById:h.c.$}; const publishedCampus={network:{}};h.c.campus=publishedCampus;h.c.window={Yanyuan:{engine:old,campus:publishedCampus}};
h.c.root.dataset={ready:'true'};h.c.changeMode=()=>{};h.c.fitRegion=()=>{};h.c.stopWalkInput=()=>{};h.c.cancelAnimationFrame=()=>{}; h.c.canvas.addEventListener=(name,handler)=>events.set(name,handler);old.dispose=()=>disposed++;
h.c.Y.Engine=function(){next={...old,resize(){},compilePrograms(){},dispose(){}};next.project=h.c.project.bind(next);return next;}; h.c.Y.Pedestrians46={create:()=>undefined};h.c.loadRenderResources=async()=>({network:{}});
const start=source.indexOf('async function init(recover=false)'),end=source.indexOf('// Keep disclosure buttons accurate',start);assert(start>=0&&end>start);
vm.runInContext(line(source,'syncHighCPUControl'),h.c);vm.runInContext(source.slice(start,end),h.c); h.c.browseCamera.focus(()=>{h.c.orbit.target[0]+=30});assert(h.c.browseCamera.goal);
let prevented=false;events.get('webglcontextlost')({preventDefault(){prevented=true;}});
assert(prevented);assert.equal(disposed,1);assert.equal(h.c.ready,false);assert.equal(h.c.browseCamera.goal,null);assert.equal(h.c.root.dataset.ready,'recovering');
h.c.orbit.target[0]+=8;const count=h.c.labelDraws;h.tick(216);assert.equal(h.c.labelDraws,count);
await events.get('webglcontextrestored')();assert.equal(h.c.ready,true);assert.equal(h.c.root.dataset.ready,'true');assert.equal(h.c.window.Yanyuan.engine,next);
assert.notEqual(h.c.window.Yanyuan.campus,publishedCampus);assert.equal(h.c.selected,195); const renders=h.c.renders.length;h.available(false);h.tick(232);assert.equal(h.c.renders.length,renders);assert.equal(h.c.labelDraws,count);
h.available(true);h.tick(248);assert.equal(h.c.renders.length,renders+1);assert.equal(h.c.labelDraws,count+1);assert(h.assertAligned()>0); }); }
// === scenic-atlas.test.cjs ===
{ const ctx = H.createContext(); H.loadScripts(ctx, ['math.js', 'engine.js', 'plan-view.js']); const {Engine,CampusSunset,PlanDrawing}=ctx.YY; const camera={eye:[0,32,135],target:[0,16,0],fov:.8};
const e=Object.assign(Object.create(Engine.prototype),{aspect:1.5,shadowSize:2048}); const sample=(hour,season=1,weather=0)=>e.frameMatrices(camera,{hour,season,weather,isolate:0}).lighting;
test('the seasonal sky crosses the horizon at the time used by the viewing controls',()=>{ for(const season of [0,1,2,3]){ const sunset=CampusSunset(season); assert(Math.abs(sample(sunset,season).solar[1])<1e-12);
assert(sample(sunset-.5,season).direct>0); assert(sample(sunset+.5,season).direct===0); }
assert(CampusSunset(1)>19&&CampusSunset(3)<17.25); assert(sample(8).solar[0]>0&&sample(17).solar[0]<0); assert(sample(12.25).solar[2]>0); });
test('the frame reuses lighting for camera motion and recomputes it for changes in the environment',()=>{ const previous=sample(9);e.lighting=previous; try{ assert.equal(sample(9),previous);
for(const light of [sample(10),sample(9,3),sample(9,1,1)]){ assert.notEqual(light,previous); for(const vector of [light.solar,light.sun,light.fogSky,light.zenith,light.ambientSky,light.ambientGround,light.sunColor]){
assert(vector.every(Number.isFinite)); } }
const rain=sample(9,1,1); assert(rain.direct<previous.direct&&rain.ambientSky[0]>previous.ambientSky[0]); }finally{delete e.lighting;} }); function stubSVG(){ let writes=0,moves=0; class Element{
constructor(tag){this.localName=tag;this.children=[];this.parent=null;this.attributes={};this.textContent='';}
get firstElementChild(){return this.children[0]||null;}
get nextElementSibling(){return this.parent?.children[this.parent.children.indexOf(this)+1]||null;}
setAttribute(k,v){writes++;this.attributes[k]=v;}
removeAttribute(k){writes++;delete this.attributes[k];}
append(node){this.insertBefore(node,null);}
insertBefore(node,next){node.remove();const i=next===null?this.children.length:this.children.indexOf(next);assert(i>=0);this.children.splice(i,0,node);node.parent=this;moves++;}
remove(){if(this.parent){this.parent.children.splice(this.parent.children.indexOf(this),1);this.parent=null;}} }
const svg=new Element('svg');return {svg,create:tag=>new Element(tag),counts:()=>[writes,moves]}; }
test('a map pan retains common features, live titles, style and paint order',()=>{ const dom=stubSVG(),map=new PlanDrawing(dom.svg,dom.create);
const draw=rows=>{map.begin();for(const [id,tag,attrs,title] of rows)map.mark(id,tag,attrs,null,title);map.end();}; const a=['gate','path',{fill:'red'},'西门'],b=['lake','path',{fill:'blue',stroke:'teal'},'未名湖'];
draw([a,b]);const [gate,lake]=dom.svg.children,counts=dom.counts();draw([a,b]);assert.deepEqual(dom.counts(),counts); draw([['lake','path',{fill:'cyan'},'湖面'],['tower','circle',{r:3},'博雅塔']]);
assert.equal(dom.svg.children[0],lake);assert.equal(gate.parent,null);assert.equal(lake.attributes.fill,'cyan'); assert.equal('stroke' in lake.attributes,false);assert.equal(lake.firstElementChild.textContent,'湖面');
draw([['tower','path',{d:'M0 0'},'塔'],a,b]);assert.deepEqual(dom.svg.children.map(n=>n.localName),['path','path','path']); assert.equal(dom.svg.children[2],lake);draw([]);assert.equal(map.nodes.size,0); }); }
// === ux-polish.test.cjs ===
{ const root=path.resolve(__dirname,'../..'); const html=fs.readFileSync(path.join(root,'app/index.html'),'utf8'); const css=fs.readFileSync(path.join(root,'app/src/styles.css'),'utf8');
const appSrc=fs.readFileSync(path.join(root,'app/src/app-v29.js'),'utf8');
test('HTML markup exposes Spatial Floating Islands controls and omits walking UI',()=>{ for(const marker of ['class="hud-top"', 'id="share-view"', 'id="more-open"', 'id="more-menu"', 'id="mobile-layers"', 'id="mobile-layer-menu"', 'id="sheet-grip"', 'data-light="night"', 'id="beijing-now"', 'id="timelapse-toggle"', 'id="tour-toggle"', 'id="plan-scale"', 'sldyns.github.io/PKU-GTA']){ assert.ok(html.includes(marker),'missing markup: '+marker); }
for(const removed of ['id="walk-start"', 'id="walk-hud"', 'id="walk-pad"', 'id="walk-here"', 'id="route-panel"', 'id="map-footer"']){ assert.equal(html.includes(removed),false,'should remove walking/footer markup: '+removed); } });
test('CSS defines Adaptive Day/Night Glass, Zero-Jank Frost, Drag Auto-Fade and Mobile Pull-Up Sheet',()=>{ for(const selector of ['#app[data-theme="dark"]', '#app.dragging .panel', '#app.dragging-fade', '#light-presets', '[data-light=night] i', '#status.loading', '#plan-scale', '.daylight-actions', '#place-views { display: none !important; }']){ assert.ok(css.includes(selector),'missing style: '+selector); } });
test('daylightHours returns night preset 21 across all four seasons',()=>{ const sunsetMatch=fs.readFileSync(path.join(root,'app/src/engine.js'),'utf8').match(/Y\.CampusSunset=[\s\S]*?return 12\.25[^\n]*\n\};/);
assert.ok(sunsetMatch,'CampusSunset helper'); const fnMatch=appSrc.match(/function daylightHours\(season\)\{[\s\S]*?\n\}/); assert.ok(fnMatch,'daylightHours helper');
const ctx=vm.createContext({YY:{},Math,campusLatitude:40*Math.PI/180,seasonalDeclination:[8,22,-6,-20].map(d=>d*Math.PI/180)}); vm.runInContext('const Y=YY;\n'+sunsetMatch[0]+'\n'+fnMatch[0],ctx); for(const season of [0,1,2,3]){
const h=ctx.daylightHours(season); assert.equal(h.night,21); assert.ok(h.morning<h.noon&&h.noon<h.sunset&&h.sunset<h.dusk&&h.dusk<h.night); } });
test('exitIsolate keeps single-line contract and restores consistent label',()=>{ const isoLine=appSrc.split('\n').find(s=>s.startsWith('function isolate(')); const exitLine=appSrc.split('\n').find(s=>s.startsWith('function exitIsolate('));
assert.ok(isoLine&&isoLine.endsWith('}')); assert.ok(exitLine&&exitLine.endsWith('}')); assert.ok(exitLine.includes("textContent='单体欣赏'"),'exitIsolate restores 单体欣赏'); assert.equal(exitLine.includes('独立查看'),false); });
test('drawPlanNow honors unchecked #overlay in plan mode',()=>{ const drawStart=appSrc.indexOf('function drawPlanNow(){'); const drawSlice=appSrc.slice(drawStart,appSrc.indexOf('\nfunction labelCandidates',drawStart));
assert.ok(drawSlice.includes("const show=$('overlay').checked||mode==='plan'&&!planView.hideOverlay;")); assert.ok(appSrc.includes("$('overlay').onchange=()=>{planView.hideOverlay=mode==='plan'&&!$('overlay').checked;drawPlan();};")); });
test('keyboard arrow pan projects along camera yaw across cardinal headings',()=>{ const panLine=appSrc.split('\n').find(s=>s.includes("['ArrowLeft','ArrowRight','ArrowUp','ArrowDown']"));
assert.ok(panLine&&panLine.includes('Math.cos(orbit.yaw)')&&panLine.includes('Math.sin(orbit.yaw)')); const step=10; const pan=(yaw,dx,dz)=>{ const c=Math.cos(yaw),s=Math.sin(yaw); return [(dx*c+dz*s)*step,(-dx*s+dz*c)*step]; };
const approx=(a,b)=>assert.ok(Math.abs(a[0]-b[0])<1e-9&&Math.abs(a[1]-b[1])<1e-9,`${a} != ${b}`);
// yaw=0 faces north (-Z): right is +X, forward (ArrowUp dz=-1) is -Z
approx(pan(0,1,0),[10,0]); approx(pan(0,0,-1),[0,-10]);
// yaw=PI/2 places eye at +X looking toward -X: screen right is -Z, forward (ArrowUp) is -X
approx(pan(Math.PI/2,1,0),[0,-10]); approx(pan(Math.PI/2,0,-1),[-10,0]);
// yaw=PI faces south (+Z): screen right is -X, forward (ArrowUp) is +Z
approx(pan(Math.PI,1,0),[-10,0]); approx(pan(Math.PI,0,-1),[0,10]); });
test('pinyin and alias glossary search finds key landmarks and canteens',()=>{
const el=()=>{const n={dataset:{},children:[],className:'',innerHTML:'',setAttribute(){},append(c){this.children.push(c);},replaceChildren(f){this.children=f.children;}};return n;};
const elements={},document={createElement:el,createDocumentFragment:el}; const c=vm.createContext({YY:{},document,filter:'全部',selected:0,$:id=>elements[id]||=(el()),select(){}});
vm.runInContext(fs.readFileSync(path.join(root,'app/src/data.js'),'utf8'),c);
vm.runInContext("const Y=YY,D=Y.CAMPUS;D.features.forEach(f=>{if(!f.properties.label)f.properties.label=f.properties.name||'';});const by=new Map(D.features.map(f=>[f.properties.pickId,f])),bySource=new Map(D.features.map(f=>[f.properties.id,f]));",c);
const start=appSrc.indexOf('const featured='),end=appSrc.indexOf('const landmarkDescriptions='); vm.runInContext(appSrc.slice(start,end),c); for(const [q,expectedPattern] of [['wmh',/未名湖/], ['byt',/博雅塔/], ['tsg',/图书馆/], ['bjt',/百周年纪念讲堂/],
['qdb',/邱德拔/], ['xty',/新太阳/], ['erjiao',/二教|第二教学楼/]]){ c.$('search').value=q;c.renderCatalog(); assert.ok(c.$('place-list').children.some(b=>expectedPattern.test(b.innerHTML)),'query failed: '+q); } }); }
