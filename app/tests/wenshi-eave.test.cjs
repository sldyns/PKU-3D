const {test}=require('node:test');
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const ctx=vm.createContext({YY:{},Float32Array,Map,Set});
for(const f of ['math','geometry','visibility','site-fabric','wenshi-eave']){
 vm.runInContext(fs.readFileSync(path.join(__dirname,'../src',f+'.js'),'utf8'),ctx);
}
const Y=ctx.YY,E=Y.WenshiEave,g=Y.Geo.box();
const rotation=Math.atan2(3.497,66.282),c=Math.cos(rotation),s=Math.sin(rotation);
function row(station,h,id){
 const u=station+1.65,v=17.99+.46,r=new Float32Array(28);
 r.set(Y.M.transform([114.689+u*c+v*s,h,114.665-u*s+v*c],[.23,.17,.51],rotation));
 r[20]=24;r[21]=id;return r;
}
test('the two prepared south-eave streams lose only the recorded brackets',()=>{
 for(const key of E.keys){
  const rows=[],kept=[],box=key.endsWith('-box');
  for(let k=0;k<39;k++)for(const h of(box?[10.90,11.06,10.99]:[10.84,10.84])){
   const r=row(.60+1.61*k,h,178);rows.push(r);if(k===0||k>14)kept.push(r);
  }
  for(const r of [row(4,11.60,178),row(5,10.90,185),row(8,11.12,178)]){
   rows.push(r);kept.push(r);
  }
  const pack=rs=>new Float32Array(rs.flatMap(r=>Array.from(r))),src=pack(rows);
  const fit=Y.SiteFabric.fitCourtyard(key,src,g);
  assert.equal(fit.count,rows.length-(box?42:28));
  assert.deepEqual(fit.data,pack(kept));
  assert.equal(fit.spatial.length,5*kept.length);
  assert.equal(E.fit(key.replace('face-2','face-0'),src,g),null);
 }
});
test('seven individually placed, closed corbels meet the purlin and reuse the two-sided paint meshes',()=>{
 const groups=new Map();
 E.emit({add(key,mesh,m,colour,meta){
  assert.equal(meta[1],178);
  if(!groups.has(key))groups.set(key,{mesh,rows:[]});
  assert.equal(groups.get(key).mesh,mesh);groups.get(key).rows.push(m);
 }});
 const {mesh,rows}=groups.get('wenshi-south-eave-corbel');
 assert.equal(rows.length,7);assert.equal(groups.get('wenshi-south-eave-edge').rows.length,7);
 assert.equal(groups.get('wenshi-south-eave-line').rows.length,7);
 const purlin=groups.get('wenshi-south-eave-purlin');
 assert.equal(purlin.rows.length,1);
 const vertices=g=>Array.from({length:g.v.length/8},(_,i)=>g.v.slice(8*i,8*i+3));
 const rail=vertices(purlin.mesh),railFoot=rail.reduce((lowest,p)=>p[1]<lowest[1]?p:lowest);
 const top=vertices(mesh).filter(p=>Math.abs(p[2]-railFoot[2])<.06).map(p=>p[1]);
 assert.ok(Math.max(...top)>=railFoot[1]&&Math.max(...top)<railFoot[1]+.03);
 const westRow=Math.hypot(rows[0][12]-purlin.rows[0][12],rows[0][14]-purlin.rows[0][14]);
 assert.ok(Math.abs(westRow-1.55)<.001);
 const edges=new Map(),v=mesh.v;
 for(let i=0;i<v.length;i+=24){
  const p=[0,8,16].map(k=>v.slice(i+k,i+k+3).join(','));
  for(let j=0;j<3;j++){
   const key=[p[j],p[(j+1)%3]].sort().join('|');edges.set(key,(edges.get(key)||0)+1);
  }
 }
 assert.ok([...edges.values()].every(n=>n===2));
 for(let i=1;i<rows.length;i++)assert.ok(Math.hypot(rows[i][12]-rows[i-1][12],rows[i][14]-rows[i-1][14])>3);
});
test('the two painted bands remain separate around the upturned tip on both faces',()=>{
 const meshes=new Map();
 E.emit({add(key,g){meshes.set(key,g);}});
 function stripe(name,side,y){
  const v=meshes.get('wenshi-south-eave-'+name).v,hits=[];
  for(let i=0;i<v.length;i+=24){
   if(Math.sign(v[i])!==side)continue;
   assert.ok(side*v[i+3]>.999,'ribbon triangle is outward and non-degenerate');
   const vertices=[0,8,16].map(j=>[v[i+j+1],v[i+j+2]]);
   for(let j=0;j<3;j++){
    const [ya,za]=vertices[j],[yb,zb]=vertices[(j+1)%3];
    if((ya<=y)===(yb<=y))continue;
    const z=za+(zb-za)*(y-ya)/(yb-ya);
    if(z>.70)hits.push(z);
   }
  }
  assert.ok(hits.length>1);
  return [Math.min(...hits),Math.max(...hits)];
 }
 for(const side of[-1,1])for(const y of[.315,.335,.355,.375]){
  const edge=stripe('edge',side,y),gold=stripe('line',side,y);
  assert.ok(edge[0]-gold[1]>.001&&edge[0]-gold[1]<.005,'adjacent chalk and gilt strokes follow the bend');
  assert.ok(edge[1]-edge[0]>.046&&gold[1]-gold[0]>.017,'both painted tracks are visible in section');
 }
});
