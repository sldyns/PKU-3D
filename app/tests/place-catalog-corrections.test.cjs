'use strict';
const test = require('node:test'), assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const app = process.env.PKU_APP_ROOT || path.resolve(__dirname, '..');
const read = file => fs.readFileSync(path.join(app, file), 'utf8');
const run = (ctx, name) => vm.runInContext(read('src/'+name+'.js'), ctx, {filename:name+'.js'});
const html = read('index.html'), viewer = read('src/app-v29.js');
const ctx = vm.createContext({YY:{}});
for (const name of ['data','scope-v45','architecture-data','scene-package46']) run(ctx, name);
const y = ctx.YY, source = JSON.parse(read('data/campus.json')), archive = JSON.parse(read('data/architecture-inventory.json'));
const props = (rows, id) => rows.find(f => f.properties.pickId === id).properties;
const row = (rows, id) => rows.find(r => r.pickId === id);
const raw = JSON.stringify(y.CAMPUS.rawFeatures);
const otherFeatures = () => JSON.stringify(y.CAMPUS.features.filter(f => ![7,15,22,25,26,92,154,184,402,989].includes(f.properties.pickId)));
const unaffected = otherFeatures();
const geometries = y.CAMPUS.features.map(f => f.geometry);
const originalPackage = JSON.stringify(y.SCENE_PACKAGE46.campus);
const correction = 'place-catalog-corrections', bio = '国际生物岛（原华腾科技大厦）', west = '承泽园西侧院落';
run(ctx, correction);

test('both source entry points retain the measured geometry and original OSM names', () => {
 assert.equal(props(source.features,22).label,'东北侧北部楼群东翼（名称待核）');
 assert.equal(props(source.features,989).tags['name:en'],'Xiuhua Building');
 assert.equal(row(archive,989).label,'绣花楼');
 assert.equal(row(archive,22).label,'东北侧北部楼群东翼（名称待核）');
 assert.equal(JSON.stringify(y.CAMPUS.rawFeatures),raw);
 assert.equal(props(y.CAMPUS.rawFeatures,989).tags.name,'绣花楼');
 assert.equal(otherFeatures(),unaffected);
 y.CAMPUS.features.forEach((f,i) => assert.equal(f.geometry,geometries[i]));
 assert.equal(props(y.CAMPUS.features,989).tags.operator,'北京大学');
 assert.equal(props(y.CAMPUS.features,989).tags.name,undefined);
 assert.equal(props(y.CAMPUS.features,22).name,'国际生物岛');
 assert.equal(row(y.ARCHIVE.rows,22).label,bio);
 assert.equal(row(y.ARCHIVE.rows,989).label,west);
 assert.equal(row(y.ARCHIVE.rows,1134).label,'绣花楼');
 assert.deepEqual(Array.from(props(y.CAMPUS.features,22).frontObservation46.target),[362.37,4.28,-641.12]);
});

test('the offline prepared registry resolves both source IDs to the corrected features', () => {
 assert.equal(JSON.stringify(y.SCENE_PACKAGE46.campus),originalPackage);
 const registrySource = read('src/scene-cache46.js');
 const start = registrySource.indexOf('const by=new Map(Y.CAMPUS.features');
 const selected = registrySource.slice(start, registrySource.indexOf('Y.sceneLoad46=', start));
 const campus = vm.runInContext('(function(Y,m){'+selected+'return campus})(YY,YY.SCENE_PACKAGE46)',ctx);
 for (const [id, osm, label] of [[25,'relation/14962080','理科楼群连廊与裙房'],[184,'way/444991873','英杰交流中心'],[22,'relation/14320159',bio],[989,'way/1122569396',west],[1134,'museum/clof5ghu001powlewpgvez2t9','绣花楼']]) {
  const p = campus.registry.get(id).properties;
  assert.equal(p.id,osm);
  assert.equal(p.label,label);
 }
 const saved = {campus:{places:[{id:22,name:'华腾科技大厦'},{properties:{id:'way/1122569396',name:'绣花楼'}},{id:1134,name:'绣花楼'}]}};
 const legacy = vm.createContext({YY:{CAMPUS:{features:[]}, ARCHIVE:{rows:[]}, SCENE_PACKAGE46:saved, DATA:{places:{989:{name:'绣花楼'}}}}});
 run(legacy,correction);
 assert.deepEqual(saved.campus.places.map(p => p.label || p.properties?.label || p.name), [bio,west,'绣花楼']);
 assert.equal(legacy.YY.DATA.places[989].label,west);
});

