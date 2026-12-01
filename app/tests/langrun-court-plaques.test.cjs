const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const ctx=vm.createContext({YY:{Architecture30:{}}}),Y=ctx.YY;
for(const name of ['math','geometry','langrun374-porch321','langrun-court-plaques']){
 vm.runInContext(fs.readFileSync(path.join(__dirname,'../src',name+'.js'),'utf8'),ctx);
}
test('Lee Jung Sen Building has its four gilt characters above the south entry and plates to either side',()=>{
 const meshes=new Map();
 Y.LangrunCourtPlaques.emit({add(key,g,m,color,meta){assert.equal(meta[1],374);meshes.set(key,{g,m});}});
 const back=meshes.get('langrun374-lee-entrance-plaque'),letters=meshes.get('langrun374-lee-entrance-gilding');
 const frame=Y.Langrun374Porch321.fit;
 assert.equal(meshes.size,4);
 assert(back.m[10]>.98&&back.m[8]>.1);
 const x=back.m[12]-frame.origin[0],z=back.m[14]-frame.origin[1];
 assert(Math.abs(x*Math.cos(frame.rotation)-z*Math.sin(frame.rotation)-frame.openings.door[0])<.0001);
 assert(x*Math.sin(frame.rotation)+z*Math.cos(frame.rotation)>frame.body.centralFront+.29);
 const marked=[false,false,false,false];
 for(let i=0;i<letters.g.v.length;i+=8){
  assert(letters.g.v[i+5]>.99);
  if(letters.g.v[i+2]>.005)marked[Math.floor((letters.g.v[i]/1.40+.5)*4)]=true;
 }
 assert.deepEqual(marked,[true,true,true,true]);
 const side=meshes.get('langrun374-lee-jamb-plates').g.v;
 for(let i=0;i<side.length;i+=8)assert(Math.abs(side[i])>.9&&side[i+2]<0);
});
