const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const root=path.resolve(__dirname,'..'),ctx=vm.createContext({YY:{},Float32Array});
const Y=ctx.YY;Y.CAMPUS=JSON.parse(fs.readFileSync(path.join(root,'data/campus.json')));
for(const src of ['math','geometry','campus-terrain','west-gate-road','south-gate-frontage-paving','west-south-street-approaches']){
 vm.runInContext(fs.readFileSync(path.join(root,'src',src+'.js'),'utf8'),ctx,{filename:src});
}
Y.CampusTerrain.configure(JSON.parse(fs.readFileSync(path.join(root,'data/campus-relief.json'))));
const api=Y.WestSouthStreetApproaches,source=new Map(),fitted=new Map();
api.emit({add(key,g,m,col,meta){
 const material=key.slice('site-walk-west-south-street-'.length);source.set(material,g.v);
 fitted.set(material,Y.CampusTerrain.warp(key,g).v);
}});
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
function road(id,key){const f=Y.CAMPUS.features.find(f=>f.properties.pickId===id);return Y.CampusTerrain.warp(key,Y.Geo.ribbon(f.geometry.coordinates,f.properties.width,.12)).v;}
function materials(x,z){return [...source].filter(([,v])=>hits(v,x,z).length).map(([k])=>k);}
test('the public street joins both native campus road ends with no shared surface',()=>{
 const west=road(451,'roads-pond-ground-cut-5'),south=road(204,'roads-pond-ground-cut-5');
 for(let x=-463.7;x<-455;x+=.13){
  const z=x< -457.901?33.777+(-457.901-x)*.10475:33.777+(x+457.901)*.1884;
  const fresh=materials(x,z);assert.equal(Boolean(hits(west,x,z).length)+fresh.length,1,`west ${x}: ${fresh}`);
  if(fresh.length)assert.deepEqual(fresh,['asphalt'],String(x)+' '+String(z));
 }
 for(let z=739.1;z<757.50;z+=.133){
  const x=389.698+(z-742.254)*.079;
  const fresh=materials(x,z);assert.equal(Boolean(hits(south,x,z).length)+fresh.length,1,`south ${x} ${z}: ${fresh}`);
  if(fresh.length)assert.deepEqual(fresh,['asphalt'],String(x)+' '+String(z));
 }
});
test('southwest dogleg is connected to the avenue with a continuous sidewalk and an open median',()=>{
 const old=road(233,'footpaths-pond-ground-cut-6');
 for(let x=-398;x< -386.18;x+=.109){
  const z=622.415+(x+393.541)*(1.077/7.405),fresh=materials(x,z);
  assert.equal(Boolean(hits(old,x,z).length)+fresh.length,1,`${x} ${z}: ${fresh}`);
 }
 assert.deepEqual(materials(-405.3,621.60),[]);assert.deepEqual(materials(-424.5,622.08),['asphalt']);
});
test('the existing Haidian Road section and historic gate courtyard retain their edge datums',()=>{
 const oldSurfaces=new Map();Y.SouthGateFrontagePaving.emit({add(key,g){oldSurfaces.set(key,Y.CampusTerrain.warp(key,g).v);}});
 const yaw=Math.atan2(7.606,222.494),cs=Math.cos(yaw),sn=Math.sin(yaw);
 const point=(u,v)=>[164.069+cs*u+sn*v,740.678-sn*u+cs*v];
 for(const [from,to,v] of [['street','asphalt',17.3],['sidewalk','walk',10.9],['kerb','kerb',12.55]]){
  const a=hits(oldSurfaces.get('site-walk-south-frontage-'+from),...point(46.999,v));
  const b=hits(fitted.get(to),...point(47.001,v));assert.ok(a.length&&b.length);
  assert.ok(Math.abs(a[0]-b[0])<.001,`${from} ${a[0]} ${b[0]}`);
 }
 assert.deepEqual(materials(-478.74,-145),['asphalt']);assert.deepEqual(materials(-465.99,-145),[]);
 const boundary=-478.74+4.05+2.35;
 const p=[boundary-.002,-144.933],h=hits(fitted.get('portal'),...p);assert.ok(h.length);
 assert.ok(Math.abs(h[0]-Y.CampusTerrain.height(...p)-.01)<.001);
});
test('known tree root envelopes and the station forecourt stay outside the resurfacing',()=>{
 for(const [x,z] of [[271,743],[347,743],[161,745],[-463,-63],[-461,-41],[-461,-29],[-457,-13],[-457,3],[-453,19],[-457,-127]]){
  for(const dx of [-1.1,0,1.1])for(const dz of [-1.1,0,1.1])assert.deepEqual(materials(x+dx,z+dz),[],`${x} ${z} ${dx} ${dz}`);
 }
});
