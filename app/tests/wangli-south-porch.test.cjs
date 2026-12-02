'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=process.env.PKU_APP_ROOT||path.resolve(__dirname,'..');
const env=vm.createContext({YY:{},Float32Array});
for(const name of ['math','geometry','wangli-south-porch']){
 const file=path.join(root,'src',name+'.js');vm.runInContext(fs.readFileSync(file,'utf8'),env,{filename:file});
}
const Y=env.YY,porch=Y.WangLiSouthPorch,parts=new Map();
porch.emit({add(key,g,m,colour,meta){assert.equal(meta[1],260);parts.set(key.slice('wangli60-'.length),g.v);}});
function ray(v,start,dir){
 let best=Infinity;
 for(let i=0;i<v.length;i+=24){
  const a=v.slice(i,i+3),b=v.slice(i+8,i+11),c=v.slice(i+16,i+19);
  const side=Y.M.sub(b,a),other=Y.M.sub(c,a),p=Y.M.cross(dir,other),det=Y.M.dot(side,p);
  if(Math.abs(det)<1e-9)continue;
  const s=Y.M.sub(start,a),u=Y.M.dot(s,p)/det,q=Y.M.cross(s,side),w=Y.M.dot(dir,q)/det,t=Y.M.dot(other,q)/det;
  if(u>=-1e-7&&w>=-1e-7&&u+w<=1+1e-7&&t>=0)best=Math.min(best,t);
 }
 return best;
}
test('only the registered No.60 west wall is removed from the shared box stream',()=>{
 const rows=new Float32Array(3*28),bounds=Float32Array.from({length:15},(_,n)=>n),g={v:[]};
 for(let n=0;n<3;n++){const i=n*28;rows[i+12]=-85.3595;rows[i+14]=393.8548;rows[i+5]=2.400535;rows[i+20]=18;rows[i+21]=260;}
 rows[21]=261;rows[68]+=.35;
 const result=porch.fit('v30-box',rows,bounds,g);
 assert.equal(result.count,2);assert.equal(result.geometry,g);
 assert.deepEqual([...result.data],[...rows.slice(0,28),...rows.slice(56)]);
 assert.deepEqual([...result.spatial],[0,1,2,3,4,10,11,12,13,14]);
 assert.equal(porch.fit('v30-box',result.data,result.spatial,g),null);
});
test('west return looks through at eye height, east brick encloses a genuine recessed glazed opening',()=>{
 const west=parts.get('west-return'),ring=parts.get('west-arch-ring'),east=parts.get('east-infill');
 const side=(v,z,y)=>ray(v,[-6,y,z],[1,0,0]);
 for(const z of [3.87,4.13,4.49]){
  assert.equal(side(west,z,1.53),Infinity);assert.equal(side(ring,z,1.53),Infinity);
 }
 for(const [z,h] of [[3.20,1.45],[4.75,2.65],[4.12,2.70]])assert(side(west,z,h)<1);
 const south=(v,x,h)=>ray(v,[x,h,6],[0,0,-1]);
 for(const [x,h] of [[3.04,1.42],[3.76,1.88]]){
  assert.equal(south(east,x,h),Infinity);assert(south(parts.get('glass'),x,h)>.88&&south(parts.get('glass'),x,h)<1.0);
 }
 assert(south(east,3.04,.9)<.80);assert(south(east,2.26,1.75)<.80);
 assert(south(parts.get('imposts-and-sill'),3.04,1.13)<.70);
 for(const x of [-3.3,-.85,0,.85])for(const v of parts.values())assert.equal(south(v,x,1.5),Infinity);
});
