'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const src=path.resolve(__dirname,'../src'),ctx=vm.createContext({YY:{}}),read=f=>fs.readFileSync(path.join(src,f+'.js'),'utf8');
for(const f of ['data','math','geometry','west-lake-fish'])vm.runInContext(read(f),ctx);
const source=read('site-fabric'),start=source.indexOf('function emitNorthBankReeds('),end=source.indexOf('function emitBoyaPaving(',start);
assert(start>=0&&end>start);
const native=vm.runInContext('(()=>{const Y=YY,G=Y.Geo,M=Y.M;'+source.slice(start,end)+';return emitNorthBankReeds})()',ctx)({add(){}});
const Y=ctx.YY,M=Y.M,parts=new Map();
Y.WestLakeFish.emit({add(k,g,m,c,p){if(!parts.has(k))parts.set(k,[]);parts.get(k).push({g,m,p});}},native);
function world(part,i){return M.apply(part.m,[...part.g.v.slice(i,i+3),1]);}
function triangles(k){
 const part=parts.get(k)[0],v=part.g.v,tris=[];
 for(let i=0;i<v.length;i+=24)tris.push([world(part,i),world(part,i+8),world(part,i+16)]);
 return tris;
}
function floor(x,z,tris){
 let y=-Infinity;
 for(const [a,b,c] of tris){
  const u=M.sub(b,a),v=M.sub(c,a),det=u[0]*v[2]-u[2]*v[0];if(Math.abs(det)<1e-8)continue;
  const t=((x-a[0])*v[2]-(z-a[2])*v[0])/det,r=(u[0]*(z-a[2])-u[2]*(x-a[0]))/det;
  if(t>=-1e-5&&r>=-1e-5&&t+r<=1.00001)y=Math.max(y,a[1]+t*u[1]+r*v[1]);
 }
 return y;
}
const fish=[-141.7618,-136.41696],toFish=[11.4,-7.2],length=Math.hypot(...toFish);
function offset(x,z){return (-(x-fish[0])*toFish[1]+(z-fish[1])*toFish[0])/length;}
test('Two reed stands share the existing detailed reed mesh, root in exposed soil, and clear the view from the walking approach',()=>{
 const culms=parts.get('west-fish-reed-culms'),soil=triangles('west-fish-bank-earth');
 const rock=triangles('west-fish-bank-ledges').concat(triangles('west-fish-bank-cobbles'));
 assert.equal(culms.length,2);
 assert.equal(parts.get('west-fish-bank-grass-0').length+parts.get('west-fish-bank-grass-1').length,16);
 for(const part of culms){
  assert.equal(part.g.plantSeasons,7);assert.strictEqual(part.g.v,native[1].v);
  assert.equal(part.p[1],252);let max=-Infinity;
  const basal=new Map();
  for(let i=0;i<part.g.v.length;i+=8){
   const [x,y,z]=world(part,i);assert(offset(x,z)<-.78);assert(Math.hypot(x-fish[0],z-fish[1])>5.8);
   if(part.g.v[i+1]===-.5&&part.g.v[i+7]===-12)basal.set(x+','+z,[x,y,z]);
   max=Math.max(max,y);
  }
  assert.equal(basal.size,30);assert(max>1.55&&max<2.23);
  for(const [x,y,z] of basal.values()){
   const h=floor(x,z,soil);assert(h>.5);assert(h-y>.006&&h-y<.045);
   assert(floor(x,z,rock)<h+.015);
  }
 }
});
test('Winter retains low broken and bent straw rooted on the same headland',()=>{
 const part=parts.get('west-fish-reed-winter-straw')[0],soil=triangles('west-fish-bank-earth');
 assert.equal(part.g.plantSeasons,8);assert.equal(part.p[2],0);
 const rootHeight=[];
 for(let i=0;i<part.g.v.length;i+=8){
  const [x,y,z]=world(part,i),h=floor(x,z,soil);
  assert(Number.isFinite(h));rootHeight.push(y-h);
  assert(Math.hypot(x-fish[0],z-fish[1])>5.8);
 }
 assert(Math.max(...rootHeight)<.48);assert(Math.min(...rootHeight)>-.04);
 assert(rootHeight.some(h=>h<0)&&rootHeight.some(h=>h>.14));
});
