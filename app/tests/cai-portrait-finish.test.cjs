'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
const app=process.env.PKU_APP_ROOT||path.resolve(__dirname,'..');
const env=vm.createContext({YY:{},Float32Array,Map,atob});
for(const n of ['math','geometry','visibility','cai-portrait-surface','cai-portrait-finish']){
 vm.runInContext(fs.readFileSync(path.join(app,'src',n+'.js'),'utf8'),env,{filename:n});
}
const Y=env.YY,finish=Y.CaiPortraitFinish,parts=new Map(),bronze='cai1104-registered-bronze';
finish.emit({add(key,g,m,color,meta){assert(!parts.has(key));parts.set(key,{g,m,meta});}});
const near=(a,b,e=.00001)=>assert(Math.abs(a-b)<e,a+' vs '+b);
function limits(g,axis){
 let lo=Infinity,hi=-Infinity;
 for(let i=axis;i<g.v.length;i+=8){lo=Math.min(lo,g.v[i]);hi=Math.max(hi,g.v[i]);}
 return [lo,hi];
}
function record(id=1104,scale=[1,1,1],mat=37){
 return new Float32Array([...Y.M.transform([-211.7673,.10,-151.562],scale),.26,.29,.25,1,mat,id,0,0,0,0,1,1]);
}
test('the two marble courses, neck, black paving and gilding share the monument datum and pick owner',()=>{
 const base=parts.get('cai1104-polished-black-plinth'),stone=parts.get('cai1104-marble-pedestal'),gold=parts.get('cai1104-xu-deheng-gilding');
 assert.equal(parts.size,3);
 for(const {g,m,meta} of parts.values()){
  assert.equal(meta[1],1104);near(m[13],.10);near(m[12],-211.76732,.00003);near(m[14],-151.56206,.00003);
  assert(g.v.every(Number.isFinite));
  for(let i=0;i<g.v.length;i+=24){
   const p=g.v.slice(i,i+3),a=g.v.slice(i+8,i+11),b=g.v.slice(i+16,i+19);
   assert(Math.hypot(...Y.M.cross(Y.M.sub(a,p),Y.M.sub(b,p)))>1e-10);
  }
 }
 near(limits(base.g,1)[0],0);near(limits(base.g,0)[1]-limits(base.g,0)[0],2.54);
 near(limits(base.g,1)[1],limits(stone.g,1)[0]);near(limits(stone.g,1)[1]-.32,2.20);
 near(limits(stone.g,2)[1],limits(gold.g,2)[0]);near(limits(gold.g,2)[1],.4024);
 const ink=Array.from({length:gold.g.v.length/8},(_,j)=>gold.g.v[j*8+1]);
 for(const [lo,hi] of [[1.592,1.65],[1.76,1.86],[1.89,2.12]])assert(ink.some(y=>y>lo&&y<hi),'all three gilded rows');
});
test('removing the stock label and cuboid preserves neighboring rows, bounds and new furniture',()=>{
 for(const [key,scale,mat] of [['box',[2.7,2.4,2.4],10],['plane',[2.1,.52,1],8]]){
  const rows=[record(198,scale,mat),record(1104,[.20,.1,.35],mat),record(1104,scale,mat),record(1105,scale,mat)];
  const data=new Float32Array(rows.flatMap(a=>Array.from(a))),bounds=Float32Array.from({length:20},(_,i)=>12+i),geometry=Y.Geo.box();
  const fixed=finish.fit(key,data,bounds,geometry);
  assert.equal(fixed.geometry,geometry);assert.equal(fixed.count,3);assert.equal(fixed.data.length,84);
  assert.deepEqual(Array.from(fixed.data),[...rows[0],...rows[1],...rows[3]]);
  assert.deepEqual(Array.from(fixed.spatial),[...bounds.slice(0,10),...bounds.slice(15)]);
  assert.equal(finish.fit(key,fixed.data,fixed.spatial,geometry),null);
 }
});
test('the new cast keeps its photo-registered asymmetric face, collar, sleeves and lower casting edge',()=>{
 const input=record(1104,[.999772,1,1.0162003]),f=finish.fit(bronze,input,new Float32Array(5),Y.Geo.box());
 const g=f.geometry,v=g.v;
 assert.equal(v.length/24,32000);assert.equal(f.count,1);assert.equal(f.data[21],1104);assert.equal(f.data[20],37);
 near(limits(g,0)[1]-limits(g,0)[0],1.20);near(limits(g,1)[1],1.16);near(limits(g,1)[0],0);
 near(f.data[13],.10+.32+2.20);near(f.data[0],1);near(f.data[10],1);
 near(f.data[12],input[12]);near(f.data[14],input[14]);
 assert.equal(finish.fit(bronze,f.data,f.spatial,g),null);
 // Intersect front-facing coordinates with the native cast. These control
 // points were measured on the original GLB after scaling it to the published size.
 function depth(x,y){
  let z=-Infinity;
  for(let i=0;i<v.length;i+=24){
   const dx=x-v[i],dy=y-v[i+1],sx=v[i+8]-v[i],sy=v[i+9]-v[i+1],tx=v[i+16]-v[i],ty=v[i+17]-v[i+1];
   const det=sx*ty-tx*sy;if(Math.abs(det)<1e-9)continue;
   const a=(dx*ty-dy*tx)/det,b=(sx*dy-sy*dx)/det;
   if(a>=0&&b>=0&&a+b<=1)z=Math.max(z,v[i+2]+a*(v[i+10]-v[i+2])+b*(v[i+18]-v[i+2]));
  }
  return z;
 }
 for(const [x,y,z] of [[0,.90,.23145],[-.075,.95,.21574],[.075,.95,.19711],[.026,.59,.15155],
   [-.07,.61,.15810],[-.34,.36,.18700],[.43,.27,.09475],[-.20,.123,.34519]])near(depth(x,y),z,.00008);
});
test('the native untextured surface repacks losslessly within the standard upload bounds',()=>{
 const v=Y.CaiPortraitSurface.geometry().v,raw=Buffer.from(v.buffer,v.byteOffset,v.byteLength),unique=new Set();
 for(let i=0;i<v.length;i+=8){
  near(Math.hypot(v[i+3],v[i+4],v[i+5]),1,.000001);assert.equal(v[i+6],0);assert.equal(v[i+7],0);
  unique.add(raw.toString('hex',i*4,i*4+32));
 }
 assert.equal(unique.size,20740);assert.equal(unique.size*32,663680);assert.equal(v.length/8*2,192000);
 const hash=require('node:crypto').createHash('sha256').update(raw).digest('hex');
 assert.equal(hash,'6b2ec043935471d6438975e45665e4c959a29fabcdc09ea5bbf718347a7a988e');
});
