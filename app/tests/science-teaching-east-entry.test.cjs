const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const scope=vm.createContext({YY:{},Float32Array});
for(const file of ['math','geometry','visibility','science-teaching-east-entry'])
 vm.runInContext(fs.readFileSync(path.join(__dirname,'../src',file+'.js'),'utf8'),scope);
const Y=scope.YY,E=Y.ScienceTeachingEastEntry,angle=Math.atan2(.393,8.839);
const east=Y.M.transform([297.274,0,180.020],[1,1,1],angle);
function row(matrix,owner=183){return Float32Array.from([...matrix,1,1,1,1,18,owner,0,.5,0,0,1,1]);}
function fit(key,geometry,data){
 const spatial=Y.Visibility.prepare(data,geometry);
 return E.fit(key,data,spatial,geometry);
}
test('the extended glass opening removes native masonry inside the near wing only',()=>{
 const wall=new Y.Geo.Geometry();
 function face(u,a,b){
  wall.quad([u,.30,b],[u,.30,a],[u,14.1,a],[u,14.1,b]);
 }
 face(1.79,-11,-4.39);face(0,-4.39,4.46);face(-65,-11,-4.39);
 const data=row(east),after=fit('science183-west259-cut-0',wall,data);
 const src=after.geometry.v;
 for(let i=0;i<src.length;i+=8)if(src[i]>1.7)assert.ok(src[i+2]<=-7.95);
 assert.ok(src.some((u,i)=>i%8===0&&u===-65));
 assert.deepEqual(after.spatial,Y.Visibility.prepare(after.data,after.geometry));
 assert.equal(fit('science183-west259-cut-0',wall,row(east,26)),null);
});
test('ordinary inset windows give way without altering neighbours, the west entry or their culling bounds',()=>{
 const cube=Y.Geo.box(),data=new Float32Array(28*5);
 for(const [i,u,v,owner] of [[0,0,-2.19,183],[1,1.79,-8,183],[2,0,2.23,183],[3,-64,0,183],[4,0,-2.19,26]]){
  const p=Y.M.apply(east,[u,2.5,v,1]),m=Y.M.transform(p.slice(0,3),[.1,2.35,2.75],angle);
  data.set(row(m,owner),i*28);
 }
 const bounds=Y.Visibility.prepare(data,cube);
 for(const key of ['box','recessFrametrue']){
  const after=E.fit(key,data,bounds,cube);assert.equal(after.count,3);
  [1,3,4].forEach((i,j)=>{
   assert.deepEqual(after.data.subarray(j*28,j*28+28),data.subarray(i*28,i*28+28));
   assert.deepEqual(after.spatial.subarray(j*5,j*5+5),bounds.subarray(i*5,i*5+5));
  });
 }
 assert.equal(E.handles('s183-landing'),false);
});
test('the former stone lip stays below the landing and the canopy clears the closed door',()=>{
 const slab=new Y.Geo.Geometry();
 slab.quad([0,.70,-7],[0,.70,-6],[2,.70,-6],[2,.70,-7]);
 const after=fit('s183-cut-2600',slab,row(east));
 for(let j=0;j<after.geometry.v.length;j+=8)assert.ok(after.geometry.v[j]<1.51);
 const parts=new Map();
 E.emit({add(k,g,m,colour,p){
  assert.equal(p[1],183);assert.ok(m.every(Number.isFinite)&&g.v.every(Number.isFinite));
  parts.set(k.replace('science-teaching-east-',''),g);
 }});
 const glass=parts.get('door-glass').v;
 for(let i=0;i<glass.length;i+=8){
  assert.equal(glass[i],1.74);assert.ok([.51,E.head].includes(glass[i+1]));
  assert.ok([E.north,E.south].includes(glass[i+2]));assert.ok(glass[i+3]>.99);
 }
 const values=(name,axis)=>parts.get(name).v.filter((_,i)=>i%8===axis);
 assert.ok(Math.min(...values('canopy-steel',1))>E.head+.20);
 assert.ok(Math.max(...values('canopy-glass',0))>6.20);
 assert.ok(Math.min(...values('canopy-ties',1))>E.head+.35&&Math.max(...values('canopy-ties',1))>7.4);
 assert.ok(Math.min(...values('reveals',0))<E.door);
 assert.ok(Math.max(...values('door-alloy',0))<1.83);
 assert.equal(E.yardWall[0][0],2.29);assert.equal(E.yardWall.at(-1)[1],-7.94);
});
