const {test}=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=process.env.PKU_APP_ROOT||path.resolve(__dirname,'..');
const read=name=>fs.readFileSync(path.join(root,name),'utf8');
const ctx=vm.createContext({YY:{},atob,Float32Array});
for(const file of ['data','math','geometry','campus-terrain','jingchun-road-shoulder']){
 vm.runInContext(read('src/'+file+'.js'),ctx);
}
const Y=ctx.YY,T=Y.CampusTerrain;
T.configure(JSON.parse(read('data/campus-relief.json')));
const road=Y.CAMPUS.features.find(f=>f.properties.pickId===28),points=road.geometry.coordinates;
const ribbon=Y.Geo.ribbon(points,road.properties.width,.12).v;
const i=ribbon.length-48,x=ribbon[i],z=ribbon[i+2],dx=ribbon[i+8]-x,dz=ribbon[i+10]-z,length=Math.hypot(dx,dz);
const point=(s,n)=>[x+(dx*s-dz*n)/length,z+(dz*s+dx*n)/length];
function height(mesh,x,z){
 let top=null;
 for(let i=0;i<mesh.v.length;i+=24){
  const v=mesh.v,dx=x-v[i],dz=z-v[i+2],bx=v[i+8]-v[i],bz=v[i+10]-v[i+2],cx=v[i+16]-v[i],cz=v[i+18]-v[i+2];
  const den=bx*cz-bz*cx,a=(dx*cz-dz*cx)/den,b=(dz*bx-dx*bz)/den;
  if(a<-.0001||b<-.0001||a+b>1.0001)continue;
  const h=v[i+1]+a*(v[i+9]-v[i+1])+b*(v[i+17]-v[i+1]);
  top=top===null?h:Math.max(top,h);
 }
 return top;
}
test('the north verge joins the original Jingchun South Road edge and its soil through TIN breaks',()=>{
 let mesh;
 Y.JingchunRoadShoulder.emit({add(key,g,m,colour,properties){
  assert.equal(key,'site-walk-jingchun-shoulder');assert.equal(colour,'#c6d3b4');assert.equal(properties[0],0);
  mesh=T.warp(key,g);
 }});
 for(const s of [14.1,19,25,32,38.9])for(const n of [.0001,.2,.425,.7,.8499]){
  const q=point(s,n),h=height(mesh,...q),expected=T.height(...q)+.12-.10*n/.85;
  assert(h!==null&&Math.abs(h-expected)<.0001,'north shoulder at '+[s,n]);
 }
 for(const [s,n] of [[10,.2],[43,.2],[26,.9],[26,-.1],[26,-4.2]]){
  assert.equal(height(mesh,...point(s,n)),null,'unmodified street, parking area and junctions');
 }
});
const prepared=path.join(root,'assets/runtime-v46/scene/relief-walkways.json');
test('prepared shoulder carries the walker from road to verge without opening a crossing',{skip:!fs.existsSync(prepared)},()=>{
 T.registerDecks(JSON.parse(fs.readFileSync(prepared)));
 for(const n of [.02,.22,.45,.67,.83]){
  const q=point(26,n),h=T.walkFloor(...q);
  assert(h!==null&&Math.abs(h-T.height(...q)-(.12-.1*n/.85))<.0001,'foot at '+n);
  assert.equal(T.walkFloor(...q,true),null);
 }
});
