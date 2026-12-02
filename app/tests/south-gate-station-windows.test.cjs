'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const root=path.resolve(__dirname,'..');
const ctx=vm.createContext({YY:{},Float32Array,document:{createElement:()=>({getContext:()=>new Proxy({},{get:()=>()=>{}})})}});
for(const n of ['data','math','geometry','models','footprints','legacy/landmarks','architecture-adapter','architecture-v30','building042-v46']){
 vm.runInContext(fs.readFileSync(path.join(root,'src',n+'.js'),'utf8'),ctx,{filename:n});
}
const Y=ctx.YY,building=Y.CAMPUS.features.find(f=>f.properties.pickId===137),out=[];
const builder=new Y.Builder({add(k,g,m,c,p){out.push({k,g,m,c,p});}});
Y.Architecture30.render(builder,building,(k,g,c,mat,id)=>builder.e.add(k,g,Y.M.identity(),c,[mat,id,0,0]));
const yaw=Math.atan2(7.606,222.494),co=Math.cos(yaw),si=Math.sin(yaw);
const local=([x,y,z])=>[(x-164.069)*co-(z-740.678)*si,y,(x-164.069)*si+(z-740.678)*co];

test('only the two panes beside the South Gate Station door receive the photographed red lattice',()=>{
 for(const n of ['visibility','south-gate-station-eaves'])vm.runInContext(fs.readFileSync(root+'/src/'+n+'.js','utf8'),ctx);
 const part=Y.SouthGateStationEaves.windowLattice,key='042-west-annex-facade-18-box';
 const windows=out.filter(r=>r.k===key),geo=windows[0].g;
 const source=Float32Array.from(windows.flatMap(r=>[...r.m,...Y.M.color(r.c),1,...r.p,0,0,1,1]));
 const bounds=Y.Visibility.prepare(source,geo),fit=part.fit(key,source,bounds,geo);
 assert.equal(windows.length,62);assert.equal(fit.count,44);
 const xs=[],unchanged=[];
 for(let i=0,next=0;i<source.length;i+=28){
  const row=source.subarray(i,i+28);
  if(next<fit.data.length&&row.every((v,j)=>v===fit.data[next+j])){
   assert.deepEqual(fit.spatial.slice(next/28*5,next/28*5+5),bounds.slice(i/28*5,i/28*5+5));
   unchanged.push(row);next+=28;continue;
  }
  const [u,,v]=local([row[12],row[13],row[14]]);
  assert(Math.abs(v+.235)<.002);
  xs.push(u);
 }
 for(const x of [-14.4,-4.8])assert.equal(xs.filter(u=>Math.abs(u-x)<.65).length,9);
 assert.equal(unchanged.filter(r=>r[20]===5).length,4,'all glazing rows including the door survive exactly');
 assert.equal(part.fit(key,fit.data,fit.spatial,geo),null);
 assert.equal(part.fit(key.replace('18','17'),source,bounds,geo),null);
 const foreign=source.slice();for(let i=21;i<foreign.length;i+=28)foreign[i]=136;
 assert.equal(part.fit(key,foreign,bounds,geo),null);
 const detail=[];part.emit({add:(...args)=>detail.push(args)});
 assert.equal(detail.length,1);
 const [draw,lattice,,color,meta]=detail[0];assert.equal(draw,'south-gate-station-window-lattice');
 assert.equal(meta[1],137);assert.equal(color,'#9b3b2d');
 // Sample the actual front triangles. Check an open centre surrounded by
 // the stepped arms and separate through-lights above and below the motif.
 const faces=[];
 for(let i=0;i<lattice.v.length;i+=24){
  const p=[0,8,16].map(j=>lattice.v.slice(i+j,i+j+3));
  assert(p.every(([x,y,z])=>(Math.abs(x-(-14.4+9.05))<=.943||Math.abs(x-(-4.8+9.05))<=.943)&&y>=.499&&y<=3.001&&z>=-.257&&z<=-.209));
  if(p.every(v=>Math.abs(v[2]+.21)<.0001))faces.push(p);
 }
 function wood(x,y,s){
  const px=[-14.4,-4.8][s]+9.05+(s?-1:1)*(x/240-.5)*1.884,py=.5+y/260*2.5;
  return faces.some(t=>{
   const h=t.map((a,i)=>{const b=t[(i+1)%3];return (b[0]-a[0])*(py-a[1])-(b[1]-a[1])*(px-a[0]);});
   return h.every(v=>v>=-1e-8)||h.every(v=>v<=1e-8);
  });
 }
 for(const s of [0,1]){
  for(const [x,y] of [[190,144],[176,131],[204,128],[183,137],[197,123],[133,70],[171,242],[24,218],[137,160],[238,100]])assert(wood(x,y,s),'pictured wood at '+[x,y,s]);
  for(const [x,y] of [[190,130],[180,140],[200,120],[170,248],[68,158]])assert(!wood(x,y,s),'open glass at '+[x,y,s]);
 }
});
