'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const src=path.join(process.env.PKU_APP_ROOT||path.resolve(__dirname,'..'),'src');
const env=vm.createContext({YY:{}}),read=n=>fs.readFileSync(path.join(src,n+'.js'),'utf8');
for(const f of ['math','geometry','pavilion-north-planting'])vm.runInContext(read(f),env);
const Y=env.YY,M=Y.M;
function template(file,name,next){
 const source=read(file),start=source.indexOf('function '+name+'('),end=source.indexOf('function '+next+'(',start);
 assert(start>=0&&end>start);
 return vm.runInContext('(()=>{const G=YY.Geo,M=YY.M;'+source.slice(start,end)+';return '+name+'})()',env);
}
const cluster=template('site-fabric','shoreShrub','emitIslandPath')(1);
const broad=template('langrun-garden','broadSprays','plantShoulder')();
const parts=new Map(),soil=(x,z)=>3.55+.031*(x+297)-.29*(z+338);
Y.PavilionNorthPlanting.emit({add:(k,g,m,c,p,uv)=>parts.set(k,{g,m,p,uv})},[null,cluster],broad,soil);
const fork=parts.get('pavilion-north-fork'),wood=parts.get('pavilion-north-shrub-twigs'),leaves=parts.get('pavilion-north-shrub-leaves');
function point(v,i){return [v[i],v[i+1],v[i+2]];}
function world(part,i){return M.apply(part.m,[...point(part.g.v,i),1]);}
test('Two soil contacts remain on the pavilion side of path 215; all branches and leaves belong to the pavilion',()=>{
 assert.equal(parts.size,3);assert.strictEqual(wood.g.v,cluster.wood.v);
 assert.deepEqual([fork.g.plantSeasons,wood.g.plantSeasons,leaves.g.plantSeasons],[15,15,7]);
 assert.equal(leaves.uv[0],12);assert.equal(leaves.uv[1],-2);
 assert.strictEqual(wood.m,leaves.m);
 for(const p of parts.values()){
  assert.equal(p.p[1],390);assert.equal(p.p[2],0);
  let contact=0,peak=-Infinity;
  for(let j=0;j<p.g.v.length;j+=8){
   const [x,y,z]=world(p,j);
   assert(1.392-.42643*(x+296.601)+.90452*(z+337.836)>1.0);
   peak=Math.max(peak,y-soil(x,z));
   if(y<soil(x,z)&&y>soil(x,z)-.04)contact++;
  }
  if(p!==leaves)assert(contact>0);
  else assert(peak>.49&&peak<.64,'the yellow-green crown must stay below the wall cap in the reference view');
 }
 assert(fork.g.v.length/24<1000);assert(leaves.g.v.length/24<2000);
});
test('Each folded blade starts on the physical centreline of its shared woody twig',()=>{
 const result=leaves.g.v,frame=wood.g.v;let leaf=0;
 for(let i=0;i<frame.length;i+=192){
  if((i/192)%7<2)continue;
  const a=M.lerp(point(frame,i),point(frame,i+96),.5);
  const b=M.lerp(point(frame,i+40),point(frame,i+136),.5);
  const axis=M.sub(b,a);
  for(let k=0;k<9;k++,leaf++){
   const p=point(result,leaf*96),delta=M.sub(p,a),t=M.dot(delta,axis)/M.dot(axis,axis);
   assert(t>0&&t<1);
   assert(Math.hypot(...M.sub(p,M.lerp(a,b,t)))<.000001);
  }
 }
 assert.equal(leaf,495);assert.equal(result.length,leaf*96);
});
