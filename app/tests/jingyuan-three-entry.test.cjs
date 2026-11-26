const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const scope=vm.createContext({YY:{},Float32Array});
for(const name of ['math','geometry','jingyuan-three-entry']){
 vm.runInContext(fs.readFileSync(path.join(__dirname,'../src',name+'.js'),'utf8'),scope);
}
const Y=scope.YY,items=new Map(),rows=new Float32Array(28);rows[21]=167;
Y.JingyuanThreeEntry.emit({add(key,mesh,matrix,color,params){items.set(key.slice('jingyuan-three-entry-'.length),{key,mesh,matrix,color,params});}});
function triangles(name){
 const data=items.get(name).mesh.v,out=[];
 for(let n=0;n<data.length;n+=24)out.push([0,8,16].map(i=>data.slice(n+i,n+i+3)));
 return out;
}
function cuts(name,x,y){
 const values=[];
 for(const [a,b,c] of triangles(name)){
  const e=Y.M.sub(b,a),f=Y.M.sub(c,a),d=e[0]*f[1]-e[1]*f[0];
  if(Math.abs(d)<1e-9)continue;
  const u=((x-a[0])*f[1]-(y-a[1])*f[0])/d,v=(e[0]*(y-a[1])-e[1]*(x-a[0]))/d;
  if(u>=0&&v>=0&&u+v<=1)values.push(a[2]+u*e[2]+v*f[2]);
 }
 return values;
}
test('Courtyard Three east gateway retains two leaves in the photographed pose and a central clear slit',()=>{
 assert.equal(items.get('doors').params[1],167);
 const front=items.get('doors').matrix;
 assert.ok(Math.abs(front[12]+200.442)<.01&&Math.abs(front[14]-232.422)<.01&&front[8]>.99);
 assert.ok(cuts('doors',.58,1.5).some(z=>Math.abs(z+.145)<.001));
 assert.ok(cuts('doors',-.85,1.5).every(z=>z<-.6)&&cuts('doors',-.85,1.5).length>0);
 assert.equal(cuts('doors',-.4,1.5).length,0);
 for(const item of items.values()){
  assert.ok(item.mesh.v.every(Number.isFinite));
  assert.equal(item.params[1],167);
  assert.equal(Y.JingyuanThreeEntry.collisionPart(item.key,new Float32Array(28),0),null);
 }
});
test('Sill, paired stone pillows and door leaf geometry supply collision; the sign mounts on masonry',()=>{
 for(const [name,kind] of Object.entries({doors:'wall',stone:'wall',brick:'wall',threshold:'stair',board:null,lettering:null,iron:null,patina:null,pull:null})){
  assert.equal(Y.JingyuanThreeEntry.collisionPart(items.get(name).key,rows,0),kind);
 }
 const ys=triangles('threshold').flat().map(p=>p[1]);assert.ok(Math.abs(Math.min(...ys)-.278)<1e-7&&Math.abs(Math.max(...ys)-.453)<1e-7);
 assert.ok(cuts('stone',1.25,.6).length&&cuts('stone',-1.25,.6).length);
 assert.ok(Math.abs(Math.max(...cuts('brick',2.475,2.22))-Math.min(...cuts('board',2.475,2.22)))<.001);
 for(const name of ['iron','patina','pull'])assert.ok(triangles(name).flat().some(p=>p[0]<-.55)&&triangles(name).flat().some(p=>p[0]>0));
});

test('Only the retained landing and four upright gate members add contacts from the original shared box bucket',()=>{
 const facade='jingyuan167-gate-box',entry=Y.JingyuanThreeEntry;
 assert.ok(entry.handles(facade)&&entry.handles('jingyuan-three-entry-doors'));
 assert.ok(!entry.handles('jingyuan170-gate-box'));
 for(const [material,height,expected] of [[21,.278143,'stair'],[18,3.562184,'wall'],[20,2.766792,'wall'],[20,.253745,null],[20,.683159,null]]){
  const row=new Float32Array(56);row[28+21]=167;row[28+20]=material;row[28+5]=height;
  assert.equal(entry.collisionPart(facade,row,28),expected);
  row[28+21]=166;assert.equal(entry.collisionPart(facade,row,28),null);
 }
});
