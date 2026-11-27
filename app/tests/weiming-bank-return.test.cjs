'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
const app=process.env.PKU_APP_ROOT||path.resolve(__dirname,'..'),read=file=>fs.readFileSync(path.join(app,file),'utf8');
const ctx=vm.createContext({YY:{},Float32Array});
for(const name of ['data','math','geometry','footprints','campus-terrain'])vm.runInContext(read('src/'+name+'.js'),ctx,{filename:name});
const Y=ctx.YY,T=Y.CampusTerrain,lake=Y.CAMPUS.features.find(f=>f.properties.pickId===252),ring=lake.geometry.coordinates[0];
T.configure(JSON.parse(read('data/campus-relief.json')));
function gradedCaps(){
 const source=Y.Geo.ribbon(ring,1.1,.25),current=T.warp('water-edge',source).v;
 const features=Y.CAMPUS.features;
 try{
  Y.CAMPUS.features=features.filter(f=>f!==lake);
  return {original:T.warp('water-edge',source).v,current};
 }finally{Y.CAMPUS.features=features;}
}
test('the five Weiming shoreline reaches retain their cap and close only its landward rim down to terrain',()=>{
 const {original,current}=gradedCaps();
 assert.deepEqual(current.subarray(0,original.length),original);
 const add=current.subarray(original.length),groups=new Set(),ids=[27,28,29,30,31,32,33,34,35,42,43,122,123,125],raw=Y.Geo.ribbon(ring,1.1,.25).v;
 const edges=ids.map(id=>{const start=id*48;return [id,raw[start],raw[start+2],raw[start+8],raw[start+10]];});
 function segment(x,z){
  for(const [id,a,b,c,d] of edges){
   const dx=c-a,dz=d-b,t=((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz);
   if(t>=-.0001&&t<=1.0001&&Math.hypot(x-a-dx*t,z-b-dz*t)<.0002)return id;
  }
  return null;
 }
 assert.ok(add.length>=4*48&&add.length%24===0);
 for(let i=0;i<add.length;i+=24){
  const vx=[i,i+8,i+16],a=vx.map(j=>add[j]),z=vx.map(j=>add[j+2]),y=vx.map(j=>add[j+1]);
  const px=(a[0]+a[1]+a[2])/3,pz=(z[0]+z[1]+z[2])/3;
  assert.ok(!Y.Footprints.inside([px,pz],lake.geometry));
  const id=segment(px,pz);assert.notEqual(id,null);groups.add(id);
  if(id>=27&&id<=35){
   const ends=Y.CAMPUS.features.find(f=>f.properties.pickId===146).geometry.coordinates;
   const [start,end]=ends;
   for(let j=0;j<3;j++)assert.ok((end[0]-start[0])*(z[j]-start[1])-(end[1]-start[1])*(a[j]-start[0])>-.001);
  }
  assert.ok(Math.abs((a[1]-a[0])*(z[2]-z[0])-(a[2]-a[0])*(z[1]-z[0]))<.0002);
  for(let j=0;j<3;j++){
   const offset=y[j]-T.height(a[j],z[j]);
   assert.ok(offset>=-.0001&&offset<=.2501);
   assert.ok(Math.abs(add[vx[j]+4])<1e-6);
  }
 }
 assert.deepEqual([...groups].sort((a,b)=>a-b),ids);
});
test('the bank closes the five pedestrian sightlines beneath the cap and leaves the eastern water view open',()=>{
 const {original,current}=gradedCaps(),sides=current.subarray(original.length),M=Y.M;
 function occludes(eye,water){
  const dir=M.sub(water,eye);
  for(let i=0;i<sides.length;i+=24){
   const [a,b,c]=[i,i+8,i+16].map(j=>sides.subarray(j,j+3));
   const e1=M.sub(b,a),e2=M.sub(c,a),p=M.cross(dir,e2),det=M.dot(e1,p);
   if(Math.abs(det)<1e-8)continue;
   const s=M.sub(eye,a),q=M.cross(s,e1),u=M.dot(s,p)/det,v=M.dot(dir,q)/det,t=M.dot(e2,q)/det;
   if(u>=0&&v>=0&&u+v<=1&&t>0&&t<1)return true;
  }
  return false;
 }
 assert.ok(occludes([-55.071,1.55101,-247.9176],[-56.37658,-.63,-238.98805]));
 assert.ok(occludes([-55.3932,1.59406,-62.1401],[-50.39767,-.63,-68.97276]));
 assert.ok(occludes([-235.16164,1.4467,-177.76911],[-231.72141,-0.63,-184.78361]));
 assert.ok(occludes([-202.57372,1.54676,-152.85479],[-198.28172,-0.63,-159.39006]));
 assert.ok(occludes([-82.38515,1.61989,-214.93847],[-74.55687,-0.63,-215.27891]));
 assert.equal(occludes([41.8576,1.56997,-253.9986],[42.03876,-.63,-244.72818]),false);
});
