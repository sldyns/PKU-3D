const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..'),base=process.env.PKU_SECOND_TEACHING_BASE||root;
const ctx=vm.createContext({YY:{Architecture30:{render(){}}},Float32Array,document:{createElement:()=>({getContext:()=>({scale(){}})})}});
for(const name of ['data','math','geometry','models','footprints','visibility','building026-v46','teaching-courtyard','teaching-two-west']){
 const dir=name==='teaching-two-west'?root:base;
 vm.runInContext(fs.readFileSync(path.join(dir,'src',name+'.js'),'utf8'),ctx,{filename:name});
}
const Y=ctx.YY,f=Y.TeachingCourtyard.feature,p=Y.Building026.plan(f),model=Y.TeachingTwoWest,records=[];
const sourceBuilder=new Y.Builder({add(key,g,m,color,meta,uv=[0,0,1,1]){if(key==='box')records.push([...m,...Y.M.color(color),1,...meta,...uv]);}});
Y.Building026.render(sourceBuilder,f,()=>{});
const rows=new Float32Array(records.flat());
const cube=Y.Geo.box(),spatial=Y.Visibility.prepare(rows,cube),fit=model.fit('box',rows,spatial,cube);
const added=[];
model.emit({add(key,g,m,color,meta){added.push({key,g,m,color,meta});}});
const origin=f.geometry.coordinates[0][0],far=f.geometry.coordinates[0][5],len=Math.hypot(far[0]-origin[0],far[1]-origin[1]);
const ux=(far[0]-origin[0])/len,uz=(far[1]-origin[1])/len;
const local=(x,z)=>[(x-origin[0])*ux+(z-origin[1])*uz,-(x-origin[0])*uz+(z-origin[1])*ux];
const point=q=>local(q.m[12],q.m[14]);
const ne=f.geometry.coordinates[0][1],se=f.geometry.coordinates[0][2];
const edge=(a,b,x,z)=>{
 const len=Math.hypot(b[0]-a[0],b[1]-a[1]),dx=(b[0]-a[0])/len,dz=(b[1]-a[1])/len;
 return [(x-a[0])*dx+(z-a[1])*dz,-(x-a[0])*dz+(z-a[1])*dx];
};
test('only the measured north, east and west window bays replace generic components',()=>{
 assert.ok(fit&&rows.length/28-fit.count>80);
 const kept=new Set();for(let i=0;i<fit.data.length;i+=28)kept.add([...fit.data.subarray(i,i+28)].join(','));
 for(let i=0;i<rows.length;i+=28){
  const [s,d]=local(rows[i+12],rows[i+14]);
  const x=rows[i+12],y=rows[i+13],z=rows[i+14],[n,nd]=edge(ne,origin,x,z),[e,ed]=edge(ne,se,x,z);
  const north=n>.05&&n<11.5&&Math.abs(nd)<.23&&y<14;
  const east=Math.abs(ed)<.23&&((e>.05&&e<5.6&&y<3.6)||(e>11.6&&e<16.9&&y>3.5&&y<14));
  if((d<-.20||s>30&&s<49)&&!north&&!east||![28,29].includes(rows[i+20])){
   assert.ok(kept.has([...rows.subarray(i,i+28)].join(',')));
  }
  if(north&&[28,29].includes(rows[i+20]))assert.ok(!kept.has([...rows.subarray(i,i+28)].join(',')));
 }
 assert.deepEqual(fit.spatial,Y.Visibility.prepare(fit.data,cube));
 assert.equal(model.fit('box',fit.data,fit.spatial,cube),null);
});
test('the lower forewing has six tall glazed fields and a separate storey behind the terrace',()=>{
 const glazing=added.filter(q=>q.key.endsWith('-glass'));
 const tall=glazing.filter(q=>point(q)[0]>49&&point(q)[1]>0&&q.m[5]>7&&Math.hypot(q.m[0],q.m[2])>1.5);
 assert.equal(tall.length,6);
 const stations=tall.map(q=>point(q)[0]).sort((a,b)=>a-b);
 assert.ok(stations[1]-stations[0]<stations[2]-stations[1]);
 for(const q of tall){
  const nearby=added.filter(v=>v.key.endsWith('-frame')&&Math.abs(point(v)[0]-point(q)[0])<.02&&v.m[5]<.11);
  assert.equal(nearby.length,7);
 }
 const upper=glazing.filter(q=>point(q)[0]>49&&point(q)[1]<-3.9&&q.m[13]>11.5);
 assert.ok(upper.length>=7);
});
test('all additions belong to building 92 and leave the west steps, bridge and lower court clear',()=>{
 const [s]=local(...Y.Building026.point(p.west,0,.26));
 for(const q of added){
  assert.equal(q.meta[1],92);
  for(let i=0;i<q.g.v.length;i+=8){
   const [x,y,z]=Y.M.apply(q.m,[...q.g.v.slice(i,i+3),1]),[a,b]=local(x,z);
   assert.ok(Number.isFinite(x+y+z));
   assert.ok(!(Math.abs(a-s)<5&&b>=-3.65&&b<=2.15&&y<4));
   if(q.key.startsWith('teaching92-north-')){
    const [u,dn]=edge(ne,origin,x,z);assert.ok(u>-.2&&u<10.4&&Math.abs(dn)<.65);
   }else if(q.key.startsWith('teaching92-east-')){
    const [u,de]=edge(ne,se,x,z);assert.ok(u>-.2&&u<17.1&&Math.abs(de)<1.5);
   }else assert.ok(x<260,'enters the courtyard');
  }
 }
 assert.ok(added.some(q=>q.key.endsWith('roof-soffit')));
 assert.ok(added.some(q=>q.key.endsWith('raised-name')&&q.g.v.length>24*200));
});
test('four tall west garden windows occupy the former name wall below four separate upper lights',()=>{
 const localGlass=added.filter(q=>q.key==='teaching92-west-glass'&&point(q)[0]<16.6);
 assert.deepEqual(localGlass.filter(q=>q.m[5]>7).map(q=>point(q)[0].toFixed(2)),['2.02','5.79','9.63','14.38']);
 assert.deepEqual(localGlass.filter(q=>q.m[13]>10).map(q=>point(q)[0].toFixed(2)),['3.38','5.96','8.73','14.49']);
 assert.ok(!added.some(q=>q.key==='teaching92-west-raised-name'));
});
