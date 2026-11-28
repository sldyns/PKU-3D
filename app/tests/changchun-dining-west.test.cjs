'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const app=path.resolve(__dirname,'..'),Y=vm.createContext({YY:{}}),rows=[];
for(const name of ['math','geometry','changchun-dining-west'])
 vm.runInContext(fs.readFileSync(path.join(app,'src',name+'.js'),'utf8'),Y);
const hall=Y.YY.ChangchunDiningWest;
hall.emit({add(key,g,m,col,meta){rows.push({key,g,m,col,meta});}});
const campus=JSON.parse(fs.readFileSync(path.join(app,'data/campus.json'),'utf8'));
const feature=id=>campus.features.find(f=>f.properties.pickId===id);
const origin=hall.coordinate(0,0,0),uAxis=hall.coordinate(1,0,0),vAxis=hall.coordinate(0,0,1);
function local(x,y,z){return [(uAxis[0]-origin[0])*(x-origin[0])+(uAxis[2]-origin[2])*(z-origin[2]),y,
 (vAxis[0]-origin[0])*(x-origin[0])+(vAxis[2]-origin[2])*(z-origin[2])];}
function vertices(r){
 const out=[],v=r.g.v;
 for(let i=0;i<v.length;i+=8)out.push(local(v[i],v[i+1],v[i+2]));
 return out;
}
const part=k=>rows.find(r=>r.key==='changchun854-west-'+k);
test('Only the central west frontage projects beyond the retained dining hall footprint',()=>{
 assert.equal(rows.length,6);
 const source=feature(854),p=source.geometry.coordinates[0];
 assert.deepEqual([p[1][0],p[1][1]],[origin[0],origin[2]]);
 let tri=0;
 for(const r of rows){
  assert.equal(r.meta[1],854);
  const vs=vertices(r);tri+=vs.length/3;
  for(const [u,y,v]of vs)assert(u>31.35&&u<49.45&&v>27.67&&v<32.61&&y<=14.581&&y>=-.401);
  for(let i=0;i<vs.length;i+=3){
   const [a,b,c]=vs.slice(i,i+3),Ymath=Y.YY.M;
   assert(Math.hypot(...Ymath.cross(Ymath.sub(b,a),Ymath.sub(c,a)))>1e-7);
  }
 }
 assert(tri<=400);assert(source.properties.height>14.58);
 const bowGlass=vertices(part('glass')).filter(p=>p[1]>4&&p[1]<10);
 assert(Math.abs(Math.min(...bowGlass.map(p=>p[0]))-35.8)<.001);
 assert(Math.abs(Math.max(...bowGlass.map(p=>p[0]))-48)<.001);
 assert(Math.abs(Math.max(...bowGlass.map(p=>p[2]))-32.55)<.001);
 const upper=vertices(part('glass')).filter(p=>p[1]>11);
 assert(upper.every(p=>Math.abs(p[2]-30.885)<.001));
});
test('Closed west leaves and four lower slots belong to the same ground-floor wall; the asphalt lane remains clear',()=>{
 const leaves=vertices(part('door'));
 assert(leaves.every(([u,y,v])=>u>=40.169&&u<=43.311&&Math.abs(v-30.875)<.001));
 assert.equal(Math.min(...leaves.map(p=>p[1])),-.4);assert.equal(Math.max(...leaves.map(p=>p[1])),3.34);
 const slots=vertices(part('glass')).filter(p=>p[1]<4);
 assert.equal(slots.length,4*6);
 for(const k of ['body','skirt','door','glass'])assert(hall.wall(part(k).key));
 for(const k of ['frame','sill'])assert(!hall.wall(part(k).key));
 assert(!hall.wall('854-unverified-glass-4'));
 const uv=feature(915).geometry.coordinates.map(([x,z])=>local(x,0,z));
 const [a,b]=uv.slice(2,4);
 for(let u=31.4;u<=49.4;u+=.1){
  const centre=a[2]+(b[2]-a[2])*(u-a[0])/(b[0]-a[0]);
  assert(centre-1.2-30.92>3.3);
 }
});
