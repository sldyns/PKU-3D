const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const ctx=vm.createContext({YY:{},Float32Array});
for(const name of ['math','geometry','visibility','old-biology-entry'])vm.runInContext(fs.readFileSync(path.join(__dirname,'../src',name+'.js'),'utf8'),ctx);
const Y=ctx.YY,E=Y.OldBiologyEntry,parts=new Map();
E.emit({add(k,g,m,c,props){parts.set(k,{g,m,props});}});
function heights(g,x,z){
 const h=[];for(let k=0;k<g.v.length;k+=24){
  const a=g.v.slice(k,k+3),b=Y.M.sub(g.v.slice(k+8,k+11),a),c=Y.M.sub(g.v.slice(k+16,k+19),a),den=b[2]*c[0]-b[0]*c[2];
  if(den<=1e-8)continue;
  const u=((z-a[2])*c[0]-(x-a[0])*c[2])/den,v=(b[2]*(x-a[0])-b[0]*(z-a[2]))/den;
  if(u>=-1e-6&&v>=-1e-6&&u+v<=1+1e-6)h.push(a[1]+b[1]*u+c[1]*v);
 }return h;
}
const eq=(a,b)=>assert.ok(Math.abs(a-b)<1e-5,`${a} versus ${b}`);
test('Three flights and two continuous stone strips share the retained platform edge',()=>{
 const stair=parts.get('old-biology-entry-treads'),band=parts.get('old-biology-entry-inclined-stone');
 assert.equal(stair.props[1],188);assert.equal(band.props[1],188);
 for(const x of [-5,0,5])for(const [z,y] of [[4.24,.68],[4.75,.48],[5.2,.28]]){eq(heights(stair.g,x,z)[0],y);assert.equal(heights(band.g,x,z).length,0);}
 for(const x of [-2.76,2.76])for(let n=0;n<=28;n++){
  const z=4+1.47*n/28;eq(heights(band.g,x,z)[0],.68-.60*n/28);assert.equal(heights(stair.g,x,z).length,0);
 }
 const p=Y.M.apply(stair.m,[0,0,5.47,1]),toe=E.point(0,5.47);eq(p[0],toe[0]);eq(p[2],toe[1]);
});
function row(w,h,d,id=188,mat=24){const r=new Float32Array(28);r.set(Y.M.transform([0,h/2,0],[w,h,d],.039));r[20]=mat;r[21]=id;return r;}
test('Only the four legacy tread rows are removed, and the remaining box instances retain order',()=>{
 const key='058-south-porch-provisional-box',pl=row(16.1,.68,4),other=row(15.74,.17,.38,187),post=row(.98,3.55,.98);
 const orig=Float32Array.from([pl,row(15.74,.68,.38),row(15.74,.51,.38),other,row(15.74,.34,.38),row(15.74,.17,.38),post].flatMap(r=>[...r]));
 const result=E.fit(key,orig,Y.Geo.box());assert.equal(result.count,3);
 assert.deepEqual([...result.data],[...pl,...other,...post]);assert.equal(E.fit(key,result.data,result.geometry),null);
 assert.equal(E.collisionPart(key,result.data,0),'stair');assert.equal(E.collisionPart(key,result.data,28),null);
 assert.equal(E.collisionPart(key,result.data,56),'wall');assert.equal(E.collisionPart(key,row(16.36,.32,4.12),0),null);
});
test('The existing western inclined slab has an upward top; glazing and handrails register as obstacles',()=>{
 const base='058-south-porch-provisional-',key=base+'west-along-wall-ramp',r=row(1,1,1),a=E.fit(key,r,Y.Geo.box());
 assert.strictEqual(a.data,r);for(const [x,h] of [[-16.2,.03],[-12.125,.355],[-8.05,.68]])eq(heights(a.geometry,x,1.9)[0],h);
 assert.equal(E.collisionPart(key,r,0),'stair');assert.equal(E.collisionPart(base+'cyl8_1',r,0),'wall');
 assert.equal(E.collisionPart('058-main-058-face-2-058-window-0-058-photo-entrance-infill-box',row(.39,2.39,.045,188,5),0),'wall');
});
test('The real 1.8 m south route clears each tread and retains the normal approach height',()=>{
 const a=[144.802,107.359],osm=[143.905,83.143],length=Math.hypot(osm[0]-a[0],osm[1]-a[1]);
 const b=a.map((v,i)=>v+(osm[i]-v)*22.95/length),r=E.routeRibbon(a,b),stairs=parts.get('old-biology-entry-treads').g;
 const angle=Math.atan2(3.62,92.808),origin=E.point(0,0);
 function local([x,z]){return [(x-origin[0])*Math.cos(angle)-(z-origin[1])*Math.sin(angle),(x-origin[0])*Math.sin(angle)+(z-origin[1])*Math.cos(angle)];}
 // Actual route centre and both visible edges. Its eastern edge stays just
 // inside the inner sloping strip; no corner may cut through the next riser.
 for(const [z,h] of [[6,.08],[5.469,.28],[4.979,.48],[4.489,.68],[2,.68]]){
  const t=(z-local(a)[1])/(local(b)[1]-local(a)[1]),centreX=local(a)[0]+(local(b)[0]-local(a)[0])*t;
  for(const d of [-.89,0,.89]){
   const x=centreX+d,p=E.point(x,z),y=heights(r,...p);
   assert.ok(y.length);eq(y[0],.32+h-.08);if(z>=4&&z<=5.47)eq(y[0]-heights(stairs,x,z)[0],.24);
  }
 }
 assert.equal(r.v.length/24,14);
});
test('The dark forecourt runs across the three stair toes and meets only the existing south path',()=>{
 const pad=parts.get('site-walk-old-biology-forecourt');
 assert.equal(pad.props[0],15);assert.equal(pad.props[1],188);
 for(const x of [-7.86,-2.76,0,1.25,2.76,7.86]){
  eq(heights(pad.g,...E.point(x,5.471))[0],.026);
  eq(heights(pad.g,...E.point(x,6.47))[0],.026);
  assert.equal(heights(pad.g,...E.point(x,5.46)).length,0);
  assert.equal(heights(pad.g,...E.point(x,7.98)).length,0);
 }
 const a=[144.802,107.359],b=[143.905,83.143],dx=b[0]-a[0],dz=b[1]-a[1],d=Math.hypot(dx,dz),normal=[-dz/d,dx/d];
 const e=E.point(0,7.97),u=E.point(1,7.97).map((v,i)=>v-e[i]),south=[-u[1],u[0]];
 const pathEnd=off=>{
  const p=a.map((v,i)=>v+off*normal[i]);
  const t=((e[0]-p[0])*south[0]+(e[1]-p[1])*south[1])/(dx*south[0]+dz*south[1]);
  return [p[0]+dx*t,p[1]+dz*t];
 };
 const mouth=parts.get('site-walk-old-biology-path-mouth');
 for(const off of [-.999,0,.999]){
  const p=pathEnd(off);eq(heights(pad.g,...p)[0],.026);eq(heights(mouth.g,...p)[0],.026);
  const scale=1.4/(dx*south[0]+dz*south[1]);eq(heights(mouth.g,p[0]+dx*scale,p[1]+dz*scale)[0],.12);
 }
 for(const off of [-1.05,1.05])eq(heights(pad.g,...pathEnd(off))[0],.026);
 // The first version had a 64 mm spike beside the narrower path. Probe its
 // shoulders at normal footfall resolution as well as both shared endpoints.
 for(const u of [-.1,0,.18,.30,1.25,2.2,2.4])for(let s=6.47;s<7.97;s+=.04)
  eq(heights(pad.g,...E.point(u,s))[0],.026);
 vm.runInContext(fs.readFileSync(path.join(__dirname,'../src/campus-terrain.js'),'utf8'),ctx);
 const road=Y.Geo.ribbon([a,b],2,.12),cut={v:Y.CampusTerrain.cutFootprint(new Float32Array(road.v),E.apronCut)};
 assert.ok(heights(road,...E.point(1.2,6)).length);assert.equal(heights(cut,...E.point(1.2,6)).length,0);
 for(const s of [7.98,9.36])assert.equal(heights(cut,...E.point(1.2,s)).length,0);
 for(const s of [5.46,9.38,9.5])eq(heights(cut,...E.point(1.2,s))[0],.12);
});
