const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=process.env.PKU_APP_ROOT||path.resolve(__dirname,'..');
function source(name){return fs.readFileSync(path.join(root,'src',name+'.js'),'utf8');}
function garden(){
 const c=vm.createContext({YY:{},Float32Array});
 for(const name of ['data','math','geometry','footprints'])vm.runInContext(source(name),c);
 const survey=c.YY.CAMPUS,original=survey.features.length;
 vm.runInContext(source('sackler-sundial'),c);
 const rows=new Map();c.YY.SacklerSundial.emit({add(name,geometry,matrix,colour,meta){const key=name.slice('sackler-sundial-'.length);if(!rows.has(key))rows.set(key,{geometry,matrix,colour,meta,instances:[]});rows.get(key).instances.push(matrix);}});
 return {c,survey,original,rows,feature:c.YY.SacklerSundial.feature};
}
test('the October mapped point is selectable once and its original campus survey remains reusable',()=>{
 const {c,original,survey,feature,rows}=garden();
 assert.equal(survey.features.length,original);assert.equal(c.YY.CAMPUS.features.length,original+1);
 assert.deepEqual([...feature.properties.centre],[-355.442,-225.666]);assert.equal(feature.properties.id,'node/14285776653');
 vm.runInContext(source('sackler-sundial'),c);assert.equal(c.YY.CAMPUS.features.filter(f=>f.properties.pickId===1342).length,1);
 assert.deepEqual([...rows.keys()].sort(),['stele','lotus','west-engraving','disk','hour-lines','through-pin','garden','garden-twigs','spray-0','spray-1','spray-2'].sort());
 for(const [key,{geometry,matrix,meta,instances}] of rows){
  assert.equal(geometry.v.length%24,0);assert.ok(geometry.v.length>=24&&geometry.v.every(Number.isFinite));
  assert.deepEqual([...meta.slice(1)],[1342,0,0]);
  if(key.startsWith('spray-')){assert.ok(instances.length>20);assert.equal(meta[0],3);}
  else assert.ok(Math.abs(matrix[12]+355.442)<.0001&&Math.abs(matrix[14]+225.666)<.0001);
 }
});
test('the photographed through-pin crosses the dial at Beijing latitude and the garden leaves clear the walking ring',()=>{
 const {c,rows,feature}=garden(),pin=rows.get('through-pin').geometry.v,points=[];
 for(let i=0;i<pin.length;i+=8)points.push(pin.slice(i,i+3));
 const lat=39.9940324*Math.PI/180,offset=p=>(p[1]-2.587)*Math.sin(lat)-(p[2]-.045)*Math.cos(lat);
 const along=points.map(offset);assert.ok(Math.abs(Math.max(...along)-.64)<1e-6&&Math.abs(Math.min(...along)+.61)<1e-6);
 assert.ok(points.every(p=>Math.abs(p[0])<=.00801));
 const marks=rows.get('hour-lines').geometry.v;
 for(let i=0;i<marks.length;i+=24){
  const side=Math.sign(offset(marks.slice(i,i+3))),a=marks.slice(i,i+3),b=marks.slice(i+8,i+11),d=marks.slice(i+16,i+19);
  const n=c.YY.M.cross(c.YY.M.sub(b,a),c.YY.M.sub(d,a));
  assert.ok(n[1]*marks[i+4]+n[2]*marks[i+5]>0);
  assert.equal(marks[i+3],0);assert.ok(Math.abs(marks[i+4]-side*Math.sin(lat))<1e-7&&Math.abs(marks[i+5]+side*Math.cos(lat))<1e-7);
 }
 const turn=Math.atan2(rows.get('stele').matrix[8],rows.get('stele').matrix[0]);assert.ok(Math.abs(turn*180/Math.PI-(5+49/60))<1e-5);
 const walk=c.YY.CAMPUS.features.find(f=>f.properties.id==='way/876533969'),centre=feature.properties.centre;
 const coords=walk.geometry.coordinates;let clearance=Infinity;
 const {p,yaw}=feature.properties.walkApproach,dx=centre[0]-p[0],dz=centre[1]-p[1];
 assert.ok(coords.includes(p)&&p[0]===Math.min(...coords.map(q=>q[0])));
 assert.ok(Math.hypot(dx,dz)>4.4&&Math.hypot(dx,dz)<5.2);
 assert.ok((Math.sin(yaw)*dx-Math.cos(yaw)*dz)/Math.hypot(dx,dz)>.999);
 for(const key of ['spray-0','spray-1','spray-2']){
  const {geometry,instances}=rows.get(key),v=geometry.v,points=new Map();
  for(let i=0;i<v.length;i+=8)points.set(v[i]+','+v[i+2],[v[i],0,v[i+2],1]);
  for(const m of instances)for(const pos of points.values()){
   const p=c.YY.M.apply(m,pos),q=[p[0],p[2]];
   for(let j=1;j<coords.length;j++)clearance=Math.min(clearance,c.YY.Footprints.distSegment(q,coords[j-1],coords[j]));
  }
 }
 assert.ok(clearance>walk.properties.width/2+.08);
});
