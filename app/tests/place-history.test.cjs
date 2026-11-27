'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const read=name=>fs.readFileSync(path.join(__dirname,'../src',name),'utf8');
const app=read('app-v29.js'),historySource=read('place-history.js');
const visits=app.slice(app.indexOf('const placeWalkButtons='),app.indexOf("$('walk-exit').onclick="));
const restore=app.slice(app.indexOf('function restorePlaceAddress('),app.indexOf('Y.placeAddress=Y.PlaceHistory.create('));
function session(entry){
 const entries=[entry],listeners={},buttons={},restored=[];
 let index=0;
 const browser={location:{href:entry},addEventListener:(k,fn)=>{listeners[k]=fn;},
  history:{state:{host:'viewer'},pushState(state,_,url){
   assert.deepEqual(state,{host:'viewer'});
   if(url.startsWith('file:'))assert.equal(url.split('#')[0],entry.split('#')[0]);
   entries.splice(++index,Infinity,url);browser.location.href=url;
  },replaceState(_,__,url){entries[index]=url;browser.location.href=url;}}};
 const Y={},state={firstPerson:false},places=new Map([144,195,134,45].map(id=>[id,{properties:{kind:'building'}}]));
 const el=id=>buttons[id]||=( {});
 const c=vm.createContext({YY:Y,Y,URL,URLSearchParams,queueMicrotask,$:el,by:places,engine:{},state,selected:0,
  scenicViews:{lake:{}},finishPanelOffset(){},openScenicView(){},architectureView(){Y.placeAddress.change(c.selected,'','roof');},
  landmarkApproach:(id,detail=false,south=false)=>({id,detail,south}),
  select(id){c.selected=id;Y.placeAddress.change(id);return id;},
  closeDetail(){c.selected=0;Y.placeAddress.change();},
  enterFirstPerson(_start,pose,walk,id){const place=id||c.selected;c.closeDetail();state.firstPerson=true;
   c.walk={pose,walk,id:place};Y.placeAddress.change(place,walk);return true;},
  exitFirstPerson(){state.firstPerson=false;c.select(c.walk.id);c.walk=null;}
 });
 vm.runInContext(historySource,c);vm.runInContext(visits+'\n'+restore,c);
 Y.placeAddress=Y.PlaceHistory.create(browser,(params,initial)=>{restored.push(initial);c.restorePlaceAddress(params,initial);});
 Y.placeAddress.start();
 return {c,Y,entries,restored,el,params:()=>Y.placeAddress.params(),
  go(by){index+=by;browser.location.href=entries[index];listeners.popstate({});}};
}
const settle=()=>new Promise(resolve=>queueMicrotask(resolve));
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
test('a failed/unsupported entry normalizes the existing URL and an empty first view stays empty',async()=>{
 const h=session('https://maps.example/?place=195&walk=bogus&hour=10');
 assert.equal(h.entries.length,1);assert.equal(h.params().get('walk'),null);assert.equal(h.c.selected,195);
 const empty=session('https://maps.example/?utm_source=map');assert.equal(empty.c.selected,0);assert.equal(empty.entries.length,1);
 empty.c.select(195);empty.c.closeDetail();await settle();assert.equal(empty.entries.length,1);
});
