'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const ctx=vm.createContext({YY:{},Uint16Array,atob});
for(const name of ['math','geometry','old-yard-signs'])vm.runInContext(fs.readFileSync(path.join(__dirname,'../src/'+name+'.js'),'utf8'),ctx);
const result=new Map();
ctx.YY.OldYardSigns.emit({add(key,g,m,col,param){result.set(key,{g,m,id:param[1]});}});
test('each inscription projects beyond the board face and winds outwards',()=>{
 for(const [key,{m,g,id}] of result){
  assert.ok([165,169,269,402].includes(id));if(key.startsWith('huaining79-')||key.endsWith('-plate'))continue;
  const board=result.get(key.slice(0,key.lastIndexOf('-'))+'-plate').m;
  const offset=(m[12]-board[12])*m[8]+(m[14]-board[14])*m[10];
  assert.ok(offset>Math.hypot(board[8],board[10])/2,key);
  assert.ok(g.v.length>=48,key);
  for(let i=0;i<g.v.length;i+=24){
   const v=g.v,a=(v[i+8]-v[i])*(v[i+17]-v[i+1])-(v[i+16]-v[i])*(v[i+9]-v[i+1]);
   assert.ok(a>=-1e-7,key);
  }
 }
});
test('Jingyuan entrance boards face their recorded approaches and lie on the pictured piers',()=>{
 const first=result.get('old-yard-165-court-plate').m,left=result.get('old-yard-165-institute-plate').m;
 assert.ok(first[12]>-201.38&&first[12]<-201.34&&first[14]<127.0&&left[14]>129.97);
 const fifth=result.get('old-yard-169-court-plate').m;
 assert.ok(fifth[8]<0&&fifth[12]<-126.24&&fifth[14]>180.50);
});
test('Yannan 50 occupies the brick between the recessed central doorway and its side windows',()=>{
 const a=result.get('old-yard-269-science-plate').m,b=result.get('old-yard-269-number-plate').m;
 for(const m of [a,b]){
  const dx=m[12]+183.554,dz=m[14]-339.194,r=Math.atan2(.1,7.968);
  const u=Math.abs(dx*Math.cos(r)-dz*Math.sin(r)),d=dx*Math.sin(r)+dz*Math.cos(r);
  assert.ok(u-Math.hypot(m[0],m[2])/2>1.14&&u+Math.hypot(m[0],m[2])/2<1.95);
  assert.ok(d>.011&&d<.018);
 }
 assert.ok(a[12]<b[12]);
});

test('the independent garden plaque and address face the south walk, east of the west range',()=>{
 const sign=result.get('old-yard-402-garden-plate').m,address=result.get('old-yard-402-address-plate').m;
 assert.ok(sign[10]>0&&sign[14]>-347.19&&sign[14]<-347.10);
 assert.ok(address[12]>sign[12]+2.0&&address[13]<sign[13]-1);
 assert.ok(sign[13]-sign[5]/2>2.80&&sign[13]+sign[5]/2<3.55);
});
