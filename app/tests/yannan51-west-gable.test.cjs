'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=process.env.PKU_APP_ROOT||path.resolve(__dirname,'..');
const env=vm.createContext({YY:{},Float32Array});
for(const name of ['math','geometry','yannan51-west-gable']){
 vm.runInContext(fs.readFileSync(path.join(root,'src',name+'.js'),'utf8'),env,{filename:name});
}
const {M,Yannan51WestGable:gable}=env.YY,parts=new Map();
gable.emit({add(key,g,m,color,meta){
 assert(key.startsWith('yannan51-west-'));
 const part=key.slice('yannan51-west-'.length);
 assert(!parts.has(part));parts.set(part,{g,m,meta});
}});
function vertices({g}){
 return Array.from({length:g.v.length/8},(_,i)=>g.v.slice(i*8,i*8+3));
}
function solidAt(mesh,x,y,front){
 const vs=vertices(mesh);
 for(let i=0;i<vs.length;i+=3){
  const tri=vs.slice(i,i+3);
  if(!tri.every(p=>Math.abs(p[2]-front)<.0001))continue;
  const sides=tri.map(([ax,ay],k)=>{
   const [bx,by]=tri[(k+1)%3];
   return (bx-ax)*(y-ay)-(by-ay)*(x-ax);
  });
  if(sides.every(d=>d>=-.000001)||sides.every(d=>d<=.000001))return true;
 }
 return false;
}
test('No. 51 west gable faces the tablets and rejoins the owner roof before its south porch',()=>{
 assert.equal(parts.size,9);
 for(const [name,part] of parts){
  assert.equal(part.meta[1],258,name);
  assert(part.g.v.length%24===0&&part.g.v.every(Number.isFinite),name);
  for(let i=0;i<part.g.v.length;i+=24){
   const a=part.g.v.slice(i,i+3),b=part.g.v.slice(i+8,i+11),c=part.g.v.slice(i+16,i+19);
   assert(Math.hypot(...M.cross(M.sub(b,a),M.sub(c,a)))>1e-8,name);
  }
  for(const p of vertices(part)){
   const [x,,z]=M.apply(part.m,[...p,1]);
   assert(x>-126.86&&x< -121.13&&z>324.4&&z<338.2,name);
  }
 }
 const roof=vertices(parts.get('return-roof')),rear=roof.filter(p=>Math.abs(p[2]+4.45)<.0001);
 assert(rear.length>0);
 for(const [u,y] of rear)assert(Math.abs(y-(7.695-.16275*Math.abs(u)))<.015);
 assert(Math.max(...roof.map(p=>p[1]))>9.9);
 const [x,,z]=M.apply(parts.get('number-51').m,[.4,7.25,.80,1]);
 assert(x< -126.48&&z>331.2&&z<331.4);
});
test('the five upper lights and two paired lower sash are open through the brick and glazed in recess',()=>{
 const brick=parts.get('gable-brick'),glass=parts.get('glass'),d=.757;
 for(const [xs,y] of [[[-4.14,-1.87,.4,2.67,4.94],4.54],[[-2.38,3.18],1.89]]){
  for(const x of xs){
   assert(!solidAt(brick,x,y,d));
   assert(solidAt(glass,x,y,d-.131));
  }
 }
 assert(solidAt(brick,.4,2,d));
 const pipes=vertices(parts.get('green-drains'));
 for(const end of [-1,1]){
  const side=pipes.filter(p=>end*(p[0]-.4)>6);
  assert(Math.min(...side.map(p=>p[1]))<.23&&Math.max(...side.map(p=>p[1]))>6.75);
 }
});
