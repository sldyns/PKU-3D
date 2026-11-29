const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm');
const fs=require('node:fs'),path=require('node:path');
const c={YY:{Builder:function(){},Landscape42:{elevation:()=>-.21}}};
for(const f of ['math','geometry','trees-v46','west-path-broadleaf'])
 vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../src',f+'.js'),'utf8'),c);
const Y=c.YY,owner=850242,tree={id:owner,point:[-133,-189],height:17,type:'spreading'},keys=['wood','shade','light'];
const saved=new Map();
Y.WestPathBroadleaf.emit({add(k,g,m,col,meta){saved.set(k,{g,m,col,meta});}},[tree,{id:800434,height:11.328853183468999}]);
const source=Y.Trees46.geometry('spreading',4);
function levels(g){return [g,...g.qualityLods];}
function range(v,start,end,axis){
 let min=Infinity,max=-Infinity;
 for(let i=start+axis;i<end;i+=8){min=Math.min(min,v[i]);max=Math.max(max,v[i]);}
 return [min,max];
}
test('only the existing western bend tree leaves its three original streams',()=>{
 const data=new Float32Array(3*28),spatial=Float32Array.from({length:15},(_,i)=>i+.5);
 [800434,owner,850237].forEach((id,i)=>{data.fill(i+1,i*28,(i+1)*28);data[i*28+21]=id;});
 for(const part of keys){
  const key='tree46-spreading-4-'+part,fit=Y.WestPathBroadleaf.fit(key,data,spatial);
  assert.equal(fit.count,2);
  assert.deepEqual(Array.from(fit.data),[...data.slice(0,28),...data.slice(56)]);
  assert.deepEqual(Array.from(fit.spatial),[...spatial.slice(0,5),...spatial.slice(10)]);
  assert.equal(Y.WestPathBroadleaf.fit(key,fit.data,fit.spatial),null);
 }
 assert.equal(Y.WestPathBroadleaf.fit('tree46-spreading-0-wood',data,spatial),null);
});
test('matched old root, trunk collision footprint, material, wind and tree hierarchy survive at all three grades',()=>{
 assert.equal(saved.size,3);
 const height=17,yaw=Y.M.rng(Y.Trees46.seedOf(800434))()*Math.PI*2;
 const base=11.328853183468999,expected=Y.M.transform([-133,-.21,-189],[base,base,base],yaw);
 for(let i=0;i<12;i++)expected[i]*=height/base;
 for(const part of keys){
  const rec=saved.get('tree46-spreading-6-'+part);
  assert.deepEqual(Array.from(rec.m),Array.from(expected));
  assert.deepEqual(Array.from(rec.meta),[part==='wood'?6:45,owner,part==='wood'?0:1,0]);
  assert.equal(rec.g.qualityRole,'tree');
  assert.equal(levels(rec.g).length,3);
  for(let l=0;l<3;l++){
   const old=levels(source[part])[l].v,now=levels(rec.g)[l].v;
   assert.equal(now.length%24,0);
   const oldRange=range(old,0,old.length,1),newRange=range(now,0,now.length,1);
   if(part!=='wood'){
    assert.equal(now.length,old.length);
    assert.equal(newRange[1],oldRange[1]);
    assert((oldRange[0]-newRange[0])*height>1.6);
    const wood=levels(saved.get('tree46-spreading-6-wood').g)[l].v;
    const extra=wood.slice(levels(source.wood)[l].v.length);
    let attached=0;
    for(let i=0;i<now.length;i+=48){
     const c=[0,1,2].map(k=>(now[i+k]+now[i+16+k])*.5);
     if(c[1]>.31)continue;
     let d=Infinity;
     for(let j=0;j<extra.length;j+=8)d=Math.min(d,Math.hypot(c[0]-extra[j],c[1]-extra[j+1],c[2]-extra[j+2]));
     assert(d*height<.65);attached++;
    }
    assert.equal(attached,(part==='light'?[15,9,6]:[9,6,3])[l]);
   }else{
    assert(now.length>old.length&&now.length-old.length<=165*24);
    // Complete lower trunk and all native buttresses remain at the original coordinates.
    for(let i=0;i<old.length;i+=8)if(old[i+1]<=.065)
     for(let k=0;k<8;k++)assert.equal(now[i+k],old[i+k]);
    const side=[8,6,4][l],trunk=l===0?10:side;
    const first=(5*(3*trunk-2)*3+5*(3*side-2)*3)*8;
    const fork=Array.from({length:side},(_,i)=>now[first+6*i*8+1]);
    const mainFork=fork.reduce((a,b)=>a+b,0)/side*height;
    assert(mainFork>4.8&&mainFork<5.1,'height of the main crotch '+mainFork);
    const lowArm=range(now,old.length,now.length,1);
    assert(lowArm[0]*height>2.05&&lowArm[1]*height<5.4);
   }
   for(let i=0;i<old.length;i+=8){
    assert.equal(now[i+6],old[i+6]);assert.equal(now[i+7],old[i+7]);
    assert(Math.abs(Math.hypot(now[i+3],now[i+4],now[i+5])-1)<.005);
   }
  }
 }
});
