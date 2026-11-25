const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const context=vm.createContext({YY:{}});
for(const name of ['math','geometry','roof-courses'])
 vm.runInContext(fs.readFileSync(path.resolve(__dirname,'../src/'+name+'.js'),'utf8'),context);
const {M,Geo:G,RoofCourses:R}=context.YY;
test('a tagged roof and its untagged eave copies keep their shared mesh',()=>{
 const key='293-tile-column-main-west',edge=key+'-swept-10',curved=key+'-swept-9';
 const aliases=R.sharedColumnKeys(new Map([[edge,{mesh:8}],[curved,{mesh:7}],[key,{mesh:8,qualityRole:'roof'}]]));
 const direct=R.sharedColumnKeys(new Map([[edge,{geometry:{v:[1,-0]}}],[curved,{geometry:{v:[1,.01]}}],[key,{geometry:{v:[1,-0]},qualityRole:'roof'}]]));
 assert.deepEqual([...direct],[...aliases]);
 const rows=record(M.identity(),25);
 assert.ok(R.ceramicColumn(edge,undefined,rows,aliases));
 assert.equal(R.ceramicColumn(curved,undefined,rows,aliases),false);
 rows[20]=6;assert.equal(R.ceramicColumn(edge,undefined,rows,aliases),false);
});
test('ceramic column indexing preserves ordered corners and shares opposite signs of zero only in normals',()=>{
 const rows=record(M.identity(),25),key='016-tile-column-north';
 assert.ok(R.ceramicColumn(key,'roof',rows));
 const mixed=new Float32Array([...rows,...rows]);mixed[48]=6;assert.equal(R.ceramicColumn(key,'roof',mixed),false);
 rows[22]=1;assert.equal(R.ceramicColumn(key,'roof',rows),false);assert.equal(R.ceramicColumn('016-tile-hip','roof',rows),false);
 const face=[0,0,0,0,1,-0,-0,0,1,0,0,-0,1,0,.25,0,1,0,1,2**-125,1,-0,.25,1];
 const src=new Float32Array([...face,...face,...face,...face]);src[24+3]=-0;src[24+5]=0;
 const tile=R.indexColumn({v:src});assert.ok(tile);assert.equal(tile.vertices.length/8,3);
 for(let i=0;i<tile.indices.length;i++)for(let j=0;j<8;j++){
  const orig=src[i*8+j],v=tile.vertices[tile.indices[i]*8+j];
  assert.ok(Object.is(v,j>=3&&j<=5&&orig===0?0:orig));
 }
 assert.ok(Object.is(src[5],-0)&&Object.is(src[24+3],-0));
});
function record(m,material){
 const a=new Float32Array(28);a.set(m);a[20]=material;a[21]=19;return a;
}
function fixture(){
 const g=new G.Geometry(),a=[-.5,0,-.5],b=[.5,0,-.5],c=[.5,0,.5],d=[-.5,0,.5],l=[-.36,1,0],r=[.36,1,0];
 g.quad(l,r,b,a);g.tri(r,c,b);g.quad(r,l,d,c);g.tri(l,a,d);
 const parts=new Map(),stream={data:new Float32Array(3*28)};
 function add(key,data,material,v,offset){
  const resource={vertexCount:v.length/8,roofVertices:new Float32Array(v)};
  const b={count:data.length/28,primaryOpaque:true,uniformId:19,uniformMaterial:material,data,resource,vertexCount:resource.vertexCount};
  const item={b,ranges:null,record:{offset,count:b.count}};R.tag(b,key);parts.set(key,item);return item;
 }
 add('008-hip-north',record(M.transform([0,6,0],[30,2,10]),2),2,g.v,28);
 const slab=record(M.transform([0,5.875,0],[30,.25,10]),24);stream.data.set(slab,0);
 const cube=add('box',slab,24,G.box().v,0);
 const columns=new Float32Array(56);columns.set(record(M.transform([-2,0,0]),25));columns.set(record(M.transform([2,0,0]),25),28);
 const vertices=new Float32Array(34*204*8);
 for(let i=0;i<34;i++)for(let k=0;k<204;k++){
  const z=5-(i+(k%3===0?1:0))*5/34,p=(i*204+k)*8;
  vertices[p]=k%2===0?0:.25;vertices[p+1]=6.035+2*(5-z)/5;vertices[p+2]=z;
 }
 const tiles=add('008-tiles176-north-south-column',columns,25,vertices,28);
 const invoke=(eye=[0,1,-60],floor=-Infinity)=>{
  const vp=M.multiply(M.perspective(.8,1,.2,150),M.lookAt(eye,[0,7,0]));
  return R.apply(parts,stream,eye,vp,floor);
 };
 return {parts,stream,cube,tiles,invoke};
}
test('the complete extent of every submitted tile instance must be behind the opaque hip',()=>{
 const {tiles,invoke}=fixture(),hidden=invoke();
 assert.ok(hidden>0);assert.equal(tiles.ranges.length,2);
 const [[first,prefix],[suffix,tail]]=tiles.ranges;
 assert.equal(first,0);assert.ok(prefix>=204);assert.ok(tail>=204);
 assert.equal(suffix+tail,6936);assert.equal((suffix-prefix)*tiles.record.count/3,hidden);
 const x=fixture();x.tiles.b.data[28+12]=90;assert.equal(x.invoke(),0);
});
test('only the real slab instance in this pass can close a hip roof',()=>{
 for(const invalidate of [
  x=>{x.stream.data[13]-=.002;},x=>{x.stream.data[12]+=.001;},
  x=>{x.stream.data[21]=20;},x=>{x.cube.record.offset=28;},
  x=>{x.cube.ranges=[[0,6]];},x=>{x.cube.b.resource.roofVertices[0]=0;},
  x=>{x.parts.get('008-hip-north').b.resource.roofVertices[0]+=.001;},
  x=>{x.tiles.b.resource.indexType='uint16';}
 ]){
  const f=fixture();invalidate(f);assert.equal(f.invoke(),0);assert.equal(f.tiles.ranges,null);
 }
});
test('the mirrored clip plane and a camera inside the roof retain the original courses',()=>{
 assert.equal(fixture().invoke([0,6.8,0]),0);
 assert.equal(fixture().invoke([0,1,-60],5.90),0);
 const f=fixture();f.tiles.b.data[28+22]=1;assert.equal(f.invoke(),0);
});
