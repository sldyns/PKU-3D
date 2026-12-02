'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const scope=vm.createContext({YY:{}});
for(const name of ['math','geometry','science-teaching-east-wings','science-teaching-roof']){
 vm.runInContext(fs.readFileSync(path.join(__dirname,'../src',name+'.js'),'utf8'),scope);
}
const Y=scope.YY,roof=Y.ScienceTeachingRoof,wings=Y.ScienceTeachingEastWings;
const triangles=[];
roof.emit({add(key,g,m,color,meta){
 assert.equal(meta[1],183);
 const name=key.slice('science-teaching-roof-'.length);
 for(let i=0;i<g.v.length;i+=24){
  const tri=[0,8,16].map(j=>{
   const [x,y,z]=g.v.slice(i+j,i+j+3);
   return [...wings.local(x,z),y];
  });
  assert.ok(tri.flat().every(Number.isFinite));triangles.push({name,tri});
 }
}});
const tops=new Set(['tile','plant-deck','link','court']);
function hits(p,axis=2){
 const i=(axis+1)%3,j=(axis+2)%3,result=[];
 for(const {name,tri:[a,b,c]} of triangles){
  const x=b[i]-a[i],z=b[j]-a[j],xx=c[i]-a[i],zz=c[j]-a[j],det=x*zz-z*xx;
  if(Math.abs(det)<1e-9)continue;
  const k=((p[0]-a[i])*zz-(p[1]-a[j])*xx)/det,l=((p[1]-a[j])*x-(p[0]-a[i])*z)/det;
  if(k> -1e-8&&l> -1e-8&&k+l<1+1e-8)
   result.push({name,v:a[axis]+k*(b[axis]-a[axis])+l*(c[axis]-a[axis])});
 }
 return result;
}
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-6,`${a} versus ${b}`);
test('the east galleries and western glazed fronts meet the aerial hips at their photographed eaves',()=>{
 for(const u of [-17.95,-12,-6.25,0,3.085])near(roof.height(u,-25.66),16.945);
 for(const t of [2.02,14.61,32.12,44.65])near(roof.height(3.05,t),17.365);
 for(const [u,t] of [[-64.46,-4.01],[-63.65,46.62]])assert.ok(roof.height(u,t)>23.04);
 near(roof.height(-67.89,-12),23.075);near(roof.height(-65,0),18.855);
 near(roof.height(-2.5,0),14.085);
 for(const [u,t] of [[-56.9,13.45],[-56.68,36.5]])near(roof.height(u,t),25.16);
 for(const t of [12.42,20.63,34.15])near(roof.height(-6.72,t),20.82);
 // A horizontal ray from the west reaches the title and entrance free of
 // newly added geometry in front of them.
 for(const [t,y,target] of [[-12.,18.25,-66.62],[.32,11.,-64.47]])
  assert.ok(hits([t,y],0).every(h=>h.v>target));
});
test('one upper surface supplies both the native trim and the visible roof over each annotated field',()=>{
 let samples=0;
 for(let u=-68.31;u<4;u+=1.07)for(let t=-26.43;t<48;t+=1.09){
  const z=roof.height(u,t),skin=hits([u,t]).filter(h=>tops.has(h.name));
  if(z===null){assert.equal(skin.length,0);continue;}
  assert.equal(skin.length,1,`coverage at ${u}, ${t}`);near(skin[0].v,z);samples++;
 }
 assert.ok(samples>4000);
 for(const [u,t] of [[-69,19],[5,-8],[-67,0],[-2,47]])assert.equal(roof.height(u,t),null);
});
test('the recessed court has a lower sealed floor, four enclosing edges and a narrow southern link',()=>{
 for(const u of [-44,-35,-23])for(const t of [14.2,25.4,38.7]){
  const h=hits([u,t]);
  assert.deepEqual(h.map(q=>q.name),['court']);near(h[0].v,14.25);
 }
 near(roof.height(-36,12.7),19.55);near(roof.height(-36,41),18.05);
 const side=hits([23.41,15.51],0).filter(q=>q.name==='wall').map(q=>q.v);
 const end=hits([15.51,-33.1],1).filter(q=>q.name==='wall').map(q=>q.v);
 for(const u of [-45.7,-21.5])assert.ok(side.some(v=>Math.abs(v-u)<1e-6));
 for(const t of [13.4,39.3])assert.ok(end.some(v=>Math.abs(v-t)<1e-6));
});
test('the independently visible northern plant bank, side housings and square covers sit on the equipment deck',()=>{
 for(const [u,t] of [[-47.75,-9.62],[-15.10,-9.62],[-55.25,-1.15],[-19.78,-.75],[-33.35,8.02]]){
  const skin=hits([u+.07,t]).sort((a,b)=>b.v-a.v);
  assert.equal(skin[0].name,'plant');assert.equal(skin.at(-1).name,'plant-deck');
  near(skin.at(-1).v,19.55);
 }
 for(const [u,t] of [[-53.8,-.83],[-35.7,8],[-34,4]])assert.deepEqual(hits([u,t]).map(q=>q.name),['plant-deck']);
});

test('the orbit encloses the new ridges while the west-front view keeps its own framing',()=>{
 const front={target:[0,11.5,0],bounds:[-1,0,-1,1,23.2,1]};
 const properties={pickId:183,height:22,displayBounds46:[230,0,154,300,23.2,228],frontObservation46:front};
 const local=vm.createContext({YY:{CAMPUS:{features:[{properties}]},ScienceTeachingEastWings:wings}});
 vm.runInContext(fs.readFileSync(path.join(__dirname,'../src/science-teaching-roof.js'),'utf8'),local);
 assert.equal(properties.height,22);
 assert.equal(properties.frontObservation46,front);
 const max=Math.max(...triangles.filter(t=>t.name==='tile').flatMap(t=>t.tri.map(p=>p[2])));
 assert(Math.abs(properties.modelEnvelopeHeight-max)<.001);
 assert.equal(properties.displayBounds46[4],properties.modelEnvelopeHeight);
 for(const {name,tri} of triangles)if(name==='tile')for(const [u,t,h] of tri){
  const [x,,z]=wings.point(u,t,h),b=properties.displayBounds46;
  assert(x>=b[0]-.001&&x<=b[3]+.001&&z>=b[2]-.001&&z<=b[5]+.001);
 }
});
