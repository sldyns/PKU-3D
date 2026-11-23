const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.resolve(__dirname,'../src'),ctx=vm.createContext({YY:{}});
for(const file of ['math.js','engine.js','plan-view.js']){
 vm.runInContext(fs.readFileSync(path.join(root,file),'utf8'),ctx,{filename:file});
}
const {Engine,CampusSunset,PlanDrawing}=ctx.YY;
const camera={eye:[0,32,135],target:[0,16,0],fov:.8};
const e=Object.assign(Object.create(Engine.prototype),{aspect:1.5,shadowSize:2048});
const sample=(hour,season=1,weather=0)=>e.frameMatrices(camera,{hour,season,weather,isolate:0}).lighting;
test('the seasonal sky crosses the horizon at the time used by the viewing controls',()=>{
 for(const season of [0,1,2,3]){
  const sunset=CampusSunset(season);
  assert(Math.abs(sample(sunset,season).solar[1])<1e-12);
  assert(sample(sunset-.5,season).direct>0);
  assert(sample(sunset+.5,season).direct===0);
 }
 assert(CampusSunset(1)>19&&CampusSunset(3)<17.25);
 assert(sample(8).solar[0]>0&&sample(17).solar[0]<0);
 assert(sample(12.25).solar[2]>0);
});
test('the frame reuses lighting for camera motion and recomputes it for changes in the environment',()=>{
 const previous=sample(9);e.lighting=previous;
 try{
  assert.equal(sample(9),previous);
  for(const light of [sample(10),sample(9,3),sample(9,1,1)]){
   assert.notEqual(light,previous);
   for(const vector of [light.solar,light.sun,light.fogSky,light.zenith,light.ambientSky,light.ambientGround,light.sunColor]){
    assert(vector.every(Number.isFinite));
   }
  }
  const rain=sample(9,1,1);
  assert(rain.direct<previous.direct&&rain.ambientSky[0]>previous.ambientSky[0]);
 }finally{delete e.lighting;}
});
function stubSVG(){
 let writes=0,moves=0;
 class Element{
  constructor(tag){this.localName=tag;this.children=[];this.parent=null;this.attributes={};this.textContent='';}
  get firstElementChild(){return this.children[0]||null;}
  get nextElementSibling(){return this.parent?.children[this.parent.children.indexOf(this)+1]||null;}
  setAttribute(k,v){writes++;this.attributes[k]=v;}
  removeAttribute(k){writes++;delete this.attributes[k];}
  append(node){this.insertBefore(node,null);}
  insertBefore(node,next){node.remove();const i=next===null?this.children.length:this.children.indexOf(next);assert(i>=0);this.children.splice(i,0,node);node.parent=this;moves++;}
  remove(){if(this.parent){this.parent.children.splice(this.parent.children.indexOf(this),1);this.parent=null;}}
 }
 const svg=new Element('svg');return {svg,create:tag=>new Element(tag),counts:()=>[writes,moves]};
}
test('a map pan retains common features, live titles, style and paint order',()=>{
 const dom=stubSVG(),map=new PlanDrawing(dom.svg,dom.create);
 const draw=rows=>{map.begin();for(const [id,tag,attrs,title] of rows)map.mark(id,tag,attrs,null,title);map.end();};
 const a=['gate','path',{fill:'red'},'西门'],b=['lake','path',{fill:'blue',stroke:'teal'},'未名湖'];
 draw([a,b]);const [gate,lake]=dom.svg.children,counts=dom.counts();draw([a,b]);assert.deepEqual(dom.counts(),counts);
 draw([['lake','path',{fill:'cyan'},'湖面'],['tower','circle',{r:3},'博雅塔']]);
 assert.equal(dom.svg.children[0],lake);assert.equal(gate.parent,null);assert.equal(lake.attributes.fill,'cyan');
 assert.equal('stroke' in lake.attributes,false);assert.equal(lake.firstElementChild.textContent,'湖面');
 draw([['tower','path',{d:'M0 0'},'塔'],a,b]);assert.deepEqual(dom.svg.children.map(n=>n.localName),['path','path','path']);
 assert.equal(dom.svg.children[2],lake);draw([]);assert.equal(map.nodes.size,0);
});
