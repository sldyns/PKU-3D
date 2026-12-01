'use strict';
const assert=require('node:assert/strict'),test=require('node:test'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const app=path.resolve(__dirname,'..'),Y={},ctx=vm.createContext({YY:Y,Float32Array});
for(const name of ['math','geometry','changchun-dining-west','changchun-dining-signs'])vm.runInContext(fs.readFileSync(path.join(app,'src',name+'.js'),'utf8'),ctx);
const part=Y.ChangchunDiningSigns,xyz=Y.ChangchunDiningWest.coordinate;
function source(specs,mat){
 const rows=[],bounds=[];
 for(const [u,v,owner=854] of specs){
  const [x,y,z]=xyz(u,v===-.85?4.50:5.45,v);
  rows.push(...Y.M.transform([x,y,z]),.9,.8,.7,1,mat,owner,0,0,.125,.125,.25,.25);
  bounds.push(x+.1,y,z-.1,2,1);
 }
 return [Float32Array.from(rows),Float32Array.from(bounds),{}];
}
test('all six photographed faces move to the lip and retain UVs, source rows and bounds',()=>{
 const specs=[40.4,33.3,26.2].flatMap(u=>[[u,-.82],[u,-.85]]).concat([[33.3,-.85,853],[40.4,0]]);
 const [rows,spatial,geometry]=source(specs,8),res=part.fit('854-detail-plane',rows,spatial,geometry);
 assert.equal(res.count,8);assert.equal(res.geometry,geometry);
 for(let i=0;i<specs.length;i++){
  const row=Array.from(rows.subarray(i*28,i*28+28)),next=Array.from(res.data.subarray(i*28,i*28+28));
  for(let k=0;k<28;k++)if(k!==12&&k!==14)assert.equal(next[k],row[k]);
  for(const [dim,k] of [[0,12],[2,14]]){
   const expected=i<6?xyz(specs[i][0],0,-2.44)[dim]:row[k];
   assert(Math.abs(next[k]-expected)<.0001);
   assert(Math.abs((res.spatial[i*5+dim]-spatial[i*5+dim])-(next[k]-row[k]))<.0001);
  }
 }
 assert.equal(part.fit('854-detail-plane',res.data,res.spatial,geometry),null);
});
test('only the old three central rods are replaced; canopy steel and other owners are retained',()=>{
 const specs=[[19.5,.12],[26.2,-1.05],[33.3,-1.05],[40.4,-1.05],[40.4,-1.05,853]];
 const input=source(specs,9),res=part.fit('854-detail-cyl8_1',...input);
 assert.equal(res.count,2);assert.deepEqual(Array.from(res.data),[...input[0].subarray(0,28),...input[0].subarray(112)]);
 assert.equal(part.fit('854-detail-cyl8_1',res.data,res.spatial,res.geometry),null);
});
test('three open frames stand on the existing canopy and terminate behind their original letter faces',()=>{
 const emitted=[];part.emit({add(...a){emitted.push(a);}});
 assert.equal(emitted.length,1);const [key,g,m,,meta]=emitted[0];assert.equal(key,'changchun854-east-name-frames');assert.equal(meta[1],854);
 const o=xyz(0,0,0),v=xyz(0,0,1),u=xyz(1,0,0),points=[];
 for(let i=0;i<g.v.length;i+=8){const x=g.v[i]-o[0],z=g.v[i+2]-o[2];points.push([x*(u[0]-o[0])+z*(u[2]-o[2]),g.v[i+1],x*(v[0]-o[0])+z*(v[2]-o[2])]);}
 for(const mid of [40.4,33.3,26.2]){
  const vs=points.filter(p=>Math.abs(p[0]-mid)<1);
  assert(vs.length>=300);assert(vs.every(p=>p[2]>=-2.440001&&p[2]<-.99));assert(vs.some(p=>p[1]<4.30));assert(vs.some(p=>p[1]>6.09));
 }
});
