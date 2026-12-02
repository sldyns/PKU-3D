const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const env=vm.createContext({YY:{},Float32Array});
for(const name of ['math','geometry','visibility','science-two-east-inscription']){
 vm.runInContext(fs.readFileSync(path.join(__dirname,'../src',name+'.js'),'utf8'),env);
}
const Y=env.YY,model=Y.ScienceTwoEastInscription,cube=Y.Geo.box();
const yaw=.04822,c=Math.cos(yaw),s=Math.sin(yaw);
function row(v,height,width,owner=26,u=-.060,angle=Math.PI/2){
 return [...Y.M.transform([412.714-c*u+s*v,height,306.477+s*u+c*v],[width,2.02,.09],yaw+angle),
  .2,.3,.4,1,28,owner,0,.73,0,0,1,1];
}
function vOf(m){return s*(m[12]-412.714)+c*(m[14]-306.477);}
function fitted(key,records){
 const data=new Float32Array(records.flat()),bounds=Y.Visibility.prepare(data,cube);
 return {data,bounds,result:model.fit(key,data,bounds,cube)};
}
test('only the exposed portions of the three native east window bands yield to the inscription',()=>{
 const north=-.69,ends=[.736,2.856,4.977],heights=[15.77,12.37,8.97];
 const windows=ends.map((end,i)=>row((end+north)/2,heights[i],end-north));
 const unaffected=[row(3.206,5.57,7.79),row(1.08,12.37,.5,25),
  row(1.08,12.37,.5,26,17.52,-Math.PI/2),row(1.08,12.37,2,26,-.06,0)];
 const {data,bounds,result}=fitted('v19-facade-glass',[...windows,...unaffected]);
 assert.equal(result.count,6);
 for(const [i,end] of [.21,2.29].entries()){
  const m=result.data.subarray(i*28,i*28+28),v=vOf(m),half=Math.hypot(m[0],m[2])/2;
  assert.ok(Math.abs(v-half-north)<1e-4);
  assert.ok(Math.abs(v+half-end)<1e-4);
 }
 assert.deepEqual(result.data.subarray(56),data.subarray(84));
 assert.deepEqual(result.spatial.subarray(10),bounds.subarray(15));
 assert.deepEqual(result.spatial,Y.Visibility.prepare(result.data,cube));
 const frame=fitted('v19-facade-frame',[row(4.977,8.97,.075),row(3.53,8.97,.075)]).result;
 assert.equal(frame.count,1);
 assert.ok(Math.abs(vOf(frame.data)-2.29)<1e-4);
 assert.equal(fitted('v19-facade-frame',unaffected).result,null);
});
test('three castings are readable from the east, clear of surviving glass, and share one mesh',()=>{
 const added=[];
 model.emit({add(key,g,m,color,meta){added.push({key,g,m,color,meta});}});
 assert.equal(added.length,1);
 const {g,m,meta}=added[0];
 assert.equal(meta[1],26);
 const byLevel=[[],[],[]];
 for(let j=0;j<g.v.length;j+=8){
  const p=Y.M.apply(m,[...g.v.slice(j,j+3),1]);
  const x=p[0]-412.714,z=p[2]-306.477,u=-c*x+s*z,v=s*x+c*z;
  assert.ok(u>=-.092&&u<.004);
  assert.ok(g.v.slice(j,j+8).every(Number.isFinite));
  byLevel[p[1]>15?0:p[1]>12?1:2].push([v,p[1]]);
 }
 for(const [i,group] of byLevel.entries()){
  const vs=group.map(p=>p[0]),ys=group.map(p=>p[1]);
  const extent=[Math.min(...vs),Math.max(...vs),Math.min(...ys),Math.max(...ys)];
  const end=[1.086,3.206,5.327][i],top=[18.15,14.75,11.35][i];
  assert.ok(extent[0]>[-.97,.4,2.5][i]&&extent[1]<end);
  assert.ok(extent[2]>top-2.3&&extent[3]<top-.6);
  assert.ok(extent[1]-extent[0]>1.48&&extent[3]-extent[2]>1);
 }
 for(let j=0;j<g.v.length;j+=24){
  const n=g.v.slice(j+3,j+6);
  assert.ok(Math.hypot(...n)>.99);
  if(Math.abs(n[2])>.99)assert.ok(n[2]>.99);
 }
 assert.ok(g.v.length/24<900);
});
