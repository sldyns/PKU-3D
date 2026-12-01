'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const ctx=vm.createContext({YY:{},Float32Array}),root=path.resolve(__dirname,'..');
for(const name of ['math','geometry','honghu-portal-plaques'])vm.runInContext(fs.readFileSync(path.join(root,'src',name+'.js'),'utf8'),ctx);
const Y=ctx.YY,rows=[];
Y.HonghuPortalPlaques.emit({add(key,g,m,color,meta){rows.push({key,g,m,color,meta});}});
const edge=rows.find(r=>r.key.endsWith('edge')),faces=rows.filter(r=>r.key.includes('-face-'));
function triangles(g){
 const out=[];for(let i=0;i<g.v.length;i+=24)out.push([0,8,16].map(j=>g.v.slice(i+j,i+j+3)));
 return out;
}
const centres=[2.10,1.745],width=.455,height=.335;
test('both thin bevelled rims bear on the photographed white pier and stop short of the hexagonal cutout',()=>{
 assert(rows.every(r=>r.meta[1]===338&&r.meta[0]===29));
 assert.equal(edge.m[8],-1);
 const cutoutLeft=(-362.19-360.32)/2-.4,depths=new Set();
 for(const tri of triangles(edge.g)){
  for(const [x,y,z] of tri){
   const p=Y.M.apply(edge.m,[x,y,z,1]);
   assert(p[2]>-362.19&&p[2]<cutoutLeft);
   assert(centres.some(cy=>Math.abs(y-cy)<.171));
   assert(Math.abs(p[0]+316.74+z)<.00003);depths.add(z);
  }
 }
 assert.deepEqual([...depths].sort((a,b)=>a-b),[0,.0064,.0085]);
 assert(edge.g.v.some((n,i)=>i%8===5&&n>.2&&n<.95),'inclined rim catches light');
});
test('the photographs cover two complete metal faces in adjacent, non-overlapping shades',()=>{
 const area=[0,0],sample=(x,y)=>faces.filter(row=>triangles(row.g).some(([a,b,c])=>{
  const side=(p,q)=>(q[0]-p[0])*(y-p[1])-(q[1]-p[1])*(x-p[0]);
  return Math.min(side(a,b),side(b,c),side(c,a))>1e-10;
 }));
 let vertexCount=0;
 for(const row of faces){
  const g=row.g;assert(g.v.length>0&&g.v.every(Number.isFinite));vertexCount+=g.v.length/8;
  for(const [a,b,c] of triangles(g)){
   for(const p of [a,b,c]){
    assert(Math.abs(p[0])<=width/2+.00001);assert(centres.some(y=>Math.abs(y-p[1])<=height/2+.00001));
    assert.equal(p[2],.0085);
   }
   const signed=(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
   assert(signed>0);area[a[1]>1.92?0:1]+=signed/2;
  }
 }
 assert(vertexCount<5000);
 for(const a of area)assert(Math.abs(a-width*height)<1e-7);
 for(const cy of centres){
  for(const x of [-.187,-.113,.041,.193])for(const y of [-.133,-.041,.021,.143])assert.equal(sample(x,cy+y).length,1);
  const average=(x,y)=>sample(x,cy+y)[0].color.slice(1,3);
  assert(average(-.168,.066)>average(.17,.064),'source shows the brighter reflection at the left');
 }
 assert(faces.length>=6&&faces.length<=10);
 for(let i=1;i<faces.length;i++){
  const previous=Y.M.color(faces[i-1].color),current=Y.M.color(faces[i].color);
  assert(current.every((v,k)=>v>previous[k]&&v-previous[k]<.023),'subtle adjacent tones');
 }
});
