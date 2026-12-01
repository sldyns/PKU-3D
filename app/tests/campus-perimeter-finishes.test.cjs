'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const scope=vm.createContext({YY:{},Float32Array});
for(const name of ['math','geometry','visibility','campus-perimeter-finishes'])
 vm.runInContext(fs.readFileSync(path.join(__dirname,'../src',name+'.js'),'utf8'),scope);
const Y=scope.YY,model=Y.CampusPerimeterFinishes,cube=Y.Geo.box();
const line=[[426.320201439,-342.453676259],[426.445417266,-340.064115108]];
const dx=line[1][0]-line[0][0],dz=line[1][1]-line[0][1],yaw=Math.atan2(-dz,dx);
function source(n,y,h,d,material,id=0){
 const x=line[0][0]+(n+.5)*dx,z=line[0][1]+(n+.5)*dz;
 const m=Y.M.transform([x,y,z],[Math.hypot(dx,dz),h,d],yaw);
 return [...m,.65,.66,.63,1,material,id,0,1,0,0,1,1];
}
function fit(key,rows){
 const data=Float32Array.from(rows.flat()),spatial=Y.Visibility.prepare(data,cube);
 return model.fit(key,data,spatial,cube);
}
test('the renewal keeps the original footing and makes a low brick sill with alternating solid piers and steel mullions',()=>{
 const plinth=source(0,.30,.28,.44,10),wall=source(0,1.26,1.8,.36,24);
 const belt=n=>source(n,2.10,.11,.46,10),unrelated=source(0,2.10,.11,.46,10,77);
 const parts=[plinth,wall,belt(0),belt(1),belt(2),belt(14),unrelated],update=fit('box',parts);
 assert.equal(update.count,parts.length);
 const result=i=>update.data.subarray(i*28,i*28+28);
 assert.deepEqual(result(0).subarray(0,16),Float32Array.from(plinth.slice(0,16)));
 assert.equal(result(1)[20],27);
 assert.ok(Math.abs(result(1)[13]+result(1)[5]/2-.63)<1e-5);
 assert.deepEqual([2,3,4,5].map(i=>result(i)[20]),[27,29,27,27]);
 assert.deepEqual(result(6),Float32Array.from(unrelated));
 assert.deepEqual(update.spatial,Y.Visibility.prepare(update.data,cube));
});
test('the existing eastern tile instance becomes open steel and uses the original alignment including its end support',()=>{
 const row=source(0,.16,1,1,18),update=fit('perimeter336-east-tile-coping',[row]);
 assert.deepEqual(update.data.subarray(0,16),Float32Array.from(row.slice(0,16)));
 assert.equal(update.data[20],29);assert.equal(update.data[19],3);
 const v=update.geometry.v;
 assert.ok(v instanceof Float32Array);
 assert.ok(v.every(Number.isFinite));
 let sawPicket=false;
 for(let i=0;i<v.length;i+=24){
  const y=[v[i+1],v[i+9],v[i+17]];
  if(Math.min(...y)>1.4||Math.max(...y)<1.1)continue;
  const x=[v[i],v[i+8],v[i+16]];
  assert.ok(Math.max(...x)-Math.min(...x)<.06,'no continuous solid faces through the middle of the panel');
  sawPicket=true;
 }
 assert.ok(sawPicket);
 assert.deepEqual(update.spatial,Y.Visibility.prepare(update.data,update.geometry));
});
test('shared rowlock and moulding details follow only their source sections and retain opposite faces',()=>{
 const parts=[],engine={add:(key,g,m,colour,meta)=>parts.push({key,g,m,meta})};
 const run={a:line[0],c:line[1],campus:true};
 model.emitCourses(engine,[{...run,style:'tiled-wall'},{...run,style:'masonry'},{...run,style:'rubble'},{...run,style:'masonry',campus:false}]);
 assert.deepEqual(parts.map(r=>r.key),['perimeter-east-rowlock','perimeter-south-cap-moulding']);
 for(const {g,m,meta} of parts){
  assert.equal(meta[1],0);assert.ok(g.v.every(Number.isFinite));
  assert.ok(Math.abs(2.4*Math.hypot(m[0],m[2])-Math.hypot(dx,dz))<.00001);
  const normals=g.v.filter((_,i)=>i%8===5);
  assert.ok(normals.some(n=>n>.5)&&normals.some(n=>n<-.5));
 }
});
test('six side returns meet the generated rail ends and the outer gate frames on the terrain',()=>{
 const root=path.resolve(__dirname,'..'),ctx=vm.createContext({YY:{},Float32Array});
 const y=ctx.YY;y.CAMPUS=JSON.parse(fs.readFileSync(path.join(root,'data/campus.json')));
 for(const n of ['math','geometry','footprints','visibility','fences-v35','campus-terrain','campus-perimeter-finishes']){
  vm.runInContext(fs.readFileSync(path.join(root,'src',n+'.js'),'utf8'),ctx,{filename:n});
 }
 y.CampusTerrain.configure(JSON.parse(fs.readFileSync(path.join(root,'data/campus-relief.json'))));
 const runs=y.Fences35.plan(y.CAMPUS).filter(r=>r.campus&&r.a[0]>430&&r.c[0]>430&&r.a[1]>0&&r.a[1]<390);
 const records=[],key='perimeter335-portal-railing';
 y.CampusPerimeterFinishes.emitCourses({add(k,g,m,c,meta){if(k===key)records.push({g,m,c,meta});}},runs);
 const plinths=records.filter(r=>r.meta[0]===10),steel=records.filter(r=>r.meta[0]===29);
 assert.equal(plinths.length,6);assert.ok(steel.length>6);
 assert.equal(new Set(records.map(r=>r.g)).size,1);
 const originalEnds=runs.flatMap(r=>[r.a,r.c]),distance=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
 const ends=m=>[-.5,.5].map(t=>[m[12]+t*m[0],m[14]+t*m[2]]);
 const goals=[];
 for(const [id,offsets] of [[764,[[0,-18.825],[0,18.825]]],[765,[[.2,-10.3975],[1.75,9.1875]]],[766,[[2.6,-11.6725],[2.6,11.6725]]]]){
  const [x,z]=y.CAMPUS.features.find(f=>f.properties.pickId===id).geometry.coordinates;
  for(const [dx,dz] of offsets)goals.push({x,z,point:[x+dx,z+dz]});
 }
 for(const row of plinths){
  const [a,b]=ends(row.m),index=goals.findIndex(g=>distance(g.point,b)<.0001);
  assert.ok(index>=0);const [goal]=goals.splice(index,1);
  assert.ok(originalEnds.some(p=>distance(p,a)<.0001));
  assert.ok((a[1]-b[1])*(b[1]-goal.z)>0,'the complete segment lies beyond the visible gate face');
  const data=Float32Array.from([...row.m,...y.M.color(row.c),1,...row.meta,0,0,1,1]);
  const spatial=y.Visibility.prepare(data,row.g);y.CampusTerrain.place(key,data,spatial,row.g,false,runs);
  for(const [i,p]of [a,b].entries()){
   const h=data[13]+(i-.5)*data[1]-y.CampusTerrain.height(...p);
   assert.ok(Math.abs(h+.5*data[5]-.42)<.0001,'plinth top follows neighbouring fence datum');
   assert.ok(h-.5*data[5]<0,'lower edge reaches beneath the modelled ground');
  }
  const rails=steel.filter(r=>ends(r.m).every((p,k)=>distance(p,[a,b][k])<.0001));assert.equal(rails.length,2);
 }
 assert.equal(goals.length,0);
});
