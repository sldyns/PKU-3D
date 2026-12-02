'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=process.env.PKU_APP_ROOT||path.resolve(__dirname,'..');
const read=f=>fs.readFileSync(path.join(root,f),'utf8');
const ctx=vm.createContext({YY:{},performance,atob,Float32Array,document:{createElement:()=>({getContext:()=>({scale(){}})})}});
for(const lib of ['data','math','geometry','models','footprints','network','architecture-adapter','architecture-v30',
 'landscape-v42','building043-v46','visibility','wusi-running-hall','walk-network','campus-terrain']){
 vm.runInContext(read('src/'+lib+'.js'),ctx,{filename:lib});
}
const viewer=read('src/app-v29.js');vm.runInContext(viewer.slice(0,viewer.indexOf('/* Time-based orbit transitions')),ctx);
const Y=ctx.YY,B=Y.Building043,H=Y.WusiRunningHall,T=Y.CampusTerrain;
T.configure(JSON.parse(read('data/campus-relief.json')));
const datum=T.objectHeight(138,0,0),byKey=new Map(),floors=[],court=[],walls=[];
const builder=new Y.Builder({add(k,g,m,col,p){if(!H.handles(k))return;
 let b=byKey.get(k);if(!b){b={g,rows:[]};byKey.set(k,b);}
 b.rows.push(...m,...Y.M.color(col),1,...p,0,0,1,1);
}});builder.lettering=()=>{};
B.render(builder,Y.CAMPUS.features.find(f=>f.properties.pickId===138),(k,g,c,m,id)=>builder.e.add(k,g,Y.M.identity(),c,[m,id,0,0]));
for(const [key,b] of byKey){
 const rows=Float32Array.from(b.rows);
 b.fit=H.fit(key,rows,Y.Visibility.prepare(rows,b.g),b.g);
}
function collect(k,g,m,kind){
 const isApron=k===H.apronKey;
 if(!kind&&!isApron)return;
 const mesh=isApron?T.warp(k,g):g;
 for(let i=0;i<mesh.v.length;i+=24){
  const p=[0,8,16].map(j=>{const pt=Y.M.apply(m,[...mesh.v.slice(i+j,i+j+3),1]).slice(0,3);
   if(!isApron)pt[1]+=datum;return pt;});
  const normal=Y.M.cross(Y.M.sub(p[1],p[0]),Y.M.sub(p[2],p[0]));
  const up=normal[1]/Math.hypot(...normal);
  if(kind==='wall'||kind==='solid')walls.push(...p.flat());
  if(kind!=='wall'&&up>.75){
   (kind==='deck'?court:floors).push(...p.flat());
   if(kind==='solid')court.push(...p.flat());
  }
 }
}
for(const [key,{fit,g}] of byKey){
 if(key!=='043-east-seating-box'&&key!=='043-terrace-front-wall-box')continue;
 for(let i=0;i<fit.data.length;i+=28)collect(key,g,fit.data.subarray(i,i+16),H.courtPart(key,fit.data,i));
}
H.emit({add(k,g,m){collect(k,g,m,H.courtPart(k));}});
const deck=floors.concat(court);deck.crossingEnd=0;deck.courts=[[138,floors.length/3,deck.length/3]];
deck.obstacles={version:2,regions:[{bounds:[183,568,219,707],mesh:walls}]};T.registerDecks(deck);
const world=([u,v])=>H.world(u,v);
function walk(points,inspect=()=>{}){
 const network={nodes:[],edges:[]},w=Y.WalkNetwork.createWalker(Y.CAMPUS,{network});w.position=world(points[0]);
 for(let i=1;i<points.length;i++){
  const a=points[i-1],b=points[i],n=Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/.07);
  for(let j=1;j<=n;j++){const q=a.map((x,k)=>x+(b[k]-x)*j/n);if(!w.tryStep(world(q)))return q;inspect(q,w.supportFloor());}
 }
 return null;
}
test('the central portal admits a runner from the track to each end of the indoor straight',()=>{
 const route=[[H.trackEdge(69)+.5,69],[15,69],[15,4],[15,113],[15,69],[H.trackEdge(69)+.5,69]];
 for(const p of [route,route.slice().reverse()])assert.equal(walk(p),null);
 for(const v of [3,32,64,75,90,123])assert.ok(walk([[29,v],[25,v]]),'closed facade at '+v);
 assert.ok(walk([[11,10],[8,10]]));assert.ok(walk([[15,3],[15,.6]]));
});
function covers(key,u,y,v){
 const b=byKey.get(key);
 for(let i=0;i<b.fit.data.length;i+=28){
  const m=b.fit.data.subarray(i,i+16),[x,z]=H.world(u,v),p=[x-m[12],y-m[13],z-m[14]];
  if([0,4,8].every(j=>{const axis=[m[j],m[j+1],m[j+2]];return Math.abs(Y.M.dot(p,axis))<.5*Y.M.dot(axis,axis);}))return true;
 }
 return false;
}
test('the track entrance and north windows are cut through every fitted wall row',()=>{
 for(const u of [19.69,26.45])for(const v of [68,69,70])for(const h of [.4,1.7,2.35]){
  assert.equal(covers(u<20?'043-east-upper-box':'043-east-under-stands-box',u,h,v),false);
 }
 for(const u of [4.55,8.35,12.25,17.9])for(const h of [5.45,8.54])assert.equal(covers('043-north-end-box',u,h,.045),false);
 assert.ok(covers('043-north-end-box',14.3,5.45,.045));
 for(const v of [5,46,69,98,126])assert.ok(H.trackEdge(v)-26.48>5&&H.trackEdge(v)-26.48<8);
});

