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

test('nine cantilever girders and the shallow canopy follow the paired-door bank',()=>{
 const Y=load(),stairs=Y.QiuNorthSteps,cube=Y.Geo.box(),toe=stairs.point(0,0),along=stairs.point(1,0);
 function across(rows,i){return (rows[i+12]-toe[0])*(along[0]-toe[0])+(rows[i+14]-toe[1])*(along[1]-toe[1]);}
 // Frozen matrices, before north stair registration, in the original 60-unit frame.
 const dx=-.9989083,dz=.0467147,lateral=47.43367/60,centre=[431.11862,481.26999];
 function row(x,width,height,depth,tier,mat=37,owner=40,y=11.65){
  const r=new Float32Array(28);r.set([dx*width*lateral,0,dz*width*lateral,0,0,height,0,0,-dz*depth,0,dx*depth,0,
   centre[0]+dx*lateral*x,y,centre[1]+dz*lateral*x,1]);r.set([mat,owner,0,tier],20);return r;
 }
 const all=rows=>Float32Array.from(rows.flatMap(r=>Array.from(r)));
 const original=all(Array.from({length:13},(_,i)=>row(-30+5*i,.15,.24,5.1,1.18)));
 const fit=stairs.fit('v30-qiu36-canopy-rib',original,cube),m=fit.data;
 assert.equal(fit.count,9);assert.deepEqual(fit.spatial,Y.Visibility.prepare(m,fit.geometry));
 const stations=Array.from({length:9},(_,i)=>across(m,i*28));
 for(let i=0;i<9;i++)close(stations[i],(4-i)*46*16/24*60/61/8,.0001);
 const v=fit.geometry.v,minEnd=z=>Math.min(...v.filter((_,i)=>i%8===1&&v[i+1]===z));
 assert.ok(minEnd(-.5)<minEnd(.5));close(m[13],9.90-.28);close(m[5],.24);
 const tie=row(20,.09,.1,.08,1.2),railing=row(5,.09,.24,.08,1),bystander=row(-7,.09,.24,.08,1.2,37,41);
 const shared=stairs.fit('v30-cyl8_1',all([bystander,tie,railing]),cube);
 assert.equal(shared.count,2);assert.deepEqual(shared.data.slice(0,28),bystander);
 assert.equal(stairs.collisionPart('v30-cyl8_1',shared.data,28),'wall');
 assert.deepEqual(shared.spatial,Y.Visibility.prepare(shared.data,cube));
 for(const k of ['canopy-glass','canopy-crossbar']){
  const r=stairs.fit('v30-qiu36-'+k,row(0,61,.12,5,1.15,28,40,11.85),cube).data;
  close(Math.hypot(r[0],r[2]),46*16/24,.00015);close(r[13],11.85-1.75-.28);
  assert.equal(stairs.collisionPart('v30-qiu36-'+k,r,0),null);
 }
 const legacy=row(0,58,4.8,.16,.9,28,40,8.8),door=stairs.fit('v30-qiu36-entry-glazing',legacy,cube).data;
 close(Math.hypot(door[0],door[2]),46*15.25/24,.0001);close(door[5],2.3);
 close(door[13]-door[5]/2,6.4-.28,.0001);assert.equal(stairs.collisionPart('v30-qiu36-entry-glazing',door,0),'wall');
});

test('pale glazing reaches the landing beside four paired entrances with recessed leaves',()=>{
 const Y=load(),rows=[],landing=6.4,door=26.35;
 Y.QiuNorthFacade.lowerGlass((k,x,z,y,w,h,d,c,m)=>rows.push({k,x,z,y,w,h,d,c,m}),door);
 const wing=rows.filter(r=>r.c==='#8d9ea4'),head=rows.find(r=>r.c==='#72878d');
 assert.equal(wing.length,2);close(wing[0].w*2+head.w,46);
 for(const w of wing){close(w.y-w.h/2,landing);close(w.y+w.h/2,11.26);close(Math.abs(w.x)-w.w/2,head.w/2);}
 close(head.y-head.h/2,landing+2.30);close(head.y+head.h/2,11.26);
 const doors=rows.filter(r=>r.c==='#38484f');assert.equal(doors.length,4);
 for(const leaf of doors){assert.ok(leaf.z-leaf.d/2>head.z+head.d/2);assert.ok(Math.abs(leaf.x)+leaf.w/2<head.w/2);}
 const centres=rows.filter(r=>r.c==='#434c50');assert.equal(centres.length,12);
 for(const leaf of doors)assert.equal(centres.filter(r=>Math.abs(r.x-leaf.x)<leaf.w/2+.0001).length,3);
 const captured=[];Y.QiuNorthSteps.emit({add(k,g,m,c,p){if(k==='qiu-north-entry-panels'||k==='qiu-north-entry-framing')captured.push(p[1]);}});
 assert.equal(captured.length,rows.length);assert.ok(captured.every(id=>id===40));
});
