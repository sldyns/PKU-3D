'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),compile=require('../tools/qiu-stair-guides.cjs');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),Y={};
vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../src/qiu-north-steps.js'),'utf8'),{YY:Y});
const point=Y.QiuNorthSteps.point,origin=point(0,0),forward=point(0,1).map((v,i)=>v-origin[i]);
const station=p=>(p[0]-origin[0])*forward[0]+(p[1]-origin[1])*forward[1];
const plaza=[426.601,436.388],landing=[427.694,454.72],last=[427.754,455.674],door=[428.565,469.309];
const way='way/1157605799';
const edge=(id,source,a,b)=>({id,source,points:[a,b]});
const graph={edges:[edge(1361,way,plaza,landing),edge(1362,way,last,landing),edge(1363,way,last,door),
 edge(1365,'way/1157605801',[283.199,424.873],[287.640,424.651])]};
function vertex(s,u,h){const [x,z]=point(u,s);return [x,h,z];}
function tread(s,e,h){
 const a=vertex(s,-22,h),b=vertex(e,-22,h),c=vertex(e,22,h),d=vertex(s,22,h);
 return [[a,b,c],[a,c,d]];
}
const treads=[...tread(-.01,.41,5),...tread(.39,.81,5.16),...tread(.79,15,5.32)];
const ground=(x,z)=>4.8+.015*station([x,z]);
function raw(id){
 const e=graph.edges.find(e=>e.id===id),[a,b]=e.points,dx=b[0]-a[0],dz=b[1]-a[1],len=Math.hypot(dx,dz);
 const corner=(p,t)=>{const x=p[0]-t*dz/len,z=p[1]+t*dx/len;return [x,ground(x,z)+.2,z,0,1,0,0,0];};
 const l=corner(a,.9),r=corner(a,-.9),s=corner(b,.9),t=corner(b,-.9);return [...l,...s,...t,...l,...t,...r];
}
function surface(points,x,z){
 let best=null;
 for(let i=0;i<points.length;i+=9){
  const [ax,ay,az,bx,by,bz,cx,cy,cz]=points.slice(i,i+9),ux=bx-ax,uz=bz-az,vx=cx-ax,vz=cz-az,det=ux*vz-uz*vx;
  assert.ok(det<0,'upward face');
  const u=((x-ax)*vz-(z-az)*vx)/det,v=(ux*(z-az)-uz*(x-ax))/det;
  if(u>=-1e-8&&v>=-1e-8&&u+v<=1+1e-8)best=Math.max(best??-Infinity,ay+(by-ay)*u+(cy-ay)*v);
 }
 return best;
}
test('Qiu guides keep the graded plaza and follow the upper surface of each registered nosing',()=>{
 const guides=compile(graph,treads,raw,point);assert.deepEqual(Object.keys(guides),['1361','1362']);
 for(const id of [1361,1362]){
  const mesh=guides[id],[a,b]=graph.edges.find(e=>e.id===id).points,dx=b[0]-a[0],dz=b[1]-a[1],len=Math.hypot(dx,dz);
  for(const side of [-.89,0,.89])for(let i=1;i<140;i++){
   const x=a[0]+dx*i/140-side*dz/len,z=a[1]+dz*i/140+side*dx/len,q=station([x,z]);
   const expected=q<-.01?ground(x,z):q<.39?5:q<.79?5.16:5.32;
   assert.ok(Math.abs(surface(mesh,x,z)-expected)<1e-6,`edge ${id} at ${q}`);
  }
  assert.equal(surface(mesh,(a[0]+b[0])/2-dz/len,(a[1]+b[1])/2+dx/len),null);
 }
 // Both trapezoids use the same miter at the routing node, even when the
 // way's second ordered pair points backwards.
 const a=new Set(guides[1361].reduce((pts,n,i,p)=>i%3?pts:pts.concat([p.slice(i,i+3).join()]),[]));
 const shared=new Set();for(let i=0;i<guides[1362].length;i+=3){const id=guides[1362].slice(i,i+3).join();if(a.has(id))shared.add(id);}
 assert.equal(shared.size,2);
});
test('the closed continuation and unrelated multilayer court receive no guide',()=>{
 assert.deepEqual(compile({edges:graph.edges.slice(2)},[],()=>{throw Error('unexpected');},point),{});
 assert.throws(()=>compile(graph,[],raw,point),/Missing north stair support/);
});
