const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const scope=vm.createContext({YY:{},Float32Array,Map,Set});
for(const f of ['data','math','geometry','models','footprints','architecture-v30','landscape-v42','bridge1110-details','island-bridge-stonework']){
 const file=path.join(__dirname,'../src',f+'.js');
 vm.runInContext(fs.readFileSync(file,'utf8'),scope,{filename:file});
}
const Y=scope.YY,feature=Y.CAMPUS.features.find(f=>f.properties.id==='heritage/lake-flat-bridge');
const [x,z]=feature.properties.centre,parts=[];
Y.IslandBridgeStonework.emit({add:(key,g,m,c,p)=>parts.push({key,g,m,c,p})},x,z,feature.properties.pickId);
const group=key=>parts.filter(p=>p.key==='site-flat-bridge-'+key);
const bounds=(part,axis)=>{
 const coords=[];
 for(let i=0;i<part.g.v.length;i+=8)coords.push(Y.M.apply(part.m,[...part.g.v.slice(i,i+3),1])[axis]);
 return [Math.min(...coords),Math.max(...coords)];
};
test('filter removes only the twelve original pier boxes below the island bridge walking surface',()=>{
 const items=[];
 const builder=Object.assign(Object.create(Y.Builder.prototype),{origin:[0,0,0],rotation:0,cache:{},anim:0,
  e:{add:(key,g,m,c,p)=>items.push({key,m,p})}});
 assert.ok(Y.Landscape42.bridge(builder,feature));
 const boxes=items.filter(p=>p.key==='box');
 assert.equal(boxes.length,13);
 const source=new Float32Array((boxes.length+1)*28);
 for(const [n,{m,p}] of boxes.entries()){source.set(m,n*28);source.set(p,n*28+20);}
 source.set(source.slice(28,56),28*boxes.length);
 source[28*boxes.length+21]=1131;
 const removed=Array.from(Y.IslandBridgeStonework.oldBoxRows(source));
 assert.equal(removed.length,12);
 assert.ok(removed.every(i=>source[i+13]+source[i+5]*.5<1.17));
 assert.equal(boxes.filter((_,j)=>!removed.includes(j*28)).length,1);
 assert.equal(items.filter(p=>p.key.startsWith('landscape42-stone-slab')).length,20);
});
test('five profiled and carved spans seat on the six piers below the existing dressed deck',()=>{
 const fascia=group('lintel'),relief=group('scroll'),edge=group('coping'),courses=group('pier-course'),bearings=group('bearing');
 assert.deepEqual([fascia.length,relief.length,edge.length,courses.length,bearings.length],[5,5,5,18,6]);
 for(const p of parts){
  assert.equal(p.p[0],10);assert.equal(p.p[1],1110);
  assert.ok(bounds(p,1)[1]<=1.32001);
 }
 for(let i=0;i<5;i++){
  assert.ok(Math.abs(fascia[i].m[14]-z-(i-2)*1.43)<.00002);
  assert.equal(relief[i].m[14],fascia[i].m[14]);assert.equal(edge[i].m[14],fascia[i].m[14]);
  const f=bounds(fascia[i],0),r=bounds(relief[i],0),c=bounds(edge[i],0);
  assert.ok(r[0]<f[0]-.034&&r[1]>f[1]+.034);assert.ok(c[0]<f[0]&&c[1]>f[1]);
 }
 for(let i=0;i<6;i++){
  const pier=courses.slice(i*3,i*3+3),bearing=bearings[i];
  const heights=pier.map(p=>bounds(p,1));
  for(let k=1;k<3;k++)assert.ok(Math.abs(heights[k][0]-heights[k-1][1])<.00001);
  assert.ok(Math.abs(heights[2][1]-heights[2][0]-.302)<.00001);
  assert.ok(Math.abs(bounds(bearing,1)[0]-heights[2][1])<.00001);
  assert.ok(bounds(bearing,1)[1]>=1.12);
  assert.ok(bounds(bearing,0)[0]>bounds(pier[2],0)[0]+.06);
  assert.ok(Math.abs(bearing.m[14]-z-(i-2.5)*1.43)<.00002);
 }
});
