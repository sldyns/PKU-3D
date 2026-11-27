'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=process.env.PKU_APP_ROOT||path.resolve(__dirname,'..'),env=vm.createContext({YY:{},Float32Array,atob});
for(const name of ['data','math','geometry','models','footprints','architecture-adapter','architecture-v30','landscape-v42','honghu-marker']){
 vm.runInContext(fs.readFileSync(path.join(root,'src',name+'.js'),'utf8'),env,{filename:name});
}
const Y=env.YY,H=Y.HonghuMarker,parts=new Map();
H.emit({add:(name,mesh,matrix,color,p)=>parts.set(name,{v:mesh.v,matrix,p})});
function triangles(part){
 const out=[];
 for(let i=0;i<part.v.length;i+=24)out.push([0,8,16].map(j=>part.v.slice(i+j,i+j+3)));
 return out;
}
test('The photographed south-facing inscription stays on the stone and the stone clears the south stair',()=>{
 const stone=parts.get('honghu-marker-stone'),ink=parts.get('honghu-marker-inscription');
 assert.deepEqual(Array.from(ink.matrix),Array.from(stone.matrix));
 const ring=H.footprint(),inside=p=>Y.Footprints.inside(p,ring);
 assert(inside(H.point(.69,-1.09)));
 for(const step of H.steps())for(const x of [-.67,-.3,0,.3,.63])assert(!inside(H.point((step.start+step.end)/2,x)));
 const face=triangles(stone).filter(t=>Y.M.cross(Y.M.sub(t[1],t[0]),Y.M.sub(t[2],t[0]))[2]>0);
 const cut=face.flat().filter(([x,y])=>y>=0&&y<.85&&x>-.22&&x<.20);
 assert(cut.some(([,y,z])=>.166-.036*y-z>.019),'chipped lower face is recessed');
 for(const [a,b,c] of triangles(ink)){
  assert(Y.M.cross(Y.M.sub(b,a),Y.M.sub(c,a))[2]>0);
  const centre=a.map((v,i)=>(v+b[i]+c[i])/3);
  const depths=face.flatMap(([p,q,r])=>{
   const ax=q[0]-p[0],ay=q[1]-p[1],bx=r[0]-p[0],by=r[1]-p[1],det=ax*by-ay*bx;
   if(Math.abs(det)<1e-12)return [];
   const x=centre[0]-p[0],y=centre[1]-p[1],u=(x*by-y*bx)/det,v=(ax*y-ay*x)/det;
   return u>=0&&v>=0&&u+v<=1?[p[2]+u*(q[2]-p[2])+v*(r[2]-p[2])]:[];
  });
  const gap=centre[2]-Math.max(...depths);
  assert(gap>.001&&gap<.002,'paint must follow the visible front face');
 }
 assert(ink.p[1]===390&&stone.p[1]===390);
});
test('The lower seven stone treads have uphill landings with continuous centre and side clearance',()=>{
 const mesh=parts.get('honghu-south-stone-treads'),steps=H.steps();
 const vertices=triangles(mesh).flat().map(([x,,z])=>H.point(-z,x)),xs=vertices.map(p=>p[0]),zs=vertices.map(p=>p[1]);
 assert.deepEqual(Array.from(H.stepBounds),[Math.min(...xs),Math.min(...zs),Math.max(...xs),Math.max(...zs)]);
 const tops=triangles(mesh).filter(([a,b,c])=>Y.M.norm(Y.M.cross(Y.M.sub(b,a),Y.M.sub(c,a)))[1]>.999);
 assert.equal(steps.length,7);assert.equal(mesh.p[1],390);
 for(const [i,step] of steps.entries()){
  const faces=tops.filter(t=>t.every(([x,y])=>Math.abs(y-step.height-.018*x)<1e-6));
  assert.equal(faces.length,[12,10,11,6,6,6,6][i]);
  for(const x of [-.46,0,.46])for(const f of [.1,.5,.9]){
   const q=[x,-(step.start+(step.end-step.start)*f)];
   assert(faces.some(t=>{const ring=t.map(p=>[p[0],p[2]]);return Y.Footprints.insideRing(q,ring.concat([ring[0]]));}));
  }
  if(i){assert.equal(step.start,steps[i-1].end);assert(step.height-steps[i-1].height<.25);}
 }
});

test('the near treads have individual arrises and the third toe has a sheltered break over two small stones',()=>{
 const mesh=parts.get('honghu-south-stone-treads'),steps=H.steps(),t=triangles(mesh);
 const ids=t.map((_,i)=>mesh.v[i*24+7]);
 for(let i=0;i<t.length;i++){
  const start=i*24,tag=ids[i];
  assert([0,1,2].includes(tag));
  for(const j of [0,8,16]){assert.equal(mesh.v[start+j+6],-11);assert.equal(mesh.v[start+j+7],tag);}
  assert(Math.hypot(...Y.M.cross(Y.M.sub(t[i][1],t[i][0]),Y.M.sub(t[i][2],t[i][0])))>1e-10);
 }
 const fronts=steps.slice(0,3).map(step=>{
  const pts=t.flat().filter(([x,y,z])=>Math.abs(y-step.height-.018*x)<1e-8&&-z-step.start<.12);
  return pts.filter(([x])=>x>-.50&&x<.50).map(p=>-p[2]-step.start);
 });
 for(const [i,z] of fronts.entries())assert(Math.max(...z)-Math.min(...z)>(i===1?.004:.010),'the second nose is squarer than its neighbours');
 const pockets=t.filter((v,i)=>ids[i]===1&&v.every(([x,y,z])=>x<-.25&&-z>1.50&&y>steps[1].height-.02));
 assert(pockets.some(([a,b,c])=>Y.M.norm(Y.M.cross(Y.M.sub(b,a),Y.M.sub(c,a)))[1]<-.25),'fracture should turn downward under the left toe');
 const seams=t.filter((v,i)=>ids[i]===2).flat();
 for(const [x,y] of seams)assert(y-steps[1].height-.018*x<.013,'dark seam stays within thirteen millimetres of its bed');
 const low=t.filter(v=>v.every(([x,y,z])=>-z>1.44&&-z<1.54&&y<steps[1].height+.064&&x<.05)).flat();
 for(const [min,max] of [[-.52,-.43],[-.38,.04]])assert(low.some(([x,y])=>x>min&&x<max&&y-steps[1].height-.018*x>.02));
});
