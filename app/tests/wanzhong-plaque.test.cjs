const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
const ctx=vm.createContext({YY:{},Float32Array}),Y=ctx.YY;
for(const f of ['math','geometry','visibility','wanzhong-plaque'])vm.runInContext(fs.readFileSync(path.join(__dirname,'../src',f+'.js'),'utf8'),ctx);
const api=Y.WanzhongPlaque;
test('only the historic atlas letters leave the upper west bay',()=>{
 const g=Y.Geo.plane(),rows=new Float32Array(3*28);
 for(const [n,id,x] of [[0,345,29.72739],[1,345,29.82739],[2,346,29.72739]]){
  rows.set(Y.M.transform([x,7.85,-559.87378]),n*28);rows[n*28+20]=8;rows[n*28+21]=id;
 }
 const bounds=Y.Visibility.prepare(rows,g),result=api.fit('plane',rows,bounds,g);
 assert.equal(result.geometry,g);assert.deepEqual(result.data,rows.slice(28));assert.deepEqual(result.spatial,bounds.slice(5));
 assert.equal(api.fit('plane',result.data,result.spatial,g),null);
});
test('the photographed frame clips and three gilt brush forms sit in front of the timber back',()=>{
 const pieces={};api.emit({add:(name,g,m,c,p)=>{assert.equal(p[1],345);pieces[name.split('-').at(-1)]={g,m};}});
 const {g,m}=pieces.calligraphy;
 assert.ok(m[8]<-.98&&m[10]>.1);
 const data=new Float32Array(28),geo=Y.Geo.box();
 data.set(Y.M.transform([29.79194,7.85,-559.88141],[2.4,.62,.1],Math.atan2(m[8],m[10])));data[20]=6;data[21]=345;
 const result=api.fit('langrun345-plaque',data,Y.Visibility.prepare(data,geo),geo);
 assert.ok(Math.abs(Math.hypot(result.data[0],result.data[2])-2.22)<.001);assert.ok(Math.abs(result.data[5]-.60)<.001);
 const offset=(m[12]-data[12])*m[8]+(m[14]-data[14])*m[10]-.05;
 for(const item of Object.values(pieces))for(let i=0;i<item.g.v.length;i+=8){
  assert.ok(item.g.v[i+5]>.99);assert.ok(item.g.v[i+2]+offset>0&&item.g.v[i+2]+offset<.01);
 }
 const xs=g.v.filter((_,i)=>i%8===0).map(x=>x/2.22+.5);
 for(const [lo,hi] of [[.15,.32],[.38,.58],[.64,.83]])assert.ok(xs.some(x=>x>lo&&x<hi));
 for(const gap of [.35,.61])assert.ok(xs.every(x=>Math.abs(x-gap)>.015));
});
