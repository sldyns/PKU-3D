'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const app=process.env.PKU_APP_ROOT||path.resolve(__dirname,'..');
const packet=process.env.PKU_BEIGONG_PACKET||path.join(app,'assets/runtime-v46/scene/relief-walkways.json');
const angle=.015488602403984619,cos=Math.cos(angle),sin=Math.sin(angle);
const north=(u,v)=>[-303.98405-u*cos-v*sin,-180.6908+u*sin-v*cos];
const west=(u,v)=>[-313.46021+.015488*u-.999880*v,-146.81154+.999880*u+.015488*v];
const close=(actual,expected,delta=.003)=>assert(Math.abs(actual-expected)<delta,`expected ${expected}, got ${actual}`);

function runtime() {
  const env=vm.createContext({YY:{},Float32Array,atob,performance});
  const source=name=>fs.readFileSync(path.join(app,'src',name+'.js'),'utf8');
  for(const name of ['data','math','geometry','models','footprints','network','architecture-adapter',
                     'architecture-v30','landscape-v42','campus-terrain','walk-network']) vm.runInContext(source(name),env);
  const viewer=source('app-v29');
  vm.runInContext(viewer.slice(0,viewer.indexOf('/* Time-based orbit transitions')),env);
  const Y=env.YY;
  Y.CampusTerrain.configure(JSON.parse(fs.readFileSync(path.join(app,'data/campus-relief.json'))));
  Y.CampusTerrain.registerDecks(JSON.parse(fs.readFileSync(packet)));
  return Y;
}

function walk(Y,line) {
  const walker=Y.WalkNetwork.createWalker(Y.CAMPUS,{network:{nodes:[{},{}],edges:[{a:0,b:1,points:line,w:2}]}});
  assert(walker.enterNearby(line[0]));
  close(Math.hypot(...line[0].map((v,k)=>v-walker.position[k])),0,.01);
  const visited=[[...walker.position]],levels=[];
  let previous=walker.supportHeight(),blocked;
  for(let j=1;j<line.length&&!blocked;j++) {
    const a=line[j-1],b=line[j],count=Math.ceil(Math.hypot(a[0]-b[0],a[1]-b[1])/.018);
    for(let i=1;i<=count;i++) {
      const p=a.map((start,k)=>start+(b[k]-start)*i/count);
      if(!walker.tryStep(p)) {
        blocked={p,body:Y.CampusTerrain.wallHits(...p,previous+.23,previous+1.68,.22)};
        break;
      }
      const y=walker.supportHeight();
      if(y-previous>.10) levels.push(y);
      previous=y;visited.push([...walker.position]);
    }
  }
  for(const p of visited.slice(0,-1).reverse()) assert(walker.tryStep(p),'same tread is reachable on descent');
  return {levels,blocked,last:visited.at(-1)};
}

test('Beigong north visitor follows eight levels, turns on the terrace, and reaches the closed upper door',
 {skip:!fs.existsSync(packet)},()=>{
  const Y=runtime(),toe=3.442,platform=2.453245;
  const paving=Y.CampusTerrain.height(...north(5.012,toe))+.12;
  const levels=Array.from({length:8},(_,i)=>paving+(platform-paving)*(i+1)/8)
    .concat(platform+.20,platform+.40,platform+.60);
  for(const u of [4.02,5.012,6.02]) {
    const {levels:actual,blocked,last}=walk(Y,[north(u,4.6),north(u,.818),north(0,.818),north(0,0)]);
    assert.equal(actual.length,11,'two flights with one intervening terrace');
    actual.forEach((y,i)=>close(y,levels[i]));
    assert(blocked?.body,'the closed door panel meets the capsule');
    const target=north(0,.33);close(Math.hypot(last[0]-target[0],last[1]-target[1]),0,.035);
  }
  for(const u of [3.31,6.71]) {
    const side=walk(Y,[north(u,4.2),north(u,1.25)]);
    assert(side.blocked?.body,'stone cheek stops the approach');
    assert.equal(side.levels.length,0);
  }
  const front=walk(Y,[north(2.5,4.6),north(2.5,.56)]);
  assert(front.blocked);assert.equal(front.levels.length,0,'the terrace has no extra stair here');
  const shortcut=walk(Y,[north(5.012,4.6),north(5.012,.60),north(0,.60)]);
  assert(shortcut.blocked,'cannot enter the second short tread directly through its solid side');
  assert.equal(shortcut.levels.length,8);
});

test('Beigong west stone nosings support the upper bevel of every projecting dressed course',
 {skip:!fs.existsSync(packet)},()=>{
  const terrain=runtime().CampusTerrain;
  // Nine millimetres beyond the box, on the bevel from projection 16 to 1 mm
  // with a 5 mm rise. This position is over the preceding tread in the old bake.
  // These points lie only a few micrometres inside the rendered inner arris.
  // Ordinary nearest-Float32 packing moves them off that face on both flights.
  close(terrain.courtFloor(105,-316.9314791999953,-148.1579384000013),2.068998,.00002);
  close(terrain.courtFloor(105,-318.4879207999971,-145.33349360000145),1.388998,.00002);
  const bevel=.005*(.009-.001)/(.016-.001);
  for(const u of [-1.35,1.35]) {
    for(let i=0;i<9;i++) close(terrain.courtFloor(105,...west(u,5.689-.32*i+.009)),1.117+.136*i-bevel);
    for(const [v,y] of [[1.38,2.336],[1.03,2.467],[.68,2.598]])
      close(terrain.courtFloor(105,...west(u,v+.009)),y-bevel);
  }
});