test('the source and offline viewers register metadata before building their searchable lists and route menu', () => {
 const script = '<script data-runtime-only src="src/'+correction+'.js"></script>';
 const at = html.indexOf(script);
 assert.ok(at > html.indexOf('src/scene-package46.js') && at < html.indexOf('src/app-v29.js'));
 const entries = new Map();
 const element = () => ({dataset:{},children:[],setAttribute(){},append(v){this.children.push(v);},replaceChildren(f){this.children=f.children;}});
 const $ = key => {if (!entries.has(key)) entries.set(key,element());return entries.get(key);};
 const ui = vm.createContext({D:y.CAMPUS, $, filter:'全部', selected:0, featured:[], esc:s=>s,
  document:{createElement:element,createDocumentFragment:element}});
 const slice = (from,to) => viewer.slice(viewer.indexOf(from),viewer.indexOf(to,viewer.indexOf(from)));
 vm.runInContext(slice('const selectable=','\n') + '\n' + slice('function title(f)','const landmarkDescriptions') +
  slice('function routeOptions()','function setRouteDestination('),ui);
 const search = text => {
  $('search').value=text;
  vm.runInContext('renderCatalog()',ui);
  return $('place-list').children.map(button => [button.dataset.place,button.innerHTML]);
 };
 for (const alias of ['国际生物岛','华腾科技大厦','北化国际生物岛','科方孵化器','东北侧北部楼群东翼']) {
  const results = search(alias);
  assert.ok(results.some(([id,html])=>id===22 && html.includes(bio)),alias);
 }
 for (const [text,id] of [[west,989],['绣花楼',1134],['英杰（范围待核）',184],['阳光厅',184],['月光厅',184],['理科楼连接段',25],['理科2号楼',26]]) {
  assert.deepEqual(search(text).map(item=>item[0]),[id], text);
 }
 const link = props(y.CAMPUS.features,25), centre = props(y.CAMPUS.features,184);
 assert.equal(link.relatedPlaceId, centre.pickId);
 assert.equal(centre.label, '英杰交流中心');
 assert.match(link.scopeNote, /理科三号楼/);
 assert.match(centre.scopeNote, /一、二层的部分空间/);
 assert.equal(row(y.ARCHIVE.rows,184).label, centre.label);
 assert.equal(row(y.ARCHIVE.rows,25).label, link.label);
 assert.match(centre.publicReferences[0].url,/4378/);
 vm.runInContext('routeOptions()',ui);
 const labels = new Map($('route-to').children.map(el=>[el.value,el.textContent]));
 assert.equal(labels.get(22),bio);
 assert.equal(labels.get(989),west);
 assert.equal(labels.get(1134),'绣花楼');
 assert.match(viewer,/\$\('detail-title'\)\.textContent=p\.label/);
});

