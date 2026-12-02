const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const ctx=vm.createContext({YY:{}}),Y=ctx.YY;
for(const f of ['math','geometry','langrun-office-couplets'])vm.runInContext(fs.readFileSync(path.join(__dirname,'../src',f+'.js'),'utf8'),ctx);
const pieces=[];
Y.LangrunOfficeCouplets.emit({add:(key,g,m,col,props)=>pieces.push({key,g,m,col,props})});
const get=suffix=>pieces.filter(p=>p.key.endsWith('-'+suffix));
test('the two couplets occupy the third court south-facing entrance posts',()=>{
 const posts=get('columns'),boards=get('boards')[0],door=get('door')[0];
 assert.equal(posts.length,2);
 assert.ok(pieces.every(p=>p.props[1]===354));
 assert.ok(boards.m[10]>.99&&boards.m[8]>.11);
 for(const [i,x] of [-1.81,1.81].entries()){
  const point=Y.M.apply(boards.m,[x,0,4.33,1]);
  assert.ok(Math.hypot(point[0]-posts[i].m[12],point[2]-posts[i].m[14])<.001);
  assert.ok(posts[i].m[13]<1.06&&posts[i].m[13]+posts[i].m[5]>4.27);
 }
 assert.equal(door.g.v[2],4.325);
});
test('each gilt inscription stays within its own board from the first to tenth character',()=>{
 const ink=get('calligraphy')[0].g.v,boards=get('boards')[0].g.v;
 const front=Math.max(...boards.filter((_,i)=>i%8===2));
 for(const center of [-1.81,1.81]){
  const occupied=new Array(10).fill(false);
  for(let i=0;i<ink.length;i+=8){
   const [x,y,z]=ink.slice(i,i+3);
   if(x*center<0)continue;
   assert.ok(Math.abs(x-center)<.141&&y>1.06&&y<4.27);
   assert.ok(z>front&&z<front+.003&&ink[i+5]>.99);
   const band=Math.floor((4.27-y)/3.21*10);
   occupied[band]=true;
  }
  assert.ok(occupied.every(Boolean));
 }
});
test('the office door and transom use facade glass and stay outside the water pass',()=>{
 const glazing=get('glazing');
 assert.equal(glazing.length,1);
 assert.equal(glazing[0].props[0],5);
 assert.equal(glazing[0].g.v.length/24,10); // four door lights and the transom
 assert.ok(pieces.every(p=>p.props[0]!==4));
});