test('both external flights meet a clear aisle through all five seating tiers',()=>{
 for(const dir of [-1,1]){
  const toe=69+dir*8.5,landing=toe+dir*(18*.32+.42);
  const route=[[28,toe-dir*.65],[27.18,toe-dir*.65],[27.18,landing],[20.02,landing],[20.02,dir<0?4:128]];
  const heights=[];
  assert.equal(walk(route,(p,h)=>heights.push(h-datum)),null);
  assert.ok(Math.abs(heights.at(-1)-4.41)<.002,'reach top tier at its actual height');
  const steps=new Set(heights.map(y=>Math.round(y*100)/100));
  for(const y of [3.05,3.22,3.39,3.56,3.73,3.90,4.07,4.24,4.41])assert.ok(steps.has(y),'fitted tread '+y);
  assert.equal(walk(route.slice().reverse()),null);
  // Check the slab itself: its top closes against the rear facade for
  // the main hall and the separately fitted extension at the south.
  assert.ok(covers('043-east-seating-box',19.74,4.39,dir<0?4:128));
 }
});

test('the south stand has continuous blue-grey tiers and a stepped aisle to its upper doorway',()=>{
 const key='043-east-seating-box',rows=byKey.get(key).fit.data;
 let tiers=0,northSeats=0;
 for(let i=0;i<rows.length;i+=28){
  const [,v]=H.local(rows[i+12],rows[i+14]),len=Math.hypot(rows[i+8],rows[i+10]);
  if(len<2){assert.ok(v<82.5);northSeats++;}
  else if(v>82.5){
   assert.ok(Math.abs(v-len/2-82.5)<.001&&Math.abs(v+len/2-131.8)<.001);
   assert.deepEqual(Array.from(rows.slice(i+16,i+19),x=>Math.round(x*255)),[131,147,166]);tiers++;
  }
 }
 assert.ok(northSeats>0);assert.equal(tiers,5);
 const route=[[28,76.85],[27.18,76.85],[27.18,83.68],[20.02,83.68],[20.02,94.5],[25.88,94.5]];
 const heights=[];
 assert.equal(walk(route,(_,h)=>heights.push(h-datum)),null);
 assert.ok(Math.abs(heights.at(-1)-3.05)<.002);
 assert.equal(walk(route.slice().reverse()),null);
 assert.ok(walk([...route,[26.70,94.5]]),'rail protects the front edge');
 for(const v of [93.2,94.5,95.8])for(const y of [4.6,5.8,7.1])assert.equal(covers('043-east-upper-box',19.67,y,v),false);
 assert.ok(covers('043-east-upper-box',19.67,5.7,96.66),'solid wall between the door and south return');
});


test('a visitor can use the entire lower podium passage between the two external stair landings',()=>{
 const wall='043-terrace-front-wall-box',u=25.75;
 for(const v of [56,68,69,70,82]){
  for(const h of [3.06,3.70,4.94])assert.ok(covers(wall,H.podiumFace-.02,h,v));
  assert.equal(covers(wall,H.podiumFace+.02,3.70,v),false);
 }
 const route=[[28,61.15],[27.18,61.15],[27.18,54.32],[u,54.32],
  [u,83.68],[27.18,83.68],[27.18,76.85],[28,76.85]];
 for(const line of [route,route.slice().reverse()]){
  assert.equal(walk(line,([x,v],h)=>{
   if(x===u&&v>54.32&&v<83.68)assert.ok(Math.abs(h-datum-3.05)<.002,'front tread at '+[x,v,h-datum]);
  }),null);
 }
 for(const v of [56,69,82]){
  const p=H.world(24,v);
  assert.ok(Math.abs(T.walkFloor(...p)-datum-4.96)<.002);
  assert.ok(Math.abs(T.courtFloor(138,...p)-datum-4.96)<.002);
 }
 for(const side of [24.8,26.7])assert.ok(walk([...route.slice(0,4),[u,64],[side,64]]),'the podium and lower railing protect both sides');
});
