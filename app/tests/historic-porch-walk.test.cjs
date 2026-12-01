'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const app=process.env.PKU_APP_ROOT||path.resolve(__dirname,'..');
const packet=process.env.PKU_HISTORIC_PACKET||path.join(app,'assets/runtime-v46/scene/relief-walkways.json');
const read=name=>fs.readFileSync(path.join(app,'src',name+'.js'),'utf8');
function context(){
  const env=vm.createContext({YY:{},Float32Array,atob,performance});
  for(const name of ['data','math','geometry','models','footprints','architecture-adapter',
    'architecture-v30','landscape-v42','campus-terrain','walk-network']){
    vm.runInContext(read(name),env,{filename:name});
  }
  const code=read('app-v29');
  vm.runInContext(code.slice(0,code.indexOf('/* Time-based orbit transitions')),env);
  env.YY.CampusTerrain.configure(JSON.parse(fs.readFileSync(path.join(app,'data/campus-relief.json'))));
  return env.YY;
}
test('the Bei west threshold is recessed below the two original stone caps',()=>{
  const collector=require('../tools/historic-porch-walk.cjs'),Y=context();
  const row=new Float32Array(28);row[21]=112;
  const vertices=collector.fitGeometry('bei112-stone-platform',()=>Y.Geo.box(),row,Y).v;
  function top(x,z){
    let y=-Infinity;
    for(let j=0;j<vertices.length;j+=24){
      if(vertices[j+4]<.99)continue;
      const p=[0,8,16].map(k=>[vertices[j+k]*19.60,vertices[j+k+2]*52.20]);
      const edges=p.map(([a,b],k)=>(x-a)*(p[(k+1)%3][1]-b)-(z-b)*(p[(k+1)%3][0]-a));
      if(edges.every(n=>n>=-1e-8)||edges.every(n=>n<=1e-8))y=Math.max(y,(vertices[j+1]+.5)*.86);
    }
    return y;
  }
  for(const x of [-9.79,-9.57,-9.03])assert(Math.abs(top(x,-1.85)-.405)<1e-6);
  for(const z of [-3.11,-.59])assert(Math.abs(top(-9.78,z)-.86)<1e-6);
  assert.equal(top(-8.84,-1.85),.86,'solid platform behind the closed leaf');
});

const cases=[
  {name:'Cai south',id:109,a:[-203.19402,-205.557406],b:[-203.226948,-206.937047],
   door:2.45,levels:[.4972,.7486,1]},
  {name:'Jun south',id:111,a:[-151.48218,-210.473698],b:[-151.507019,-212.253525],
   door:4.45,levels:[.7325,.945,1.1575,1.37]},
  {name:'Bei south',id:112,a:[-93.828174,-210.601383],b:[-93.842506,-212.411331],
   door:4.8,levels:[.065,.28,.495,.71]},
  {name:'Bei west',id:112,a:[-106.220272,-240.489183],b:[-104.517822,-240.502655],
   door:1.8,levels:[-.015,.12,.255]}
];
test('all four historic exterior flights support the ascent and descent, with the interior closed',
  {skip:!fs.existsSync(packet)},()=>{
  const Y=context(),t=Y.CampusTerrain;
  t.registerDecks(JSON.parse(fs.readFileSync(packet)));
  for(const site of cases){
    const {a,b,levels}=site,d=Math.hypot(b[0]-a[0],b[1]-a[1]),ux=(b[0]-a[0])/d,uz=(b[1]-a[1])/d;
    const point=(s,u)=>[a[0]+ux*s-uz*u,a[1]+uz*s+ux*u];
    for(const u of [-.62,0,.62]){
      const start=point(-.36,u),end=point(d+site.door,u);
      const graph={nodes:[{},{}],edges:[{a:0,b:1,points:[start,end],w:2}]};
      const w=Y.WalkNetwork.createWalker(Y.CAMPUS,{network:graph});
      assert(w.enterNearby(start),site.name+' public approach');
      const history=[],seen=new Set();let blocked=false;
      for(let s=-.34;s<d+site.door;s+=.021){
        const p=point(s,u);
        if(!w.tryStep(p)){
          const feet=w.supportHeight();
          assert(t.wallHits(...p,feet+.23,feet+1.68,.22),site.name+' closed door stops the capsule');
          blocked=true;break;
        }
        const feet=w.supportHeight(),stone=t.courtFloor(site.id,...p);
        if(stone!=null){
          assert(Math.abs(feet-stone)<.0001,site.name+' top under feet');
          for(const y of levels)if(Math.abs(y-feet)<.001)seen.add(y);
        }
        history.push({p,feet});
      }
      assert(blocked,site.name+' door reached');
      assert.equal(seen.size,levels.length,site.name+' every rise visited');
      for(const {p,feet} of history.slice(0,-1).reverse()){
        assert(w.tryStep(p),site.name+' descent');
        assert(Math.abs(w.supportHeight()-feet)<.0001,site.name+' descent retraces the same support');
      }
      assert(!w.allowed(point(d+site.door+1,u)),site.name+' interior remains closed');
    }
  }
});
