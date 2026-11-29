const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=process.env.PKU_APP_ROOT||path.resolve(__dirname,'..');
const context=vm.createContext({YY:{},Float32Array,Map,Set,atob});
for(const name of ['data','math','geometry','visibility','campus-terrain','west-shore-litter']){
 vm.runInContext(fs.readFileSync(path.join(root,'src',name+'.js'),'utf8'),context);
}
const Y=context.YY,T=Y.CampusTerrain;
T.configure(JSON.parse(fs.readFileSync(path.join(root,'data/campus-relief.json'))));
function capture(){
 const groups=new Map();
 Y.WestShoreLitter.emit({add(key,g,m,color,meta){
  if(!groups.has(key))groups.set(key,{mesh:g,items:[]});
  assert.equal(groups.get(key).mesh,g);
  groups.get(key).items.push(Float32Array.from([...m,...Y.M.color(color),1,...meta,0,0,1,1]));
 }},T);
 return groups;
}
const groups=capture(),line=Y.CAMPUS.features.find(f=>f.properties.pickId===687).geometry.coordinates.slice(6,10);
function distanceToWalk(x,z){
 return Math.min(...line.slice(1).map(([endX,endZ],i)=>{
  const [a,b]=line[i],dx=endX-a,dz=endZ-b,t=Math.max(0,Math.min(1,((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz)));
  return Math.hypot(x-a-t*dx,z-b-t*dz);
 }));
}
test('autumn litter uses two shared supported leaf shapes and the projected detail gate',()=>{
 assert.equal(groups.size,3);let onPaving=0;
 for(const [name,count]of [['willow',455],['broad',238]]){
  const {mesh,items}=groups.get('west-shore-litter-'+name);
  assert.equal(mesh.plantSeasons,4);assert.equal(mesh.v.length/24,6);assert.equal(items.length,count);
  for(const row of items){
   assert.equal(row[20],38);assert.equal(row[21],0);const x=row[12],z=row[14],h=row[13];
   // The raw site instance carries just its offset; relief later adds height(x,z).
   assert.ok(h>=.03699&&h<.045||h>=.12199&&h<.13);
   if(h>.1)onPaving++;
   assert.ok(distanceToWalk(x,z)<2.72);
   const size=Y.Visibility.prepare(row,mesh)[4];
   assert.ok(size>.008&&size<.054,'individual projected width, in metres');
  }
 }
 assert.equal(onPaving,23);
});
test('two unlit square posts are upright in all seasons and clear the walking ribbon',()=>{
 const {mesh,items}=groups.get('west-shore-low-posts');
 assert.equal(items.length,2);assert.equal(mesh.plantSeasons||0,0);
 const expected=[[-139.796,-181.576],[-132.893,-187.646]];
 for(const [i,row]of items.entries()){
  assert.equal(row[20],38);assert.equal(row[21],0);
  assert.ok(Math.abs(row[12]-expected[i][0])<.00001&&Math.abs(row[14]-expected[i][1])<.00001);
  assert.ok(Math.abs(row[5]-.75)<.00001&&Math.abs(row[13]-row[5]/2-.035)<.00001);
  assert.equal(row[1],0);assert.equal(row[9],0);
  const width=Math.hypot(row[0],row[2]),depth=Math.hypot(row[8],row[10]);
  assert.ok(Math.abs(width-.112)<.00001&&Math.abs(depth-.127)<.00001);
  assert.ok(distanceToWalk(row[12],row[14])-Math.hypot(width,depth)/2>1.25);
 }
});
