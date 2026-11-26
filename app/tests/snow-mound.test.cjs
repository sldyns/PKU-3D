const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=process.env.PKU_APP_ROOT||path.resolve(__dirname,'..');
const read=f=>fs.readFileSync(path.join(root,f),'utf8');
const ctx=vm.createContext({YY:{},Float32Array,Map,Set,atob});
for(const name of ['data','math','geometry','models','footprints','architecture-v30','heritage-data','heritage-v31','landscape-v42','visibility','ciji-gate','site-fabric','campus-terrain'])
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

test('only the lowest authored grave stone extends into the sloping soil',()=>{
 const rows=[],builder=Object.assign(Object.create(Y.Builder.prototype),{
  cache:{},e:{add(key,g,m,colour,meta){if(key==='box'){const row=new Float32Array(28);row.set(m);row.set(meta,20);rows.push(row);}}},sign(){}
 });
 Y.Heritage31.render(builder,tomb);
 const data=new Float32Array(rows.length*28);rows.forEach((r,i)=>data.set(r,i*28));
 assert.equal(rows.length,3);
 const mesh=Y.Geo.box(),support=require('../tools/ground-footings.cjs')((x,z)=>({floor:T.height(x,z)+.035}));
 support.register('box',data,()=>mesh);
 const baseY=T.objectHeight(1105,...tomb.properties.centre);for(let i=0;i<data.length;i+=28)data[i+13]+=baseY;
 const fits=support.corrections(),top=data[13]+data[5]/2,other=data.slice(28);
 assert.deepEqual(fits.box.slice(0,1),[0]);assert.ok(fits.box[1]>40&&fits.box[1]<230);assert.equal(fits.box.length,3);
 T.fitFootings('box',data,Y.Visibility.prepare(data,mesh),mesh,fits);
 assert.ok(Math.abs(data[13]+data[5]/2-top)<1e-5);
 assert.deepEqual(data.slice(28),other);
});
