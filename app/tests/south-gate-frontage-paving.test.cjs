const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const root=path.resolve(__dirname,'..'),ctx=vm.createContext({YY:{},Float32Array});
const Y=ctx.YY;Y.CAMPUS=JSON.parse(fs.readFileSync(path.join(root,'data/campus.json')));
for(const src of ['math','geometry','campus-terrain','south-gate-frontage-paving']){
 vm.runInContext(fs.readFileSync(path.join(root,'src',src+'.js'),'utf8'),ctx,{filename:src});
}
Y.CampusTerrain.configure(JSON.parse(fs.readFileSync(path.join(root,'data/campus-relief.json'))));
const api=Y.SouthGateFrontagePaving,patches=new Map(),fits=new Map();
api.emit({add(key,g,m,col,meta){patches.set(key.slice('site-walk-south-frontage-'.length),g);fits.set(key,Y.CampusTerrain.warp(key,g));}});
const angle=Math.atan2(7.606,222.494),c=Math.cos(angle),s=Math.sin(angle);
const point=(u,v)=>[164.069+u*c+v*s,740.678-u*s+v*c];
function hits(v,x,z){
 const out=[];
 for(let i=0;i<v.length;i+=24){
  const u=v[i+8]-v[i],w=v[i+16]-v[i],h=v[i+10]-v[i+2],k=v[i+18]-v[i+2],det=u*k-w*h;
  if(Math.abs(det)<1e-9)continue;
  const a=((x-v[i])*k-(z-v[i+2])*w)/det,b=((z-v[i+2])*u-(x-v[i])*h)/det;
  if(Math.min(a,b,1-a-b)>=-1e-5)out.push(v[i+1]+a*(v[i+9]-v[i+1])+b*(v[i+17]-v[i+1]));
 }
 return out;
}
function top(key,u,v){const hs=hits(fits.get('site-walk-south-frontage-'+key).v,...point(u,v));assert.ok(hs.length,`${key} at ${u} ${v}`);return Math.max(...hs);}
test('registered station toe meets the actual first tread datum, then grades down to the sidewalk',()=>{
 const datum=Y.CampusTerrain.objectHeight(137,...point(-9.05,4.74));
 assert.equal(datum,6.05);
 for(const u of [-10.3,-9.0,-7.85]){
  assert.ok(Math.abs(top('station',u,4.744)-(datum-1.09+.006))<.004);
  const mid=top('station',u,5.25),edge=top('station',u,9.4999);
  assert.ok(Math.abs(mid-top('station',u,4.744))<.10);
  assert.ok(Math.abs(edge-mid)<.32);
  assert.ok(Math.abs(edge-top('sidewalk',u,9.5001))<.002);
 }
 for(const g of fits.values())for(let i=0;i<g.v.length;i+=8){assert.ok(Number.isFinite(g.v[i+1]));assert.ok(g.v[i+4]>0);}
});
test('broad gate paving covers the registered portal and the former five-four road end once',()=>{
 const road=Y.CAMPUS.features.find(f=>f.properties.pickId===31),ribbon=Y.Geo.ribbon(road.geometry.coordinates.slice(0,2),road.properties.width,.12);
 const old=Y.CampusTerrain.warp('roads-pond-ground-cut-5',ribbon).v;
 for(const [x,z] of [[123.70,735.1],[124.08,742.7],[124.38,746.80],[124.8,752.4]]){
  assert.equal(hits(old,x,z).length,0);
  const layers=[...patches].flatMap(([key,g])=>hits(g.v,x,z).map(()=>key));
  assert.equal(layers.length,1,`${x},${z} ${layers}`);
 }
 assert.ok(hits(old,123.41,730.3).length,'upstream original road retained');
 for(const u of [-43.3,-38.2,-33.8]){
  const ys=[...fits].filter(([key])=>key.includes('concrete')||key.endsWith('joint')).flatMap(([,g])=>hits(g.v,...point(u,12.6999)));
  assert.ok(ys.length);assert.ok(Math.abs(ys[0]-top('street',u,12.7001))<.002);
 }
});
test('the existing street tree has an open soil square across its complete root spread',()=>{
 const x=161,z=745,u=(x-164.069)*c-(z-740.678)*s,v=(x-164.069)*s+(z-740.678)*c;
 const soft=fits.get('site-walk-south-frontage-bed').v,hard=fits.get('site-walk-south-frontage-station').v;
 for(const dx of [-1.02,-.51,0,.51,1.02])for(const dz of [-.85,-.42,0,.42,.85]){
  assert.ok(hits(soft,x+dx,z+dz).length);assert.equal(hits(hard,x+dx,z+dz).length,0);
 }
 for(const sign of [-1,1])for(const [du,dv] of [[sign,0],[0,sign]]){
  const outside=point(u+1.12*du,v+1.12*dv);
  assert.ok(hits(hard,...outside).length);assert.equal(hits(soft,...outside).length,0);
  const inEdge=point(u+1.099*du,v+1.099*dv),outEdge=point(u+1.101*du,v+1.101*dv);
  assert.ok(Math.abs(Math.max(...hits(hard,...outEdge))-Math.max(...hits(soft,...inEdge)))<.002);
 }
});