test('the teaching building card and lazy photo dialog use the verified north and west elevations', () => {
 const p = props(y.CAMPUS.features, 92);
 assert.match(p.architecture.summary, /东北角北墙.*西立面北端有四组通高窗/);
 assert.match(p.scopeNote, /屋|坡顶/);
 assert.match(p.scopeNote, /仍按影像估计/);
 assert.match(p.publicReferences[0].url, /pkuef.org\/info\/1034\/4372/);
 assert.match(p.publicReferences[1].url, /brdr.com.cn/);
 assert.match(viewer, /建筑形制<\/dt><dd>\$\{esc\(p\.architecture\.summary\)/);
 assert.match(viewer, /\$\('detail-note'\)\.textContent=p\.scopeNote/);
 assert.match(viewer, /developmentReferences\?\(p\.references\|\|\[\]\):\(p\.publicReferences\|\|\[\]\)/);
 const directory = 'https://www.brdr.com.cn/uploads/150420/';
 const urls = [directory+'26-150420093304b2.jpg', directory+'26-1504200933552M.jpg',
  directory+'26-150420093414940.jpg', 'https://cetl.pku.edu.cn/peking/cetl/view1/jiaoxuezhicheng/pic/15.jpg',
  'https://photo.tuchong.com/493/f/133179.jpg', 'https://photo.tuchong.com/493/f/412905.jpg', 'example.jpg'];
 const stored = urls.map((url,key)=>({url,key,title:'未修正来源标题',direction:'未修正来源方位'}));
 const buttons = stored.map((_,i)=>({dataset:{photo:String(i)}}));
 const elements = new Map();
 let opens = 0;
 function $(key) {
  if (!elements.has(key)) elements.set(key,{querySelectorAll:()=>buttons,showModal(){opens++;},replaceChildren(){}});
  return elements.get(key);
 }
 const media = {places:{92:stored},images:urls.map((_,i)=>'image-'+i)};
 const ui = vm.createContext({$,YY:{},developmentReferences:true,esc:v=>v,p});
 const start = viewer.indexOf('function renderReferenceGallery(');
 vm.runInContext(viewer.slice(start,viewer.indexOf('function frontObservation46(',start)),ui);
 // The optional local gallery arrives after the place catalogue has been corrected.
 ui.YY.REFERENCE_GALLERY = media;
 vm.runInContext('renderReferenceGallery(p)',ui);
 for (const [index,re] of [/北立面/,/西立面/,/西立面北端/,/北立面/,/西立面/,/内院/,/未修正来源标题/].entries()) {
  buttons[index].onclick();
  assert.match($('photo-title').textContent,re);
  assert.equal($('photo-large').alt,$('photo-title').textContent);
  assert.equal($('photo-large').src,'image-'+index);
  assert.equal($('photo-source').href,urls[index]);
  assert.ok($('reference-gallery').innerHTML.includes('alt="'+$('photo-title').textContent+'"'));
  if ([0,3].includes(index)) assert.match($('photo-caption').textContent,/北侧道路/);
  if (index===6) assert.match($('photo-caption').textContent,/未修正来源方位/);
 }
 assert.equal(opens,stored.length);
 assert.ok(stored.every(photo=>photo.title==='未修正来源标题'));
 ui.developmentReferences = false;
 vm.runInContext('renderReferenceGallery(p)',ui);
 assert.equal($('reference-gallery').hidden,true);
});

test('the connector label is on its horizontal wing and the centre opens on its signed frontage',()=>{
 const link=props(y.CAMPUS.features,25),venue=props(y.CAMPUS.features,184);
 assert.deepEqual(Array.from(link.labelPoint),[343,248]);
 assert.deepEqual(Array.from(link.centre),Array.from(props(source.features,25).centre));
 assert.equal(link.labelHeight,13.5);
 assert.deepEqual(Array.from(venue.focusObservation46.target),[322.8,4.6,287.67]);
 assert.equal(venue.frontObservation46.yaw,venue.focusObservation46.yaw);
 assert.ok(venue.publicReferences.some(ref=>ref.url.endsWith('#page=124')));
 assert.match(viewer,/\[x,z\]=p\.labelPoint\|\|p\.centre/);
 assert.match(viewer,/anchor=p\.labelPoint\|\|p\.centre,\[x,z\]=anchor/);
});

test('documented entrances are described separately from unsurveyed interiors',()=>{
 for(const [id,text] of [[7,'沥青前庭'],[154,'绕过石盆'],[402,'怀宁园']]){
  const place=props(y.CAMPUS.features,id);
  assert.ok(place.architecture.summary.includes(text));
  assert.equal(place.architecture.summary,row(y.ARCHIVE.rows,id).description);
  assert.ok(place.references[0].url.startsWith('https://'));
 }
 const gate=props(y.CAMPUS.features,402);
 assert.ok(gate.aliases.includes('怀宁园'));
 assert.ok(gate.scopeNote.includes('院内楼房'));
});
