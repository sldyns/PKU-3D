'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const ctx=vm.createContext({YY:{},atob});
for(const name of ['math','geometry','union-east-plaques']){
 vm.runInContext(fs.readFileSync(path.join(__dirname,'../src/'+name+'.js'),'utf8'),ctx);
}
const Y=ctx.YY,groups=new Map();
Y.UnionEastPlaques.emit({add(key,mesh,m,colour,meta){
 assert.equal(meta[1],1339);
 const name=key.replace('union-east-plaque-','');
 if(!groups.has(name))groups.set(name,[]);
 groups.get(name).push({mesh,m});
}});
const boards=groups.get('board');
const near=(a,b,tol=.001)=>assert.ok(Math.abs(a-b)<tol,`${a} != ${b}`);

test('two southern boards and one northern board are mounted on the plaster outside the door',()=>{
 assert.equal(boards.length,3);
 const [upper,lower,north]=boards.map(b=>b.m);
 near(upper[14],lower[14]);
 assert.ok(upper[13]-lower[13]>.50 && north[13]>lower[13]+.45);
 for(const m of [upper,lower])assert.ok(m[14]+m[2]*.5>481.40+.81);
 assert.ok(north[14]-north[2]*.5<481.40-.81);
 for(const {m} of boards){
  near(m[12]-m[8]/2,-139.57+.155);
  assert.ok(m[2]<-.70 && m[5]>.40 && m[8]>.03);
 }
});

test('each circular roundel and gilded title faces east on its own board',()=>{
 const seals=groups.get('roundel'),[{mesh,m}]=groups.get('gilded-titles');
 assert.equal(seals.length,3);
 assert.ok(seals.every(s=>s.mesh===seals[0].mesh));
 const titlesPerBoard=[0,0,0];
 for(let i=0;i<mesh.v.length;i+=24){
  assert.ok(mesh.v[i+5]>.999,'letter fronts must face the observer');
  const world=Y.M.apply(m,[...mesh.v.slice(i,i+3),1]);
  const index=boards.findIndex(({m:b})=>Math.abs(world[2]-b[14])<-b[2]/2 && Math.abs(world[1]-b[13])<b[5]/2);
  assert.ok(index>=0,'letters stay within a single board');
  const b=boards[index].m,seal=seals[index].m;
  near(seal[14],b[14]);near(seal[5],-seal[2]);
  assert.ok(world[1]<seal[13]-seal[5]/2 && world[0]>b[12]+b[8]/2);
  titlesPerBoard[index]++;
 }
 assert.ok(titlesPerBoard.every(n=>n>100));
});
