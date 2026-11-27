const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const app=path.resolve(__dirname,'..'),read=n=>fs.readFileSync(path.join(app,'src',n+'.js'),'utf8');
const c=vm.createContext({YY:{Heritage31:{render(){}}},Float32Array});
for(const n of ['math','geometry','gutters1121-311','haiyantang-display'])vm.runInContext(read(n),c);
const {HaiyantangDisplay:H,Heritage1121Fit311:original,M}=c.YY;
const bins=new Map();
H.emit({add(key,g,m,col,meta){assert(!bins.has(key));bins.set(key,{g,m,meta})}});
function map(p,u,v){return [p.x+u*Math.cos(p.yaw)+v*Math.sin(p.yaw),p.z-u*Math.sin(p.yaw)+v*Math.cos(p.yaw)];}
test('the two original stones, all four independent shields and their foundations use distinct local ground contacts',()=>{
 const beds=[];
 const terrain=(x,z)=>.57-.062*(x+452)+.012*(z+79);
 for(const [i,p] of H.pieces.entries()){
  const old=original.pieces[i];
  assert.deepEqual([p.x,p.z,p.length,p.width,p.height],[old.x,old.z,old.L,old.D,old.H]);
  assert(Math.abs(old.r-p.yaw)<1e-9);
  const seat=H.support(p,terrain),r=p.length/2+.145,w=p.width/2+.097;
  for(const u of [-r,0,r])for(const z of [-w,0,w]){
   const soil=terrain(...map(p,u,z))+.02;assert(seat.top>=soil+.07299&&seat.bottom<soil);
  }
  for(const part of ['311-root315','carving315--1','carving315-1']){
   const key='haiyantang1121-'+p.name+'-'+part,m=new Float32Array(28);m.set(M.transform([p.x,0,p.z],[1,1,1],p.yaw));
   const before=m.slice();assert.equal(H.place(key,m,0,terrain),seat.top);assert.deepEqual(m,before);
  }
  for(const side of [-1,1]){
   const [x,z]=map(p,side*(p.length/2-.05),0),rows=new Float32Array(28);
   rows.set(M.transform([x,p.height*.93,z],[.1,p.height*.14,p.width*.96],p.yaw));
   const dy=H.place('box',rows,0,terrain);assert(Math.abs(dy+rows[13]+rows[5]/2-seat.top)<.00001);
   assert(Math.abs(dy+rows[13]-rows[5]/2-seat.bottom)<.00001);assert(Math.abs(Math.hypot(rows[0],rows[2])-r)<.00001);
   const [cx,cz]=map(p,side*r/2,0);assert(Math.hypot(rows[12]-cx,rows[14]-cz)<.00004);
  }
  beds.push(seat.top);
 }
 assert(Math.abs(beds[0]-beds[1])>.25);
});
test('one uncapped ventilated hood covers each gutter, with no doubled panes or collision across the road',()=>{
 const road=require('../data/campus.json').features.find(f=>f.properties.id==='way/240825496');
 const axis=road.geometry.coordinates;function nearest(p){
  return Math.min(...axis.slice(1).map((b,i)=>{const a=axis[i],dx=b[0]-a[0],dz=b[1]-a[1];
   const t=Math.max(0,Math.min(1,((p[0]-a[0])*dx+(p[1]-a[1])*dz)/(dx*dx+dz*dz)));return Math.hypot(p[0]-a[0]-t*dx,p[1]-a[1]-t*dz);}));
 }
 for(const p of H.pieces){
  const panes=[...bins].filter(([k,b])=>k.includes(p.name)&&b.meta[0]===44);assert.equal(panes.length,3);
  let count=0;const faces=new Set();
  for(const [key,{g,m,meta}] of panes){
   assert.equal(meta[1],1121);assert.equal(H.wall(key),!key.endsWith('roof'));
   for(let i=0;i<g.v.length;i+=24){
    const tri=[0,8,16].map(j=>g.v.slice(i+j,i+j+3));
    const sig=tri.map(v=>v.join(',')).sort().join(';');assert(!faces.has(sig));faces.add(sig);
    assert(Math.max(...tri.map(v=>v[0]))-Math.min(...tri.map(v=>v[0]))>p.length);
    for(const v of tri){const [x,,z]=M.apply(m,[...v,1]);assert(nearest([x,z])>road.properties.width/2);}
    count++;
   }
  }
  assert.equal(count,22);
  assert(H.wall('haiyantang1121-'+p.name+'-311-root315'));
  const carved=bins.get('haiyantang-display-'+p.name+'-leaf-ends');
  assert.equal(carved.meta[0],10);assert(carved.g.v.length>0);
  let attached=false,raised=false;
  for(let i=0;i<carved.g.v.length;i+=8){
   const depth=Math.abs(carved.g.v[i])-p.length/2;attached||=depth<0;raised||=depth>.015;assert(depth>-.002);assert(Math.abs(carved.g.v[i+2])>p.width*.2);
   assert(carved.g.v[i+1]<p.height*.5);
  }
  assert(attached&&raised);
 }
});
