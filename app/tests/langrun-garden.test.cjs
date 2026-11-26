const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=process.env.PKU_APP_ROOT||path.resolve(__dirname,'..');
const read=name=>fs.readFileSync(path.join(root,name),'utf8');
const ctx=vm.createContext({YY:{},Float32Array,Set,Map,atob});
for(const file of ['data','math','geometry','models','footprints','architecture-v30','landscape-v42','campus-terrain','langrun-garden'])
 vm.runInContext(read('src/'+file+'.js'),ctx,{filename:file});
const Y=ctx.YY,T=Y.CampusTerrain,garden=Y.LangrunGarden;
T.configure(JSON.parse(read('data/campus-relief.json')));
Y.LangrunNameStrokes=JSON.parse(read('data/langrun-name-strokes.json'));
const rows=new Map();
garden.emit({add(k,g,m,c,meta){rows.set(k,{g,m,meta});}});
const road=Y.CAMPUS.features.find(f=>f.properties.pickId===472),[a,b]=road.geometry.coordinates;
const L=Math.hypot(b[0]-a[0],b[1]-a[1]),u=[(b[0]-a[0])/L,(b[1]-a[1])/L];
const world=(t,s=0)=>[a[0]+u[0]*t-u[1]*s,a[1]+u[1]*t+u[0]*s];
const cross=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);

test('the flat span meets both graded approaches, with continuous support on each edge',()=>{
 const mesh=garden.surface(garden.topKey,T.height).v;
 for(let i=0;i<mesh.length;i+=8){
  const [x,y,z]=mesh.slice(i,i+3);
  assert.ok(Math.abs(y-garden.atDeck(x,z,T.height))<.00004);
  assert.ok(mesh[i+4]>.90);
 }
 for(const s of [-2,0,2]){
  for(const d of [0,L]){
   const p=world(d,s);assert.ok(Math.abs(garden.atDeck(...p,T.height)-T.height(...p)-.12)<1e-6);
  }
  for(let d=6.95;d<=20.18;d+=.11)assert.ok(Math.abs(garden.atDeck(...world(d,s),T.height)-1.28)<1e-6);
 }
 const inside=world(12.5),off=world(12.5,3);assert.ok(garden.ownsRoute(...inside));assert.equal(garden.ownsRoute(...off),false);
 const top=T.height(...world(L+12,-1.4)),bank=T.height(...world(L));
 assert.ok(top-bank>1.0);
});

test('ink follows each exposed rock facet and retains the photographed area of the trace',()=>{
 const {g:rock,m}=rows.get('langrun-name-rock'),{g:ink,m:paint}=rows.get('langrun-name-pigment');
 assert.equal(m,paint);
 const stroke=Y.LangrunNameStrokes,points=[];
 for(let j=0;j<stroke.points.length;j+=2)points.push([stroke.points[j],stroke.points[j+1]]);
 let sourceArea=0,drawArea=0;
 for(let i=0;i<stroke.triangles.length;i+=3)sourceArea+=Math.abs(cross(...stroke.triangles.slice(i,i+3).map(k=>points[k])))/2;
 const faces=[];
 for(let i=0;i<rock.v.length;i+=24){
  const [a,b,c]=[0,8,16].map(j=>rock.v.slice(i+j,i+j+3)),area=cross(a,b,c);
  if(area>0)faces.push({a,b,c,area});
 }
 for(let i=0;i<ink.v.length;i+=24){
  const corners=[0,8,16].map(j=>ink.v.slice(i+j,i+j+3)),area=cross(...corners)/2;
  assert.ok(area>0);drawArea+=area;
  const p=[0,1,2].map(j=>corners.reduce((s,v)=>s+v[j],0)/3);
  const support=faces.some(({a,b,c,area})=>{
   const weights=[cross(b,c,p)/area,cross(c,a,p)/area,cross(a,b,p)/area];
   if(Math.min(...weights)<-1e-7)return false;
   const height=weights[0]*a[2]+weights[1]*b[2]+weights[2]*c[2];
   return Math.abs(p[2]-height-.0028)<1e-6;
  });
  assert.ok(support,'every ink triangle rests on the sculpted face');
 }
 assert.ok(Math.abs(drawArea-sourceArea*.0089*.0076)<1e-7);
});

test('the willow sits on the island side to the left of the bridge, facing the mound',()=>{
 const s=JSON.parse(read('data/site-survey.json')),root=s.willowRoots.find(r=>r[0]===800504);
 assert.equal(s.willows.filter(n=>n===800504).length,1);
 const [,x,z,h]=root,dx0=x-a[0],dz0=z-a[1],along=dx0*u[0]+dz0*u[1],across=-dx0*u[1]+dz0*u[0];
 assert.ok(along>L&&along<L+10&&across< -3&&across> -10);assert.equal(h,9);

 const feature=id=>Y.CAMPUS.features.find(f=>f.properties.pickId===id);
 const water=feature(3).geometry,roads=[feature(34),feature(472)];
 assert.equal(h,9);
 for(let i=0;i<16;i++){
  // Bound all five buttresses of the retained willow, including their far side.
  const a=i*Math.PI/8,p=[x+.075*h*Math.cos(a),z+.075*h*Math.sin(a)];
  assert.ok(!Y.Footprints.inside(p,water)&&T.ground(...p)>.50,'land above the adjacent pond surface');
  for(const road of roads){
   const line=road.geometry.coordinates;
   assert.ok(line.slice(1).every((q,k)=>Y.Footprints.distSegment(p,line[k],q)>road.properties.width/2));
  }
 }
 const g=garden.approach(false),cent=rows.get('langrun-name-rock').m,dx=cent[12]-g.p[0],dz=cent[14]-g.p[1];
 assert.ok(Math.abs(Math.sin(g.yaw)*dz+Math.cos(g.yaw)*dx)<.0001);
 assert.ok(Math.hypot(dx,dz)>26);assert.ok(Math.hypot(cent[12]-garden.approach(true).p[0],cent[14]-garden.approach(true).p[1])<5.5);
});
