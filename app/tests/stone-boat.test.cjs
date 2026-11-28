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

test('both stern posts have broad closed stone tops and the bow relief tapers into the masonry',()=>{
 const stone=mesh('cap'),rings=[[],[]];
 for(let i=0;i<stone.length;i+=24){
  if(stone[i+4]<.9999)continue;
  const tri=[0,8,16].map(j=>boat.local(stone[i+j],stone[i+j+2]));
  if(tri.every(p=>p[1]>8.8&&p[1]<9.4))rings[+(tri[0][0]>0)].push(...tri);
 }
 for(const top of rings){
  assert.equal(top.length,30);
  const u=top.map(p=>p[0]);assert(Math.abs(Math.max(...u)-Math.min(...u)-.23)<.0001);
 }
 const wave=mesh('rounded-coping');
 // Each ring is the first vertex of six successive quads. Test the beginning
 // and full crest of the first long wave in its local carving plane.
 const section=i=>Array.from({length:6},(_,j)=>{
  const k=(i*6+j)*48;return [wave[k],wave[k+1],wave[k+2]];
 });
 const reach=(ring,k)=>Math.max(...ring.map(p=>p[k]))-Math.min(...ring.map(p=>p[k]));
 const tip=section(0),crest=section(18);
 assert(reach(crest,1)>2.7*reach(tip,1));
 assert(reach(crest,2)<.033&&reach(crest,1)>.056);
});

test('the two solid rolled ends face the sides and retain their incised spiral',()=>{
 const cap=mesh('cap');
 for(const end of [-2.045,2.64]){
  const face=[];
  for(let i=0;i<cap.length;i+=24){
   const p=[0,8,16].map(j=>{const [u,v]=boat.local(cap[i+j],cap[i+j+2]);return [u,cap[i+j+1],v];});
   if(p.every(([u,,v])=>Math.abs(u-end)<.023&&v< -10.5)&&Math.sign(end)*cap[i+3]>.65)face.push(...p);
  }
  const span=k=>Math.max(...face.map(p=>p[k]))-Math.min(...face.map(p=>p[k]));
  assert.ok(face.length>200,'closed longitudinal end faces');
  assert.ok(span(0)>.016&&span(0)<.025,'incised relief depth');
  assert.ok(span(1)>.32&&span(2)>.34,'visible roll section');
 }
});

test('the spalled header above the opening exposes a recessed stone surface',()=>{
 const rim=mesh('rim'),depths=[];
 for(let i=0;i<rim.length;i+=8){
  const [u,v]=boat.local(rim[i],rim[i+2]),y=rim[i+1];
  if(u>-.97&&u<-.24&&y>.72&&y<1.1&&v< -10.8){
   const dressed=10.965-Math.max(0,1.26-y)*.23;
   depths.push(-v-dressed);
  }
 }
 assert.ok(depths.length>=12);
 assert.ok(Math.min(...depths)<-.023&&Math.max(...depths)>.019);
});
