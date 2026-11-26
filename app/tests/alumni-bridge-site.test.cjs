'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const c=vm.createContext({YY:{},Float32Array}),src=path.join(__dirname,'../src');
for(const name of ['data','math','geometry','visibility','alumni-bridge-site'])vm.runInContext(fs.readFileSync(path.join(src,name+'.js'),'utf8'),c);
const Y=c.YY,site=Y.AlumniBridgeSite,M=Y.M;
function row(owner,part){const r=new Float32Array(28);r.set(M.identity());r[20]=10;r[21]=owner;r[23]=part;return r;}
function points(g){const a=[];for(let i=0;i<g.v.length;i+=8)a.push(g.v.slice(i,i+3));return a;}
const near=(a,b)=>assert(Math.abs(a-b)<1e-5,a+' != '+b);
test('the stone body retains the road endpoints, ramp elevation and three arch openings',()=>{
 const make=(x,y,z)=>{const g=new Y.Geo.Geometry();g.tri([x,y,z],[x-.1,y,z],[x,y,z-.1]);return g;};
 const r=row(1131,.2),p=points(site.fitBody('alumnibridge1131-slope-1',r,make(11.25,.02,4.275)).geometry)[0];
 near(p[0],11.25);near(p[1],.02);near(p[2],2.72);
 const q=points(site.fitBody('alumnibridge1131-deck',r,make(0,1.23,4.275)).geometry)[0];near(q[2],2.24);near(q[1],1.23);
 const old=make(9,.52,-4.1);
 for(const centre of [-6.7,0,6.7]){
  const shape=site.fitBody('alumnibridge1131-arch-'+centre,r,old).geometry;
  assert.equal(shape.v.length,old.v.length);const a=points(shape)[0];near(a[0],9*7.5/10.54);near(a[1],.52);
 }
 assert.equal(site.fitBody('alumnibridge1131-deck',row(251,.2),old),null);
});
test('shared primitive changes preserve other place rows, bounds and the segmented arch rings',()=>{
 const old=Float32Array.from([...row(55,.9),...row(1131,.9),...row(1131,.54),...row(1111,.85)]),g=Y.Geo.box(),bounds=Y.Visibility.prepare(old,g);
 const f=site.fitShared('cyl8_1',old,bounds,g);assert.equal(f.count,3);assert.deepEqual(f.data.slice(0,28),old.slice(0,28));assert.deepEqual(f.data.slice(56),old.slice(84));assert.deepEqual(f.spatial.slice(10),bounds.slice(15));assert.notDeepEqual(f.data.slice(28,44),old.slice(56,72));
 for(const key of ['box','sphereSmooth']){const v=site.fitShared(key,old,bounds,g);assert.equal(v.count,2);assert.deepEqual(v.data,Float32Array.from([...old.slice(0,28),...old.slice(84)]));}
 assert.equal(site.fitShared('box',old.slice(0,28),bounds.slice(0,5),g),null);
});
test('two continuous parapets and actual bank supports flank a clear central route',()=>{
 const out=new Map(),items=[];site.emit({add(k,g,m,col,p){assert.equal(p[1],1131);assert(g.v.every(Number.isFinite));items.push({k,g,m});}});
 const root=items.find(i=>i.k.endsWith('bank-masonry')).m;
 for(const {k,g,m} of items){const local=M.multiply(M.inverse(root),m),pts=points(g).map(p=>M.apply(local,[...p,1]).slice(0,3));out.set(k,(out.get(k)||[]).concat(pts));}
 const wall=out.get('alumnibridge1131-stone-parapet'),carving=out.get('alumnibridge1131-stone-carving'),banks=out.get('alumnibridge1131-bank-masonry');
 assert(wall.length&&carving.length&&banks.length);assert(wall.every(p=>Math.abs(p[2])>1.88&&Math.abs(p[2])<2.24));
 for(const sign of [-1,1]){
  const bank=banks.filter(p=>p[0]*sign>0);
  assert(bank.some(p=>Math.abs(p[0]*sign-11.25)<.0001&&p[1]<-1));assert(bank.some(p=>Math.abs(p[0]*sign-7.5)<.0001&&p[1]>.7));
  const side=wall.filter(p=>p[2]*sign>0),x=side.map(p=>p[0]);assert(Math.min(...x)<-7.49&&Math.max(...x)>7.49);
 }
 // Above the solid lower panels there is open air; the decorative forms
 // occupy only part of each opening. The route passes between the two sides.
 const section=wall.filter(p=>Math.abs(p[0])<.16&&p[1]>1.77&&p[1]<1.94);assert.equal(section.length,0);
});
test('all 122 carved stones share two source meshes, stay upright and follow both shoulders',()=>{
 const groups=new Map();let reference;
 site.emit({add(key,g,m,color,meta){
  assert.equal(meta[1],1131);if(key.endsWith('bank-masonry'))reference=m;
  if(!key.endsWith('scroll-head')&&!key.endsWith('pierced-baluster'))return;
  const entry=groups.get(key)||{g,matrices:[]};assert.equal(entry.g,g);entry.matrices.push(m);groups.set(key,entry);
 }});
 for(const [key,n] of [['scroll-head',22],['pierced-baluster',100]]){
  const e=groups.get('alumnibridge1131-'+key);assert.equal(e.matrices.length,n);
  const seen=new Set();for(const m of e.matrices){
   const local=M.multiply(M.inverse(reference),m),x=local[12],z=local[14];near(local[4],0);near(local[5],1);near(local[6],0);
   assert(Math.abs(Math.abs(z)-2.06)<.0001);assert(Math.abs(local[13]-(1.23-1.21*Math.max(0,Math.abs(x)-6.7)/4.55))<.0001);
   seen.add(x.toFixed(3)+'/'+z.toFixed(2));
  }assert.equal(seen.size,n);
 }
});
