const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=process.env.PKU_APP_ROOT||path.resolve(__dirname,'..');
const read=n=>fs.readFileSync(path.join(root,n),'utf8');
const ctx=vm.createContext({YY:{},Float32Array,Map,Set,atob});
for(const name of ['math','geometry','bridge-guides','campus-terrain'])
 vm.runInContext(read('src/'+name+'.js'),ctx,{filename:name});
const Y=ctx.YY,T=Y.CampusTerrain,G=Y.BridgeGuides;

test('bridge guides clip the final sloping stone triangles to the width of the mapped route',()=>{
 const a=[0,0,-2],b=[0,0,2],c=[5,1,2],d=[5,1,-2];
 const mesh={points:[...a,...b,...c,...d],crossings:[0,1,2,0,2,3]};
 const graph={edges:[{source:'way/835960151',id:42,points:[[1,0],[4,0]]},
                     {source:'unrelated',id:11,points:[[1,0],[4,0]]}]};
 const result=require(path.join(root,'tools/west-bridge-guides.cjs'))(graph,mesh);assert.deepEqual(Object.keys(result),['42']);
 let area=0;
 for(let i=0;i<result[42].length;i+=9){
  const [a,b,c]=[i,i+3,i+6].map(k=>result[42].slice(k,k+3));
  for(const [x,y,z] of [a,b,c]){
   assert(x>=1&&x<=4&&Math.abs(z)<=.900001);
   assert(Math.abs(y-x/5)<1e-6);
  }
  area+=((b[2]-a[2])*(c[0]-a[0])-(b[0]-a[0])*(c[2]-a[2]))/2;
 }
 assert(Math.abs(area-5.4)<1e-6);
 T.registerDecks(null);
 assert.equal(G.fit('route-42-pond-ground-cut-6'),null);
});

const scene='assets/runtime-v46/scene/',packet=scene+'relief-walkways.json';
test('the three prepared route strips cover their slabs from both banks at a 20 cm clearance',
 {skip:!fs.existsSync(path.join(root,packet))},()=>{
 const network=JSON.parse(read(scene+'relief-effective.json')).campus.network;
 const walkways=JSON.parse(read(packet));assert(Object.keys(walkways.bridgeGuides||{}).length>=3);
 T.registerDecks(walkways);
 for(const id of network.edges.filter(e=>['way/835960151','way/970687416','way/1192032408'].includes(e.source)).map(e=>e.id)){
  assert(walkways.bridgeGuides[id]);
  const {points:[a,b],length}=network.edges[id],dx=(b[0]-a[0])/length,dz=(b[1]-a[1])/length;
  const mesh=G.fit('route-'+id+'-pond-ground-cut-16').v;
  for(const side of [-.84,0,.84])for(let i=0;i<50;i++){
   const t=length*(i+.5)/50,x=a[0]+t*dx-side*dz,z=a[1]+t*dz+side*dx;
   const floor=T.walkFloor(x,z,true);assert.notEqual(floor,null);
   assert(Math.abs(G.floor(id,x,z)-floor)<.00002,'browse floor lost its own deck');
   let height=-Infinity;
   for(let j=0;j<mesh.length;j+=24){
    const px=mesh[j],pz=mesh[j+2],ux=mesh[j+8]-px,uz=mesh[j+10]-pz,vx=mesh[j+16]-px,vz=mesh[j+18]-pz;
    const det=ux*vz-uz*vx;if(Math.abs(det)<1e-10)continue;
    const u=((x-px)*vz-(z-pz)*vx)/det,v=(ux*(z-pz)-uz*(x-px))/det;
    if(u>=-1e-6&&v>=-1e-6&&u+v<=1.000001)height=Math.max(height,mesh[j+1]+u*(mesh[j+9]-mesh[j+1])+v*(mesh[j+17]-mesh[j+1]));
   }
   assert(Math.abs(height-floor-.20)<.00002,'guide lost the stone top at '+[id,t,side]);
  }
 }
 T.registerDecks(null);
 assert.equal(G.floor(42,0,0),null);
});
