'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.resolve(__dirname,'..'),scope=vm.createContext({YY:{},Float32Array});
for(const n of ['data','math','geometry','models','footprints','architecture-v30','landscape-v42','visibility','stone-boat'])vm.runInContext(fs.readFileSync(path.join(root,'src',n+'.js'),'utf8'),scope);
const Y=scope.YY,boat=Y.StoneBoat,row=new Float32Array(28);row.set(Y.M.identity());row[20]=10;row[21]=143;
function mesh(key){return boat.fit('047-'+key,row).geometry.v;}
test('the stone boat fits the recorded hull size, the northern reveal and the southern pair of deck posts',()=>{
 const points=[],posts=[[],[]];
 for(const key of ['hull','deck','rim','cap','rounded-coping']){
  const v=mesh(key);
  for(let i=0;i<v.length;i+=8){
   const [u,s]=boat.local(v[i],v[i+2]);points.push([u,s]);
   assert.ok(Number.isFinite(v[i+1])&&Math.abs(Math.hypot(...v.slice(i+3,i+6))-1)<.001);
   if(key==='cap'&&s>8.8&&s<9.4&&v[i+1]>1.8)posts[+(u>0)].push(u);
  }
 }
 const span=k=>Math.max(...points.map(p=>p[k]))-Math.min(...points.map(p=>p[k]));
 assert.ok(Math.abs(span(0)-6)<.07);assert.ok(Math.abs(span(1)-22)<.07);
 assert.ok(posts.every(p=>p.length>12));
 let upper=false,opening=false;const v=mesh('hull');
 for(let i=0;i<v.length;i+=24){
  const tri=[i,i+8,i+16].map(k=>{const [u,s]=boat.local(v[k],v[k+2]);return [u,v[k+1],s];});
  if(tri.every(p=>p[2]<-10.6)&&Math.min(...tri.map(p=>p[0]))<=0&&Math.max(...tri.map(p=>p[0]))>=0){
   if(tri.every(p=>p[1]>.7))upper=true;
   if(tri.every(p=>p[1]<.72))opening=true;
  }
 }
 assert.ok(upper);assert.equal(opening,false);assert.equal(boat.fit('047-hull',new Float32Array(28)),null);
});
test('the landing meets the mapped island road and the upper deck in their shared local datum',()=>{
 const road=Y.CAMPUS.features.find(f=>f.properties.id==='way/304218700').geometry.coordinates,ends=[];
 const v=mesh('approach');
 for(let i=0;i<v.length;i+=8){
  const [u,s]=boat.local(v[i],v[i+2]);
  if(v[i+4]<.8)continue;
  if(u< -8)ends.push([Math.min(...road.slice(1).map((b,j)=>Y.Footprints.distSegment([v[i],v[i+2]],road[j],b))),Math.abs(v[i+1]-Y.Landscape42.elevation(v[i],v[i+2])-.149)]);
  if(u>-3)assert.ok(Math.abs(v[i+1]-1.304)<.00002&&Math.abs(s)<=1.621);
 }
 assert.ok(ends.length>=2&&ends.every(([distance,height])=>distance<.001&&height<.001), JSON.stringify(ends));
});
