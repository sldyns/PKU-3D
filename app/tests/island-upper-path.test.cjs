const {test}=require('node:test');
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const app=path.resolve(__dirname,'..'),scope=vm.createContext({YY:{},Float32Array,atob});
for(const file of ['data','math','geometry','models','footprints','architecture-v30','landscape-v42','campus-terrain','island-upper-path']){
 const filename=path.join(app,'src',file+'.js');
 vm.runInContext(fs.readFileSync(filename,'utf8'),scope,{filename});
}
const Y=scope.YY,T=Y.CampusTerrain;
T.configure(JSON.parse(fs.readFileSync(path.join(app,'data/campus-relief.json'))));
const walk=[],rows=[],materials=new Set();
Y.IslandUpperPath.emit({add(key,g,matrix,colour,meta){
 assert.equal(meta[1],849);assert.equal(T.isSurface(key),true);
 const {v}=T.warp(key,g);materials.add(colour);
 for(let i=0;i<v.length;i+=24){
  const tri=[0,8,16].map(j=>Array.from(v.slice(i+j,i+j+3)));
  walk.push(...tri.flat());rows.push(tri);
 }
}});
walk.crossingEnd=0;T.registerDecks(walk);
test('upper flagstones connect the bridge-head paving to the pavilion court at the accepted heights',()=>{
 assert.equal(materials.size,1);
 // Samples inside the final entry seam, both sides of the crossing and plaza.
 for(const [x,z] of [[-80.643,-163.05],[-80.57,-162.15],[-78.6,-159.99],[-76.76,-159.84],
    [-71,-160.08],[-64.1,-160.27],[-60.4,-159.34],[-57.7,-157.93],[-54.9,-156.4],[-52,-155.03]]){
  const h=T.walkFloor(x,z);
  assert.notEqual(h,null,'missing flagstone at '+[x,z]);assert.equal(T.walkFloor(x,z,true),null);
  assert.ok(Math.abs(h-T.ground(x,z))<.20,'incoherent relief at '+[x,z]);
 }
 assert.ok(Math.abs(T.walkFloor(-80.643,-163.05)-3.533)<.012);
});
test('the existing crossing, forecourt, two sculpture pedestals and mapped trunks retain clear footprints',()=>{
 for(const [x,z] of [[-59.3,-159.5],[-58.9,-158.55],[-51,-155],[-80.643,-163.10],
   [-79.17788,-168.71689],[-77.06841,-151.37331],[-82.43494,-163.55843],[-77,-157],[-63,-157],[-53.68348,-158.58897]]){
  assert.equal(T.walkFloor(x,z),null,'new face intrudes at '+[x,z]);
 }
 let area=0;
 for(const t of rows){
  const [a,b,c]=t,q=(b[2]-a[2])*(c[0]-a[0])-(b[0]-a[0])*(c[2]-a[2]);
  assert.ok(q>=-1e-9,'downward triangle');area+=q/2;
 }
 assert.ok(area>43.62&&area<43.65,'fitted area '+area);
});
