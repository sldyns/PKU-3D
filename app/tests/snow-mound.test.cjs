const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=process.env.PKU_APP_ROOT||path.resolve(__dirname,'..');
const read=f=>fs.readFileSync(path.join(root,f),'utf8');
const ctx=vm.createContext({YY:{},Float32Array,Map,Set,atob});
for(const name of ['data','math','geometry','models','footprints','architecture-v30','heritage-data','heritage-v31','snow1105-details','snow-memorial','landscape-v42','visibility','ciji-gate','site-fabric','campus-terrain'])
 vm.runInContext(read('src/'+name+'.js'),ctx,{filename:name});
const Y=ctx.YY,T=Y.CampusTerrain,survey=JSON.parse(read('data/site-survey.json'));
Y.SiteFabric.configure(survey,{},[]);T.configure(JSON.parse(read('data/campus-relief.json')));
const tomb=Y.CAMPUS.features.find(f=>f.properties.pickId===1105);

test('the gate-side entrance faces fifteen level treads up to the Snow memorial crest',()=>{
 const index=survey.stepRuns.findIndex(r=>r[0]===438),[foot,top]=survey.stepRuns[index][2],entry=Y.CijiGate.tombApproach();
 const dx=top[0]-foot[0],dz=top[1]-foot[1],length=Math.hypot(dx,dz),gap=Math.hypot(entry.p[0]-foot[0],entry.p[1]-foot[1]);
 assert.ok(gap>.95&&gap<1.15);
 assert.ok((foot[0]-entry.p[0])*Math.sin(entry.yaw)-(foot[1]-entry.p[1])*Math.cos(entry.yaw)>.999*gap);
 assert.ok((dx*Math.sin(entry.yaw)-dz*Math.cos(entry.yaw))/length>.999);
 const v=T.warp('site-steps-'+index,{v:[]}).v,levels=[];
 for(let i=0;i<v.length;i+=24){
  if(v[i+4]<.99)continue;
  assert.ok(Math.abs(v[i+1]-v[i+9])<1e-5&&Math.abs(v[i+1]-v[i+17])<1e-5);
  const x=(v[i]+v[i+8]+v[i+16])/3,z=(v[i+2]+v[i+10]+v[i+18])/3;
  assert.ok(Math.abs(Y.SiteFabric.treadHeight(x,z)-v[i+1])<.001);
  if(!levels.includes(v[i+1]))levels.push(v[i+1]);
 }
 assert.equal(levels.length,15);assert.ok(levels.at(-1)-levels[0]>1.80);
 assert.ok(levels.slice(1).every((h,i)=>h-levels[i]>.07&&h-levels[i]<.17));
 const centre=tomb.properties.centre;
 assert.ok(Math.abs(T.objectHeight(1105,...centre)-T.height(...centre))<.04);
 assert.ok(T.height(...centre)-T.height(...entry.p)>1.9);
});

function renderTomb(){
 const rows=[];
 const ink=new Proxy({measureText(t){return {width:40*t.length};}},{get:(o,k)=>k in o?o[k]:()=>{}});
 const builder=Object.assign(Object.create(Y.Builder.prototype),{cache:{},ctx:ink,signs:new Map(),nSigns:0,
  e:{add(key,g,m,c,meta){const data=new Float32Array(28);data.set(m);data.set(Y.M.color(c),16);data.set(meta,20);rows.push({key,g,data});}}
 });
 Y.Heritage31.render(builder,tomb);Y.SnowMemorial.emit(builder.e);return rows;
}
const world=(m,x,y,z)=>Y.M.apply(m,[x,y,z,1]);
function place(row){
 const {key,data,g}=row,shape=T.warp(key,g)||g,sp=Y.Visibility.prepare(data,shape);
 T.place(key,data,sp,shape,shape!==g);return shape;
}

