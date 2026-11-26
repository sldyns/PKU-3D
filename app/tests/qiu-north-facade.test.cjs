const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
function load(){
 const scope=vm.createContext({YY:{},Float32Array});
 for(const name of ['math','geometry','visibility','qiu-north-facade','qiu-north-steps']){
  const file=path.join(__dirname,'../src',name+'.js');
  vm.runInContext(fs.readFileSync(file,'utf8'),scope,{filename:file});
 }
 return scope.YY;
}
const close=(a,b,tol=1e-5)=>assert.ok(Math.abs(a-b)<tol,`${a} vs ${b}`);
test('eight metal bays open to the stone through both the blades and their backing',()=>{
 const Y=load(),facade=Y.QiuNorthFacade,cube=Y.Geo.box(),blade='v30-qiu36-front-louver',back='v30-qiu36-louver-shadow';
 assert.equal(facade.louverGeometry('v30-qiu36-entry-glazing'),null);
 const shape=facade.louverGeometry(blade);assert.equal(shape,facade.louverGeometry(back));assert.equal(shape.v.length,cube.v.length*8);
 const spans=[];
 for(let off=0;off<shape.v.length;off+=cube.v.length){
  const x=[];
  for(let i=0;i<cube.v.length;i+=8){
   x.push(shape.v[off+i]);
   assert.deepEqual(Array.from(shape.v.slice(off+i+1,off+i+8)),Array.from(cube.v.slice(i+1,i+8)));
  }
  spans.push([Math.min(...x),Math.max(...x)]);
 }
 close(spans[0][0],-.5);close(spans.at(-1)[1],.5);
 for(let i=1;i<spans.length;i++)close((spans[i][0]-spans[i-1][1])/(spans[i][0]-spans[i-1][0]),.12);
 const row=new Float32Array(28);row.set(Y.M.transform([431,17.7,481],[49,3,.1],0));row.set([20,40,0,1.22],20);
 for(const key of [blade,back]){
  const f=Y.QiuNorthSteps.fit(key,row,cube);assert.equal(f.geometry,shape);
  assert.deepEqual(f.spatial,Y.Visibility.prepare(f.data,cube));
 }
});
test('glass fills keep the same envelope, with independent 24-light and three-course divisions',()=>{
 const Y=load(),rows=[];
 Y.QiuNorthFacade.upperGlass((key,x,s,y,w,h,d,c,mat)=>rows.push({key,x,s,y,w,h,d,c,mat}),26.35);
 const panes=rows.filter(r=>r.mat===28),bars=rows.filter(r=>r.mat===37);
 assert.equal(new Set(rows.map(r=>r.key)).size,2);assert.equal(panes.length,4);assert.equal(bars.length,36);
 close(panes.reduce((area,p)=>area+p.w*p.h,0),46*4.74);
 for(let i=0;i<panes.length;i++){
  const a=panes[i];close(a.s,26.34);close(a.d,.14);
  for(const b of panes.slice(i+1))assert.ok(Math.abs(a.x-b.x)>=(a.w+b.w)/2-1e-8||Math.abs(a.y-b.y)>=(a.h+b.h)/2-1e-8);
 }
 assert.equal(bars.filter(r=>r.h===4.74).length,23);
 const centre=panes.find(r=>r.c==='#445d66');close(centre.w/46,20/24);close(centre.h/4.74,.59);
 const lips=bars.filter(r=>r.d===.20);assert.equal(lips.length,4);
 for(let i=1;i<lips.length;i++)close(lips[i].y-lips[i-1].y,centre.h/3);
 const captured=[];
 Y.QiuNorthSteps.emit({add(k,g,m,c,meta){if(k.startsWith('qiu-north-glaz')||k==='qiu-north-upper-glass')captured.push([k,meta[1]]);}});
 assert.equal(captured.length,rows.length);assert.ok(captured.every(r=>r[1]===40));
});
