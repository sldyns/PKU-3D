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

test('the north canopy span follows its glass, three crossbars and thirteen pairs of ribs and ties',()=>{
 const Y=load(),stairs=Y.QiuNorthSteps,cube=Y.Geo.box(),across=stairs.point(1,0),toe=stairs.point(0,0);
 const unit=[across[0]-toe[0],across[1]-toe[1]];
 function u(m){return (m[12]-toe[0])*unit[0]+(m[14]-toe[1])*unit[1];}
 function row(m,mat,tier,owner=40){
  const r=new Float32Array(28);r.set(m);r.set([mat,owner,0,tier],20);return r;
 }
 // Frozen entrance transforms before north-stair registration.
 const dx=-.9989083,dz=.0467147,lateral=47.43367/60,centre=[431.11862,481.26999];
 function box(x,width,height,depth){
  return [dx*width*lateral,0,dz*width*lateral,0,0,height,0,0,-dz*depth,0,dx*depth,0,
   centre[0]+dx*lateral*x,11.85,centre[1]+dz*lateral*x,1];
 }
 function fit(k,r){
  const a=stairs.fit(k,r,cube);
  assert.deepEqual(a.spatial,Y.Visibility.prepare(a.data,cube));
  assert.deepEqual(a.data.subarray(16),r.subarray(16));return a.data;
 }
 const ribAt=[],rodAt=[];
 for(const key of ['canopy-glass','canopy-crossbar']){
  const m=fit('v30-qiu36-'+key,row(box(0,61,.12,5),28,1.15));
  close(Math.hypot(m[0],m[2]),46*16/24,.00015);close(u(m),0,.00015);
 }
 for(let x=-30;x<=30;x+=5){
  const rr=row(box(x,.15,.24,5.1),37,1.18);
  const tie=row(box(x,.09,.1,.08),37,1.2);tie[5]=-2.90;tie[4]=-.13152;tie[6]=-2.81224;
  const rib=fit('v30-qiu36-canopy-rib',rr),rod=fit('v30-cyl8_1',tie);
  const oldRib=fit('v30-qiu36-entry-mullion',rr),oldRod=fit('v30-qiu36-entry-mullion',tie);
  for(const [m,old] of [[rib,oldRib],[rod,oldRod]]){
   assert.deepEqual(m.subarray(0,12),old.subarray(0,12));
   close(m[13],old[13]);close((m[12]-old[12])*unit[1]-(m[14]-old[14])*unit[0],0,.00008);
  }
  close(u(rib),u(rod),.0001);ribAt.push(u(rib));rodAt.push(u(rod));
 }
 close(Math.abs(ribAt.at(-1)-ribAt[0]),46*16/24*60/61,.0001);
 for(const s of [0,12])assert.ok(Math.abs(rodAt[s])<46*16/24/2-.15);
 // Shared rods of other owners and independent stair handrails keep their
 // section and registration. The lower glazing remains the collision face.
 const bystander=row(box(30,.09,.24,.08),37,1.2,41);
 assert.equal(stairs.fit('v30-cyl8_1',bystander,cube),null);
 const r=row(box(30,.09,.24,.08),37,1);assert.equal(stairs.collisionPart('v30-cyl8_1',r,0),'wall');
 assert.equal(stairs.collisionPart('v30-qiu36-canopy-glass',r,0),null);
 assert.equal(stairs.collisionPart('v30-qiu36-entry-glazing',r,0),'wall');
});