test('a single hewn stone seats the gate-facing tablet and the two visitor flags follow soil',()=>{
 const rows=renderTomb(),base=rows.find(r=>r.key==='snow1105-hewn-base'),boxes=rows.filter(r=>r.key==='box');
 const earth=rows.find(r=>r.key==='site-walk-snow-earth');
 assert.equal(boxes.length,3);
 const ink=rows.filter(r=>r.key==='plane');assert.equal(ink.length,6);
 const support=require('../tools/ground-footings.cjs')((x,z)=>({floor:T.height(x,z)+.035}));
 support.register(base.key,base.data,()=>base.g);
 const soilMesh=place(earth);place(base);for(const r of boxes.concat(ink))place(r);
 const tablet=boxes.find(r=>r.data[5]>.3),d=tablet.data,top=base.data[13]+base.data[5]/2;
 assert.ok(Math.abs(Math.abs(d[0])/d[5]-1.77)<.02);assert.ok(Math.abs(d[10])>.22);
 assert.ok(Math.abs(d[13]-d[5]/2-top)<.0001);
 const fits=support.corrections();
 assert.ok(fits[base.key][1]>0&&fits[base.key][1]<160);
 T.fitFootings(base.key,base.data,Y.Visibility.prepare(base.data,base.g),base.g,fits);
 const seatVertices=new Set(),seatTriangles=[];
 for(let i=0;i<base.g.v.length;i+=24){
  const v=base.g.v;
  if([i,i+8,i+16].every(j=>v[j+1]===.5))seatTriangles.push([i,i+8,i+16].map(j=>world(base.data,v[j],.5,v[j+2])));
 }
 for(let i=0;i<base.g.v.length;i+=8){
  const v=base.g.v,p=world(base.data,v[i],v[i+1],v[i+2]);
  if(v[i+1]===-.5)assert.ok(p[1]<=T.height(p[0],p[2])+.035);
  if(v[i+1]===.5){seatVertices.add(v[i]+','+v[i+2]);assert.ok(Math.abs(p[1]-top)<.0001);}
 }
 assert.ok(seatVertices.size>=10);
 const inside=(p,tri)=>tri.every((a,i)=>{
  const b=tri[(i+1)%3];return (b[0]-a[0])*(p[2]-a[2])-(b[2]-a[2])*(p[0]-a[0])<=1e-6;
 });
 for(const x of [-.5,.5])for(const z of [-.5,.5])
  assert.ok(seatTriangles.some(t=>inside(world(d,x,-.5,z),t)),'tablet corner needs a stone seat');

 for(const row of ink){
  const m=row.data;assert.ok(m[10]<-.99);assert.ok(Math.abs(m[12]-d[12])+Math.abs(m[0]/2)<Math.abs(d[0]/2));
  assert.ok(Math.abs(m[13]-d[13])+m[5]/2<d[5]/2);assert.ok(Math.abs(d[14]-Math.abs(d[10])/2-m[14]-.003)<.001);
 }
 for(const r of boxes.filter(r=>r!==tablet)){
  const m=r.data;assert.ok(Math.abs(m[5]-.024)<.001);assert.ok(m[14]<base.data[14]-.6);
  for(const u of [-.5,.5])for(const v of [-.5,.5]){
   const p=world(m,u,.5,v),gap=p[1]-T.height(p[0],p[2]);assert.ok(gap>.13&&gap<.164);
  }
 }
 assert.ok(soilMesh.v.length>100);
});

test('archived podium cubes and atlas rows match the corrected visitor geometry',()=>{
 const [cx,cz]=tomb.properties.centre;
 const frozen=[[1,.24],[.28,3.4],[.22,1.65]];
 for(const [i,[height,depth]] of frozen.entries()){
  const old=new Float32Array(28);old[5]=height;old[10]=-depth;old[21]=1105;
  Y.SnowMemorial.fitLegacyBox(old,0);assert.ok(Math.abs(old[5]-[.70,.024,.024][i])<1e-5);
  const once=old.slice();Y.SnowMemorial.fitLegacyBox(old,0);assert.deepEqual(old,once);
 }
 const old=new Float32Array(28);old[0]=-1;old[5]=.075;old[10]=-1;old[12]=cx;old[13]=1.27;old[14]=cz+.603;old[20]=8;old[21]=1105;
 assert.ok(Y.SnowMemorial.fitLegacyLabel(old,0));assert.ok(Math.abs(old[13]-1.029)<.001);
 assert.equal(Y.SnowMemorial.fitLegacyLabel(old,0),false);
});
