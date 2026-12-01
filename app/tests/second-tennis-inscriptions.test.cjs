'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
const ctx=vm.createContext({YY:{}});
for(const lib of ['math','geometry','footprints','data','fences-v35','second-tennis-inscriptions']){
 vm.runInContext(fs.readFileSync(path.resolve(__dirname,'../src',lib+'.js'),'utf8'),ctx,{filename:lib});
}
const Y=ctx.YY;
test('all sixteen sign panels sit inside occupied north fence bays, facing inwards with raised lettering',()=>{
 const shapes={};
 Y.SecondTennisInscriptions.emit({add(k,g,m,color,meta){assert.equal(meta[1],50);shapes[k.split('-').pop()]=g.v;}});
 const runs=Y.Fences35.plan(Y.CAMPUS).filter(r=>r.pickId===50&&r.a[1]<267&&r.c[1]<267);
 const bay=Math.hypot(89.567,1.825)/38,w=.94*bay;
 const centers=[],letters=new Set(),red=shapes.red;
 assert.equal(red.length,16*6*8);
 for(let i=0;i<red.length;i+=48){
  const xs=Array.from({length:6},(_,n)=>red[i+8*n]);const x=(Math.min(...xs)+Math.max(...xs))*.5;
  centers.push(x);const t=x/(bay*38),wx=-296.416+89.567*t,wz=265.884-1.825*t;
  assert(runs.some(r=>Y.Footprints.distSegment([wx,wz],r.a,r.c)<1e-6));assert(red[i+5]>.999);
 }
 assert.deepEqual(centers.map(x=>Math.floor(x/bay)),[10,11,12,13,15,16,17,18,21,22,23,24,26,27,28,29]);
 for(let i=0;i<shapes.letters.length;i+=8){
  const [x,y,z,nx,ny,nz]=shapes.letters.slice(i,i+6);assert(z>.061&&nz>.999&&y>2.03&&y<3.91);
  const index=centers.findIndex(c=>Math.abs(x-c)<w*.395);assert(index>=0);letters.add(index);
 }
 assert.equal(letters.size,16);
});
