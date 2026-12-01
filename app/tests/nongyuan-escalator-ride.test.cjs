'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=process.env.PKU_APP_ROOT||path.resolve(__dirname,'..'),read=f=>fs.readFileSync(path.join(root,f),'utf8');
const packetPath='assets/runtime-v46/scene/relief-walkways.json';

test('enter, ride hands-free, leave and return along the real floors of Nongyuan', {skip:!fs.existsSync(path.join(root,packetPath))},()=>{
 const env=vm.createContext({YY:{},performance,Float32Array,atob});
 for(const name of ['data','math','geometry','models','footprints','network','architecture-adapter','architecture-v30','landscape-v42','campus-terrain','nongyuan-treads','nongyuan-focus','walk-network'])
  vm.runInContext(read('src/'+name+'.js'),env,{filename:name});
 const app=read('src/app-v29.js');
 vm.runInContext(app.slice(0,app.indexOf('/* Time-based orbit transitions')),env);
 const Y=env.YY,t=Y.CampusTerrain;
 t.configure(JSON.parse(read('data/campus-relief.json')));t.registerDecks(JSON.parse(read(packetPath)));
 const site=Y.NongyuanFocus.escalator;
 const [cx,cz]=Y.CAMPUS.features.find(f=>f.properties.pickId===133).properties.centre;
 const co=Math.cos(site.rotation),si=Math.sin(site.rotation),datum=t.objectHeight(133,cx,cz);
 const world=(x,z)=>[cx+x*co+z*si,cz-x*si+z*co];
 const local=([x,z])=>[(x-cx)*co-(z-cz)*si,(x-cx)*si+(z-cz)*co];
 const campus={network:{nodes:[{},{}],edges:[{a:0,b:1,points:[[167,442],[168,442]],w:2}]},trees:[],fenceRuns:[]};
 let focused=true,phase=0;
 const walker=Y.WalkNetwork.createWalker(Y.CAMPUS,campus,{canRide:()=>focused,escalatorTime:()=>phase});
 const near=(a,b,eps=.003)=>assert.ok(Math.abs(a-b)<=eps,`${a} expected ${b}`);
 const walkTo=(x,z,stride=.065)=>{
  const a=walker.position,b=world(x,z),steps=Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/stride);
  for(let i=1;i<=steps;i++){
   const q=a.map((v,j)=>v+(b[j]-v)*i/steps);
   assert.ok(walker.tryStep(q),'walking to '+local(q));
  }
 };
 const enter=Y.NongyuanFocus.approach(false).p;
 assert.ok(walker.enterNearby(enter));
 near(Math.hypot(...walker.position.map((v,j)=>v-enter[j])),0);
 assert.equal(walker.rideEscalator(.1),false);
 walkTo(site.boardingX+.05,site.z);
 const start=local(walker.position)[0];
 focused=false;assert.equal(walker.rideEscalator(.16),false);
 focused=true;
 let y=walker.supportFloor(),ascended=0;
 for(let i=0;i<300;i++){
  phase+=.1;
  const moved=walker.rideEscalator(.1);
  if(!moved)break;
  const [x,z]=local(walker.position);near(z,site.z);
  const floor=t.courtFloor(133,...walker.position,y+.26);
  assert.ok(floor!=null);near(walker.supportFloor(),floor);
  const drawnTop=datum+Y.NongyuanTreads.supportHeight(site,x,phase);
  near(walker.supportHeight(),drawnTop);near(walker.footSurface(...walker.position),drawnTop);
  assert.ok(floor>=y-.003&&floor<=y+.19,'real tread or two-millimetre comb seam');y=floor;
  ascended++;
  if(i===19)near(x-start,2*site.horizontalSpeed);
 }
 assert.ok(ascended>0);near(local(walker.position)[0],site.exitX);
 near(y,datum+site.high);near(walker.travel,0);assert.equal(walker.moving,false);
 assert.equal(walker.rideEscalator(.16),false);
 walkTo(site.exitX+.54,site.z);walkTo(site.exitX+.54,-40.17);assert.equal(walker.rideEscalator(.16),false);
 near(walker.supportHeight(),datum+site.high);
 // Both levels meet the same map footprint at the old north entrance.
 // The upper gallery spans the low door, while feet on the forecourt must stop outside.
 const northDoor=(depth,side=0)=>[168.451-.046681*depth-.998910*side,458.596-.998910*depth+.046681*side];
 walkTo(site.exitX,-40.11);
 // A 35 mm substep placed the edge of the walking capsule in the old
 // 20 mm slot beside the upper return. Cross both sides of the notch.
 for(const stride of [.025,.035,.075]){
  walkTo(4.0,-40.11,stride);walkTo(-1.10,-40.11,stride);
 }
 walkTo(-14.25,-40.11);
 const overlap=northDoor(.14);
 walkTo(...local(overlap));near(walker.supportHeight(),datum+site.high);
 walkTo(-14.25,-40.11);walkTo(site.exitX,-40.11);
 walkTo(site.exitX+.54,-40.17);
 walkTo(site.exitX+.54,site.z);walkTo(site.exitX,site.z);
 walkTo(start,site.z);
 const before=local(walker.position)[0];
 walkTo(site.boardingX-.12,site.z);assert.ok(local(walker.position)[0]<before);
 assert.equal(walker.rideEscalator(.16),false);
 walkTo(...local(enter));
 near(walker.supportHeight(),datum+site.low);
 walkTo(-14.25,site.z);walkTo(...local(northDoor(.42)));
 near(walker.supportFloor(),datum+site.low);
 assert.ok(walker.surface(...overlap)>walker.supportFloor()+4);
 assert.equal(walker.tryStep(overlap),false,'ground-level feet cannot borrow the upper gallery');
 walkTo(-14.25,site.z);walkTo(...local(enter));
 // A visitor walking under the raised flight stays on the forecourt even
 // when the X/Z position and the animated tread line coincide.
 walkTo(site.lowerX-1.45,site.z-2);
 walkTo(-1.8,site.z-2);walkTo(-1.8,site.z);
 assert.ok(t.courtFloor(133,...walker.position)-walker.supportFloor()>2);
 assert.equal(walker.rideEscalator(.16),false);near(walker.supportHeight(),walker.supportFloor());
 walkTo(-1.8,site.z-2);walkTo(site.lowerX-1.45,site.z-2);walkTo(site.lowerX-1.45,site.z);
 // Strafe into the side panel mid-flight. The same collision that guards
 // manual walking and running must hold a rider inside the photographed lane.
 walkTo((site.riseStartX+site.riseEndX)/2,site.z);
 walker.yaw=site.rotation;
 for(let i=0;i<20;i++)walker.move(1,0,.1,true);
 const [,z]=local(walker.position);
 assert.ok(z>site.z-site.width/2&&z<site.z+.01);
});
