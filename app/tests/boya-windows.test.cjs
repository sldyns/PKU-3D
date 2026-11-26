const {test}=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const c=vm.createContext({YY:{},Float32Array,Map,Set});
for(const n of ['math','geometry','visibility','boya-windows','site-fabric'])
 vm.runInContext(fs.readFileSync(path.join(__dirname,'../src',n+'.js'),'utf8'),c);
const Y=c.YY,mesh=Y.Geo.box();
function row(n,panel){
 const r=new Float32Array(28),a=n*Math.PI/4;
 r.set(Y.M.transform([152+4*Math.sin(a),panel?4.72:3.51,-71+4*Math.cos(a)],[1.75,panel?2.66:3.22,.04],a));
 r.set(Y.M.color(panel?'#aaa390':'#454d44'),16);r[19]=1;r[20]=panel?24:20;r[21]=96;r[23]=panel?.62:.64;return r;
}
const rows=new Float32Array(Array.from({length:8},(_,n)=>Array.from(row(n,n%2===1))).flat());
test('four oblique windows retain their sill, picking identity and deep glazing; the alternating doors remain byte-identical',()=>{
 const before=rows.slice(),other=rows.slice(0,28),s=Y.Visibility.prepare(rows,mesh);
 assert.equal(Y.BoyaWindows.fit(other,mesh,null,null),null);
 const q=Y.SiteFabric.fitCourtyard('v30-box',rows,mesh);
 assert.deepEqual(before,rows);assert.equal(q.count,8);assert.deepEqual(q.spatial,Y.Visibility.prepare(q.data,mesh));
 const instances=[];
 Y.BoyaWindows.emit({add(key,g,m,color,meta){instances.push({key,g,m,meta});}},rows);
 assert.equal(instances.length,4);
 for(let n=0;n<8;n++){
  const i=n*28,src=rows.subarray(i,i+28),dst=q.data.subarray(i,i+28);
  if(n%2===0){assert.deepEqual(src,dst);assert.deepEqual(q.spatial.subarray(n*5,n*5+5),s.subarray(n*5,n*5+5));continue;}
  const {key,g,m,meta}=instances[(n-1)/2];assert.equal(key,'boya-first-storey-lattice');assert.equal(g,instances[0].g);assert.equal(meta[1],96);
  assert.ok(Math.abs(m[13]-1.39/2-(src[13]-src[5]/2))<1e-5);
  assert.ok(Math.abs(dst[13]-m[13])<1e-5);assert.deepEqual(Array.from(dst.slice(19)),Array.from(src.slice(19)));
  assert.ok(Math.abs(Math.hypot(m[0],m[2])-1)<1e-6);assert.ok(Math.abs(Math.hypot(dst[8],dst[10])-.02)<1e-6);
 }
});
test('six by five unobstructed pane centres, recessed reveals and a wider meeting stile',()=>{
 let mesh;Y.BoyaWindows.emit({add(k,g){mesh=g;}},rows);
 const v=mesh.v,front=[];
 for(let i=0;i<v.length;i+=24){
  const t=[0,8,16].map(j=>[v[i+j],v[i+j+1],v[i+j+2]]);
  if(t.every(p=>Math.abs(p[2]-t[0][2])<1e-7))front.push(t);
 }
 const at=(x,y)=>front.filter(t=>{
  const cross=(p,q)=>(q[0]-p[0])*(y-p[1])-(q[1]-p[1])*(x-p[0]);
  const e=t.map((p,i)=>cross(p,t[(i+1)%3]));return Math.min(...e)>=-1e-8||Math.max(...e)<=1e-8;
 }).map(t=>t[0][2]);
 const w=1.55-.19,h=1.39-.20;
 for(let i=0;i<6;i++)for(let j=0;j<5;j++)
  assert.deepEqual(at(-w/2+w*(i+.5)/6,-h/2+h*(j+.5)/5),[]);
 assert.ok(at(.024,.11).includes(.060));assert.ok(at(w/6,.11).includes(.043));
 assert.ok(at(.13,h*.1).includes(.030));assert.ok(at(.76,0).includes(.145));
});
