'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const context={YY:{}};
vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../src/lake-island-bridge-guide.js'),'utf8'),context);
const {compile}=context.YY.LakeIslandBridgeGuide;

const edge=(id,source,a,b,z0,z1)=>({id,source,a,b,points:[[0,z0],[0,z1]]});
const graph={edges:[
 edge(10,'way/1098805614',1,2,-4,0),
 edge(11,'way/1098805615',2,3,0,7),
 edge(12,'way/304218700',3,4,7,11),
 edge(13,'way/304218700',4,5,11,15)
]};
function sheet(w,z0,z1,h){
 const point=(x,z)=>[x,h(x,z),z];
 const a=point(-w,z0),b=point(-w,z1),c=point(w,z1),d=point(w,z0);
 return [a,b,c,a,c,d];
}
// The first tread is partly buried in a transverse camber. The deck includes
// two dressed slabs with an overlapping bevel on top of the load-bearing stone.
const stones=[
 [-2,-1,.12,.12],[-1,0,.34,.34],[0,7,.50,.50],[.30,3.40,.52,.52],
 [3.36,3.44,.50,.535],[3.44,6.7,.535,.535],[7,8,.32,.32],[8,9,.14,.14]
];
const ground=x=>.12+.03*x;
function crossing(){
 const points=stones.flatMap(([a,b,l,r])=>sheet(1.35,a,b,(_x,z)=>l+(z-a)/(b-a)*(r-l))).flat();
 return {points,crossings:Array.from({length:points.length/3},(_,i)=>i)};
}
function gradedGuide(id){
 const [a,b]=graph.edges.find(e=>e.id===id).points;
 return new Float32Array(sheet(.9,a[1],b[1],x=>ground(x)+.20).flatMap(([x,y,z])=>[x,y,z,0,1,0,0,0]));
}
function heightAt(x,z,xyz){
 let top=-Infinity;
 for(let i=0;i<xyz.length;i+=9){
  const ax=xyz[i],ay=xyz[i+1],az=xyz[i+2],bx=xyz[i+3]-ax,bz=xyz[i+5]-az,cx=xyz[i+6]-ax,cz=xyz[i+8]-az;
  const det=bx*cz-bz*cx;
  const u=((x-ax)*cz-(z-az)*cx)/det,v=((z-az)*bx-(x-ax)*bz)/det;
  if(u>=-1e-8&&v>=-1e-8&&u+v<=1+1e-8)top=Math.max(top,ay+u*(xyz[i+4]-ay)+v*(xyz[i+7]-ay));
 }
 return top;
}
test('island approach guides retain the upper surface at buried risers, overlapping stone and both landings',()=>{
 const guides=compile(graph,crossing(),gradedGuide);assert.deepEqual(Object.keys(guides),['10','11','12']);
 for(const e of graph.edges.slice(0,3)){
  const mesh=guides[e.id];
  for(const x of [-.899,-.61,0,.61,.899]){
   for(let z=e.points[0][1]+.006;z<e.points[1][1];z+=.053){
    const support=Math.max(ground(x),...stones.filter(([a,b])=>z>=a&&z<=b).map(([a,b,l,r])=>l+(r-l)*(z-a)/(b-a)));
    assert.ok(Math.abs(heightAt(x,z,mesh)-support)<1e-6,`edge ${e.id} at (${x}, ${z})`);
   }
   assert.equal(heightAt(.91,(e.points[0][1]+e.points[1][1])*.5,mesh),-Infinity);
  }
  for(let i=0;i<mesh.length;i+=9){
   const ax=mesh[i],az=mesh[i+2],bx=mesh[i+3],bz=mesh[i+5],cx=mesh[i+6],cz=mesh[i+8];
   assert.ok((bz-az)*(cx-ax)-(bx-ax)*(cz-az)>0,'upward winding');
  }
 }
});
test('an unrelated network receives no island guide and missing stone surfaces are detected',()=>{
 assert.deepEqual(Object.keys(compile({edges:[]},crossing(),()=>{throw Error('unexpected read');})),[]);
 assert.throws(()=>compile(graph,{points:[],crossings:[]},gradedGuide),/Missing island bridge stone tops/);
});
