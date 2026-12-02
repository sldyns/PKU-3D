'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const test = require('node:test');
const app = process.env.PKU_APP_ROOT || path.resolve(__dirname,'..');
const env = vm.createContext({YY:{}});
for (const name of ['data','math','geometry','honghu-office-front']) {
 vm.runInContext(fs.readFileSync(path.join(app,'src',name+'.js'),'utf8'),env);
}
const Y = env.YY, feature = Y.CAMPUS.features.find(f => f.properties.pickId === 337);
const ring = feature.geometry.coordinates[0];
const groups = new Map();
const builder = {
 geo(){return 'box';},
 local(x,y,z,yaw,draw){this.frame = [x,z,yaw]; draw();},
 mesh(key,geometry,x,y,z,w,h,d,colour) {
  if (!groups.has(key)) groups.set(key,[]);
  groups.get(key).push({frame:this.frame,x,y,z,w,h,d,colour});
 }
};
Y.HonghuOfficeFront.emit(builder,feature);
const boxes = (wing,leaves=false) => groups.get('105-east-'+wing+'-observed'+(leaves?'-105-closed-red-leaves':'')+'-box');
const near = (a,b) => Math.abs(a-b) < 1e-6;
test('the east doorway has its own bay south of five shuttered window pairs',() => {
 assert.equal(groups.size,4);
 const main = boxes('main');
 const door = main.find(r => r.colour === '#453b34');
 const span = Math.hypot(ring[4][0]-ring[3][0],ring[4][1]-ring[3][1]);
 assert.ok(near(door.x,span/12));
 const upper = main.find(r => r.colour === '#59403b');
 assert.ok(near(upper.x,door.x) && upper.y>4);
 assert.ok(door.z+door.d/2 < 0 && door.w > 3.5);
 assert.deepEqual(door.frame.slice(0,2),[ring[4][0],ring[4][1]]);
 for (const upper of [false,true]) {
  const panels = boxes('main',true).filter(r => (r.y>4) === upper);
  assert.equal(panels.length,10);
  for (let i=0; i<5; i++) {
   assert.ok(near((panels[i*2].x+panels[i*2+1].x)/2,(i+1.5)*span/6));
  }
 }
 for (const w of main.filter(r => ['#a5a69d','#e4e2d8'].includes(r.colour))) {
  const meetsDoor = Math.abs(w.x-door.x)<(w.w+door.w)/2-1e-6 && Math.abs(w.y-door.y)<(w.h+door.h)/2-1e-6;
  assert.equal(meetsDoor,false);
 }
});
test('the stone base meets the sills and both floors have a narrow centre window on the projecting wing',() => {
 for (const wing of ['main','transverse']) {
  const base = boxes(wing).filter(r => r.colour === '#a5a69d');
  assert.ok(near(Math.max(...base.map(r=>r.y+r.h/2)),1.10));
 }
 const all = boxes('transverse',true);
 for (const upper of [false,true]) {
  const panels = all.filter(r => (r.y>4) === upper);
  assert.equal(panels.length,6);
  assert.ok(near(panels[0].w,panels[5].w));
  const ratio = (panels[2].w+.06)/(panels[0].w+.06);
  assert.ok(ratio>.6 && ratio<.7);
 }
});
test('the 5.927 m return retains both windows and joins the grey wall bases at their common sill',() => {
 const {returnKey,fitReturnWall}=Y.HonghuOfficeFront;
 assert.equal(returnKey,'105-face-4-fitted-box');
 assert.ok(Math.abs(Math.hypot(ring[4][0]-ring[5][0],ring[4][1]-ring[5][1])-5.927)<.001);
 Y.Architecture30={render(){}};
 for (const file of ['models','building105-v46']) vm.runInContext(fs.readFileSync(path.join(app,'src',file+'.js'),'utf8'),env);
 const rows=[];
 const engine={add(key,g,m,c,meta,uv=[0,0,1,1]){
  if(key===returnKey)rows.push(...m,...Y.M.color(c),1,...meta,...uv);
 }};
 const b=Object.assign(Object.create(Y.Builder.prototype),{e:engine,cache:{},origin:[0,0,0],rotation:0,id:337,anim:0});
 Y.Building105.render(b,feature);
 const source=new Float32Array(rows),snapshot=source.slice(),out=fitReturnWall(source,feature);
 assert.equal(source.length,37*28);
 assert.equal(out.length,36*28);
 const grey=Float32Array.from(Y.M.color('#a5a69d'));
 const expected=[];
 for(let i=0;i<source.length;i+=28){
  const row=source.slice(i,i+28);
  if(i===35*28){assert.ok(near(row[13],.5)&&near(row[5],.085));continue;}
  if(i===0||i===28){
   assert.ok(near(row[13]+row[5]/2,i===0?.5:1.10));
   row.set(grey,16);
  }
  expected.push(...row);
 }
 assert.deepEqual(Buffer.from(out.buffer,out.byteOffset,out.byteLength),Buffer.from(new Float32Array(expected).buffer));
 assert.deepEqual(source,snapshot);
 assert.equal(fitReturnWall(out,feature),out);
});
