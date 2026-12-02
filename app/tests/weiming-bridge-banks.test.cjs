const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=process.env.PKU_APP_ROOT||path.resolve(__dirname,'..'),ctx=vm.createContext({YY:{},Float32Array,Set,Map,atob});
for(const n of ['data','math','geometry','models','footprints','architecture-v30','landscape-v42','weiming-bridges310',
 'campus-terrain','water-crossing-contact','weiming-bridge-banks']){
 vm.runInContext(fs.readFileSync(path.join(root,'src',n+'.js'),'utf8'),ctx,{filename:n});
}
const Y=ctx.YY,T=Y.CampusTerrain,C=Y.WaterCrossingContact,W=Y.WeimingBridges310;
T.configure(JSON.parse(fs.readFileSync(path.join(root,'data/campus-relief.json'))));
const cells=new Map(),parts=new Map(),cell=(id,x,z)=>id+'/'+Math.floor(x)+'/'+Math.floor(z);
Y.WeimingBridgeBanks.emit({add(key,mesh,matrix,colour,meta){
 const v=mesh.v,id=meta[1];parts.set(key,v);
 for(let i=0;i<v.length;i+=24){
  const q=[0,8,16].map(j=>v.slice(i+j,i+j+3)),xs=q.map(p=>p[0]),zs=q.map(p=>p[2]);
  for(let x=Math.floor(Math.min(...xs));x<=Math.max(...xs);x++){
   for(let z=Math.floor(Math.min(...zs));z<=Math.max(...zs);z++){
    const k=cell(id,x,z);if(!cells.has(k))cells.set(k,[]);cells.get(k).push(q);
   }
  }
 }
}},T.height);
function top(id,x,z){
 let y=-Infinity;
 for(const [a,b,c] of cells.get(cell(id,x,z))||[]){
  const dx=x-a[0],dz=z-a[2],bx=b[0]-a[0],bz=b[2]-a[2],cx=c[0]-a[0],cz=c[2]-a[2];
  const det=bx*cz-bz*cx;if(Math.abs(det)<1e-9)continue;
  const u=(dx*cz-dz*cx)/det,v=(bx*dz-bz*dx)/det;
  if(Math.min(u,v,1-u-v)>=-1e-7)y=Math.max(y,a[1]+u*(b[1]-a[1])+v*(c[1]-a[1]));
 }
 return y;
}
test('every original approach is solid under its visible top and all three water openings stay clear',()=>{
 for(const id of [146,276,440]){
  const frame=C.frame(id);
  for(const s of [-2,0,2]){
   const [x,,z]=frame.point(frame.L/2,s,0);assert.equal(top(id,x,z),-Infinity);
  }
  for(const node of W.nodes.filter(n=>n.bridge===id))for(const p of node.plans){
   const original=W.split(p.raw,p).top;
   const fitted=C.fit('weiming310-approach-'+p.f.properties.pickId+'-'+p.segment,
    T.warp('site-walk-test-bridge',original),T.height).v;
   for(let i=0;i<fitted.length;i+=24){
    const a=[0,1,2].map(k=>fitted[i+k]);
    for(let j=0;j<=4;j++)for(let k=0;k<=4-j;k++){
     const [x,y,z]=a.map((q,l)=>q+(fitted[i+8+l]-q)*j/4+(fitted[i+16+l]-q)*k/4);
     const clearance=y-Math.max(top(id,x,z),T.height(x,z));
     assert.ok(clearance>0&&clearance<.081,'bridge '+id+' approach '+p.f.properties.pickId+' clearance '+clearance);
    }
   }
  }
 }
});
test('only exposed bank triangles above the waterline can admit a walker',()=>{
 for(const [key,v] of parts){
  const dry=key.endsWith('-dry');
  for(let i=1;i<v.length;i+=8)assert.ok(dry?v[i]>=-.5950001:v[i]<=-.5949999);
 }
 const f=C.frame(440),[x,,z]=f.point(f.L+1,-.8,0);
 assert.ok(top(440,x,z)>-.10);
 assert.ok(Y.Footprints.inside([x,z],Y.CAMPUS.features.find(f=>f.properties.pickId===252).geometry));
});
