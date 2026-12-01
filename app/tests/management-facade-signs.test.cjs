const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),test=require('node:test');
const app=path.resolve(__dirname,'..');
function setup(){
 const ctx=vm.createContext({YY:{},Float32Array,Uint16Array,atob});
 for(const file of ['math','geometry','visibility','management-facade-signs'])vm.runInContext(fs.readFileSync(path.join(app,'src',file+'.js'),'utf8'),ctx);
 return ctx.YY;
}
function row(Y,id,pos,mat=8){
 return [...Y.M.transform(pos),1,1,1,1,mat,id,0,0,0,0,1,1];
}
function worldPoint(m,x,y,z){
 return [x*m[0]+y*m[4]+z*m[8]+m[12],x*m[1]+y*m[5]+z*m[9]+m[13],x*m[2]+y*m[6]+z*m[10]+m[14]];
}
test('No.1 east entrance replaces the former atlas plane but retains the west stone and unrelated buildings',()=>{
 const Y=setup(),S=Y.ManagementFacadeSigns,g=Y.Geo.plane();
 const r=new Float32Array([row(Y,18,[126,2.05,286.7]),row(Y,18,[186.909,4.725,285.354]),row(Y,44,[186.909,4.725,285.354])].flat());
 const b=Y.Visibility.prepare(r,g),o=S.fit('plane',r,b,g);
 assert.equal(o.count,2);assert.deepEqual(Array.from(o.data),[...r.slice(0,28),...r.slice(56)]);
 assert.deepEqual(Array.from(o.spatial),[...b.slice(0,5),...b.slice(10)]);
 const native=[];S.emit({add:(k,g,m,c,p)=>native.push({k,g,m,c,p})});const mark=native.find(r=>r.p[1]===18);
 assert.equal(mark.p[0],29);assert.ok(mark.m[8]>.998);
 for(let i=0;i<mark.g.v.length;i+=8){
  const [x,y,z]=worldPoint(mark.m,...mark.g.v.slice(i,i+3));assert.ok(x>186.73&&x<187.09&&y>4.29&&y<5.16&&z>282.49&&z<288.22);
 }
});
test('the government pier keeps its owner and carries the real split English and separate Chinese casts',()=>{
 const Y=setup(),S=Y.ManagementFacadeSigns,g=Y.Geo.plane();
 const r=new Float32Array([row(Y,44,[411.728,19.6,-229.612]),row(Y,44,[411.728,18.75,-229.612])].flat());
 const out=S.fit('013-name-plane',r,Y.Visibility.prepare(r,g),g),v=out.geometry.v;
 assert.equal(out.count,1);assert.equal(out.data[20],29);assert.equal(out.data[21],44);
 assert.ok(out.data[8]>.997);const ranges=[[18.03,18.43],[18.57,18.97],[19.17,20.03]];const hit=new Set();
 for(let i=0;i<v.length;i+=8){const j=ranges.findIndex(([a,b])=>v[i+1]>=a&&v[i+1]<=b);assert.ok(j>=0);hit.add(j);}
 assert.equal(hit.size,3);assert.equal(S.fit('v30-v14-facade-character',r,null,g),null);
});
test('No.2 vertical inscription and enamel seal are rigidly mounted on its retained east brick wall',()=>{
 const Y=setup(),out=[];Y.ManagementFacadeSigns.emit({add:(k,g,m,c,p)=>{if(p[1]===101)out.push({k,g,m,c,p});}});
 assert.equal(out.length,3);const a=[323.168,-313.906],b=[329.582,-285.558],w=Math.hypot(b[0]-a[0],b[1]-a[1]);
 for(const part of out){const {m,g}=part;assert.equal(part.p[0],29);assert.ok(m[8]>.97&&m[10]<-.2);
  for(let i=0;i<g.v.length;i+=8){
   const [x,y,z]=worldPoint(m,...g.v.slice(i,i+3)),depth=((x-a[0])*(b[1]-a[1])-(z-a[1])*(b[0]-a[0]))/w;
   assert.ok(depth>.007&&depth<.12);assert.ok(y>14.9&&y<28);
  }
 }
});
test('the smooth door fascia and exactly three crossing tower cornices are isolated within shared boxes',()=>{
 const Y=setup(),S=Y.ManagementFacadeSigns,g=Y.Geo.box();
 const a=[323.168,-313.906],b=[329.582,-285.558],angle=Math.atan2(b[1]-a[1],a[0]-b[0]),w=Math.hypot(b[0]-a[0],b[1]-a[1]);
 const sample=(id,x,y,z,width,h,depth)=>[...Y.M.transform([x,y,z],[width,h,depth],angle),1,1,1,1,24,id,0,0,0,0,1,1];
 const rs=[sample(18,186.804,4.725,285.359,6.35,1.22,.18),sample(101,326.385,15.57,-299.734,w,.24,.30),sample(101,326.219,16.10,-299.697,w,.75,.29),sample(101,326.219,16.51,-299.697,w+.06,.13,.42),sample(101,326.385,11.95,-299.734,w,.13,.11),sample(20,186.804,4.725,285.359,6.35,1.22,.18)];
 const r=new Float32Array(rs.flat()),fit=S.fit('box',r,Y.Visibility.prepare(r,g),g);
 assert.equal(fit.count,rs.length);assert.equal(fit.data[20],29);assert.ok(fit.data[16]>.95&&fit.data[17]>.85);
 assert.deepEqual(Array.from(fit.data.slice(4*28)),Array.from(r.slice(4*28)));
 for(let k=1;k<=3;k++){
  const t=fit.data.slice(k*28,(k+1)*28),length=Math.hypot(t[0],t[2]);
  const station=((t[12]-a[0])*(b[0]-a[0])+(t[14]-a[1])*(b[1]-a[1]))/w;
  assert.ok(Math.abs(station-length/2-7.12)<.002);assert.ok(Math.abs(station+length/2-w)<.04);
 }
});
