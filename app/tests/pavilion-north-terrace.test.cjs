'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const dir=path.join(process.env.PKU_APP_ROOT||path.resolve(__dirname,'..'),'src'),ctx=vm.createContext({YY:{},Float32Array});
for(const name of ['data','math','geometry','honghu-marker','honghu-floor','pavilion-north-terrace','campus-terrain'])
 vm.runInContext(fs.readFileSync(path.join(dir,name+'.js'),'utf8'),ctx,{filename:name});
const Y=ctx.YY,T=Y.PavilionNorthTerrace,H=Y.HonghuFloor;
test('The north cut stays out of the two-metre garden path, east flight and photograph on the south slope',()=>{
 const f=Y.CAMPUS.features.find(f=>f.properties.pickId===215);
 const ribbon=Y.Geo.ribbon(f.geometry.coordinates,f.properties.width,.12).v;
 for(let k=0;k<ribbon.length;k+=24){
  const a=[ribbon[k],ribbon[k+2]],b=[ribbon[k+8],ribbon[k+10]],c=[ribbon[k+16],ribbon[k+18]];
  for(let i=0;i<=8;i++)for(let j=0;j<=8-i;j++){
   const u=i/8,v=j/8,w=1-u-v;
   assert(Math.abs(T.cut(u*a[0]+v*b[0]+w*c[0],u*a[1]+v*b[1]+w*c[1]))<1e-12);
  }
 }
 // A native triangle spans the inner bend. Its first two corners are on
 // bare soil, but moving either would pull down the ground under the ribbon.
 const pts=[[-297.0252686,3.4521384,-338.2897034],[-297.037262,3.4580994,-338.2643433],[-296.5089111,3.4644034,-338.2643433],
  [-296.741577,3.675692,-337.029877],[-296.751038,3.673024,-337.056305],[-297.279388,3.667942,-337.056305]];
 const v=new Float32Array(pts.flatMap(p=>[...p,0,1,0,0,0])),indices=new Uint16Array([0,1,2,3,4,5]);
 assert(T.cut(pts[0][0],pts[0][2])<-.02);
 for(const is of [undefined,indices]){
  const draw=Y.CampusTerrain.metricDrawMesh({v,indices:is},H.hillKey).v,soil=H.sampler(v,is);
  for(let k=0;k<24;k+=8)assert.equal(draw[k+1],v[k+1]);
  for(let k=24;k<48;k+=8)assert(draw[k+1]<v[k+1]-.20);
  for(let i=0;i<=8;i++)for(let j=0;j<=8-i;j++){
   const u=i/8,w=j/8,t=1-u-w;
   const at=axis=>u*v[axis]+w*v[8+axis]+t*v[16+axis];
   assert(Math.abs(soil(at(0),at(2))-at(1))<1e-6);
  }
 }
 for(let n=-18;n<1;n+=.125)for(let e=-18;e<=18;e+=.25)assert.equal(T.cut(...T.world(e,n)),0);
 for(const e of [-2.7,0,2.8])assert(T.cut(...T.world(e,T.face))<-.8);
 assert(T.cut(...T.world(7,7))===0);
});
test('Baked draw corners and the indexed furnishing sampler interpolate the same north slope',()=>{
 const coords=[T.world(-1,4.12),T.world(.1,4.38),T.world(-.65,5.01)];
 const v=new Float32Array(coords.flatMap(([x,z])=>[x,3.71,z,0,1,0,0,0]));
 const draw=Y.CampusTerrain.metricDrawMesh({v},H.hillKey).v;
 const sample=H.sampler(v,new Uint16Array([0,1,2]));
 const x=(v[0]+v[8]+v[16])/3,z=(v[2]+v[10]+v[18])/3;
 assert(Math.abs(sample(x,z)-(draw[1]+draw[9]+draw[17])/3)<1e-7);
 assert(v[1]>3.7&&draw[1]<2.8);
 for(let k=0;k<v.length;k+=8){
  assert.equal(draw[k],v[k]);assert.equal(draw[k+2],v[k+2]);
  assert(Math.abs(Math.hypot(...draw.subarray(k+3,k+6))-1)<1e-6);
 }
});
test('The photographed coping joins the plinth, bears on masonry and preserves an open stone pocket',()=>{
 const rows=new Map(),floor=(x,z)=>3.71+T.cut(x,z);
 T.emit({add:(key,geo,m,color,meta)=>{assert.equal(meta[1],390);rows.set(key,geo.v);}},floor);
 const wall=rows.get('pavilion-north-retaining-wall'),cap=rows.get('pavilion-north-terrace-cap');
 const corners=(v,tag)=>{const points=[];for(let i=0;i<v.length;i+=8)if(v[i+6]===tag){
  const [e,n]=T.local(v[i],v[i+2]);points.push([e,v[i+1],n]);}return points;};
 const bricks=corners(wall,-20),stone=corners(wall,-23),bed=corners(wall,-21),lip=corners(cap,-22);
 assert(bricks.length>100&&stone.length>20);assert(Math.abs(Math.max(...bricks.map(p=>p[1]))-(T.capY-.147))<.0001);
 assert(lip.some(([e,y,n])=>Math.abs(n-3.85)<1e-6&&Math.abs(y-4.01)<1e-6));
 for(const x of [-3.85,3.85]){
  const side=bed.filter(([e,,n])=>Math.abs(e-x)<.0001&&n>3.8);
  assert(side.some(([,y])=>y<floor(...T.world(x,3.85)))&&side.some(([,y])=>y>3.645));
 }
 assert(Math.abs(Math.max(...lip.map(p=>p[1]))-T.capY)<1e-6);
});
