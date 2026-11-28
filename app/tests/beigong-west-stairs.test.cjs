'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const scope=vm.createContext({YY:{},Float32Array,Map,Set});
for(const name of ['math','geometry','visibility','beigong-west-stairs']){
 vm.runInContext(fs.readFileSync(path.join(__dirname,'../src',name+'.js'),'utf8'),scope);
}
const Y=scope.YY,stairs=Y.BeigongWestStairs,cube=Y.Geo.box(),O=[-313.46021,-146.81154],u=[.015488,.999880],v=[-.999880,.015488];
function row(U,y,V,w,h,d){
 const m=new Float32Array(28);m.set([u[0]*w,0,u[1]*w,0,0,h,0,0,v[0]*d,0,v[1]*d,0,O[0]+u[0]*U+v[0]*V,y,O[1]+u[1]*U+v[1]*V,1]);m[20]=10;m[21]=105;return m;
}
function fit(key,m,g=cube){return stairs.fit(key,m,Y.Visibility.prepare(m,g),g);}
const coord=(m,axis)=>(m[12]-O[0])*axis[0]+(m[14]-O[1])*axis[1];
const near=(a,b,e=.0003)=>assert.ok(Math.abs(a-b)<e,a+' versus '+b);

test('the nine paired treads keep 1.60 m of dressed stone on either side of the original carved slab',()=>{
 for(let n=0;n<9;n++)for(const sign of [-1,1]){
  const input=row(sign*3.624,.1195+.1792*n,5.355-.351*n,5.948,.239,.668);
  const r=fit('v30-box',input),m=r.data;
  assert.equal(r.geometry,cube);near(coord(m,u),sign*1.45);near(Math.hypot(m[0],m[2]),1.60);
  near(coord(m,v)+.334,5.689-.320*n);near(m[13]+m[5]/2,.297+.136*n);
  assert.equal(fit('v30-box',m),null);
 }
 const door=row(0,1.698,.083,5.688,.159,.393);
 const sill=fit('v30-box',door).data;
 assert.deepEqual(sill.slice(0,16),door.slice(0,16));
 assert.deepEqual(sill.slice(19),door.slice(19));
 assert.equal(fit('v30-box',sill),null);
 const elsewhere=row(-3.624,.1195,12.4,5.948,.239,.668);assert.equal(fit('v30-box',elsewhere),null);
});

test('the measured carving moves rigidly into the bed and the broad terrace returns at its ends',()=>{
 const slab=row(0,.911,3.818,1.137,.996,.835);
 const r=fit('v30-office105-scan-dragons318',slab),m=r.data;
 assert.equal(r.geometry,cube);assert.deepEqual(Array.from(m.slice(0,12)),Array.from(slab.slice(0,12)));
 near(coord(m,v)-coord(slab,v),.35);near(m[13]-slab[13],-.23);assert.equal(fit('v30-office105-scan-dragons318',m),null);
 const base=row(0,.8565,1.245,13.196,1.713,2.005),t=fit('v30-office105-stair-landing',base);
 near(t.data[13]+t.data[5]/2,1.385);near(Math.hypot(t.data[0],t.data[2]),36.92);
 near(coord(t.data,v)+Math.hypot(t.data[8],t.data[10])/2,2.8095);
 assert(t.geometry.v.length>20*24);assert.equal(fit('v30-office105-stair-landing',t.data),null);
});

test('the doorway has three short steps, and each clear sheet is individually ordered over the sloping relief',()=>{
 const parts=new Map();stairs.emit({add(k,g,m,colour,meta){assert.equal(meta[1],105);parts.set(k,{g,meta});}});
 const facets=k=>{const a=parts.get(k).g.v,out=[];for(let i=0;i<a.length;i+=24)out.push([0,8,16].map(j=>a.slice(i+j,i+j+3)));return out;};
 const steps=facets('beigong105-door-steps');
 for(const [front,y] of [[1.38,1.516],[1.03,1.647],[.68,1.778]]){
  assert(steps.some(t=>t.every(p=>Math.abs(p[1]-y)<.0001)&&Math.max(...t.map(p=>p[2]))===front&&Math.min(...t.map(p=>p[0]))===-1.56&&Math.max(...t.map(p=>p[0]))===1.56));
 }
 const cheek=facets('beigong105-stair-cheeks').flat();near(Math.max(...cheek.map(p=>p[0])),2.70);near(Math.min(...cheek.map(p=>p[0])),-2.70);
 const glass=[...parts.keys()].filter(k=>k.startsWith('beigong105-cover-glass-'));
 assert.equal(glass.length,5);
 for(const k of glass){const {g,meta}=parts.get(k);assert.equal(meta[0],44);assert(g.v.length>=48);}
 const top=facets('beigong105-cover-glass-top').flat(),high=top.filter(p=>p[2]===2.73),low=top.filter(p=>p[2]===5.77);
 assert(high.length&&low.length);near(high[0][1]-low[0][1],1.307);
 assert(cheek.every(p=>Math.abs(p[0])>=2.25));
 // The sloping kerb stays slightly above every projecting tread nose. Its
 // level return meets the terrace after the final riser.
 for(let i=0;i<9;i++){
  const z=5.689-i*.320,heights=[];
  for(const t of facets('beigong105-stair-cheeks'))for(let k=0;k<3;k++){
   const a=t[k],b=t[(k+1)%3];
   if(z>Math.min(a[2],b[2])&&z<Math.max(a[2],b[2])){
    heights.push(a[1]+(b[1]-a[1])*(z-a[2])/(b[2]-a[2]));
   }
  }
  const gap=Math.max(...heights)-(.297+i*.136);
  assert(gap>.016&&gap<.045);
 }
});

test('dressed risers return to each tread elevation and use a neutral finish distinct from the horizontal stone',()=>{
 const groups=new Map();stairs.emit({add(k,g,m,colour){groups.set(k,{g,colour});}});
 const {g,colour}=groups.get('beigong105-step-faces');
 const top=Y.M.color(groups.get('beigong105-door-steps').colour),face=Y.M.color(colour);
 assert.ok(top.every((x,i)=>x-face[i]>.12&&x-face[i]<.22));
 for(let n=0;n<9;n++){
  const z=5.689-.320*n,y=.297+.136*n;
  const band=[];
  for(let k=0;k<g.v.length;k+=8){
   if(g.v[k]<-.65&&g.v[k]>-2.25&&g.v[k+2]>z&&g.v[k+2]<z+.025)band.push([g.v[k+1],g.v[k+2]]);
  }
  near(Math.max(...band.map(p=>p[0])),y);
  near(Math.min(...band.map(p=>p[0])),y-.136);
  near(Math.max(...band.map(p=>p[1]))-z,.020);
 }
});
