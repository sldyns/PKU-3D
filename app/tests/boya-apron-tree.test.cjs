const {test}=require('node:test');
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const app=path.resolve(__dirname,'..'),ctx=vm.createContext({YY:{},Float32Array,Map,Set});
const read=p=>fs.readFileSync(path.join(app,p),'utf8');
for(const name of ['math','geometry','models','visibility','trees-v46','footprints','site-fabric']){
 vm.runInContext(read('src/'+name+'.js'),ctx,{filename:name});
}
const Y=ctx.YY,root={id:800309,point:[145.7615277285916,-92.45715483333731],height:14.25,crownRadius:7.125,trunkRadius:.38475};
const survey=JSON.parse(read('data/boya-road-survey.json'));
Y.SiteFabric.configure(JSON.parse(read('data/site-survey.json')),{},JSON.parse(read('data/crown-shapes.json')));
Y.Landscape42={elevation:(x,z)=>.01*x-.01*z};
test('Boya Tower apron stays clear of the adjacent tree at every mesh quality',()=>{
 const ring=[...survey.flagstoneOutline,survey.flagstoneOutline[0]];
 const [tree]=Y.SiteFabric.treesWithForms([root]);
 assert(Y.Footprints.insideRing(root.point,ring));
 assert(!Y.Footprints.insideRing(tree.point,ring));
 assert(Math.hypot(...tree.point.map((v,i)=>v-root.point[i]))<root.crownRadius/2);
 const h=root.height,yaw=Y.M.rng(Y.Trees46.seedOf(root.id))()*Math.PI*2;
 const geometry=Y.Trees46.geometry('broad',root.id%6);
 for(const part of ['wood','light','shade']){
  const row=new Float32Array(28);
  row.set(Y.M.transform([root.point[0],Y.Landscape42.elevation(...root.point),root.point[1]],[h,h,h],yaw));
  row[21]=root.id;
  const mesh=geometry[part],fit=Y.SiteFabric.fitCrowns('tree46-broad-5-'+part,row,Y.Visibility.prepare(row,mesh),mesh);
  assert.equal(fit.count,1);
  const expected=row.slice();
  expected.set([tree.point[0],Y.Landscape42.elevation(...tree.point),tree.point[1]],12);
  assert.deepEqual(fit.data,expected);
  assert.deepEqual(fit.spatial,Y.Visibility.prepare(expected,mesh));
  if(part==='wood')for(const lod of [mesh,...mesh.qualityLods]){
   for(let i=0;i<lod.v.length;i+=8){
    if(lod.v[i+1]*h>2.2)continue;
    const [x,,z]=Y.M.apply(expected,[...lod.v.slice(i,i+3),1]);
    assert(!Y.Footprints.insideRing([x,z],ring));
    assert(Math.min(...ring.slice(1).map((q,k)=>Y.Footprints.distSegment([x,z],q,ring[k])))>1);
   }
  }
 }
});
