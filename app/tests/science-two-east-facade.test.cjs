const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const scope=vm.createContext({YY:{},Float32Array});
for(const name of ['math','geometry','visibility','science-two-east-passage','science-two-east-inscription','science-two-east-facade'])
 vm.runInContext(fs.readFileSync(path.join(__dirname,'../src',name+'.js'),'utf8'),scope);
const Y=scope.YY,P=Y.ScienceTwoEastPassage,F=Y.ScienceTwoEastFacade;
const yaw=Math.atan2(.048203398,.998837535),cube=Y.Geo.box();
function row(u,v,y,w,h,d,id=26,angle=0){
 const [x,z]=P.point(u,v);return [...Y.M.transform([x,y,z],[w,h,d],yaw+angle),1,.98,.94,1,24,id,0,.5,0,0,1,1];
}
function fit(key,records){
 const data=Float32Array.from(records.flat()),spatial=Y.Visibility.prepare(data,cube);
 return {orig:data,bounds:spatial,after:F.fit(key,data,spatial,cube)};
}
function contains(data,u,v,y){
 const [x,z]=P.point(u,v);
 for(let i=0;i<data.length;i+=28){
  if(data[i+21]!==26)continue;
  const q=Y.M.apply(Y.M.inverse(data.subarray(i,i+16)),[x,y,z,1]);
  if(q.slice(0,3).every(t=>Math.abs(t)<.49999))return true;
 }
 return false;
}
const parts=new Map();
for(const model of [F,Y.ScienceTwoEastInscription])model.emit({add(key,g,m,col,meta){
 assert.equal(meta[1],26);
 const verts=[];
 for(let i=0;i<g.v.length;i+=8){
  const [x,y,z]=Y.M.apply(m,[...g.v.slice(i,i+3),1]);const [u,v]=P.local(x,z);verts.push([u,v,y]);
 }
 assert.ok(verts.flat().every(Number.isFinite));parts.set(key.replace('science2-east-elevation-',''),verts);
}});
test('the original solid retracts to reveal the photo plane, leaving the west and the northern return intact',()=>{
 const other=row(.15,-33.045,11.25,15.4,22.2,55.15,25);
 const eastWing=row(.15,-33.045,11.25,15.4,22.2,55.15);
 const r=fit('v19-pale-tile-body',[other,eastWing]);
 assert.deepEqual(r.after.data.subarray(0,28),r.orig.subarray(0,28));
 assert.deepEqual(r.after.spatial,Y.Visibility.prepare(r.after.data,cube));
 for(const h of [1.5,6,11,19,22]){
  assert.ok(!contains(r.after.data,-3,-31,h));assert.ok(contains(r.after.data,3,-31,h));
 }
 for(const [u,v,h] of [[-7,-46,2],[-4,-46,11],[-1,-55,15]])assert.ok(contains(r.after.data,u,v,h));
 for(const [u,v,h] of [[-7,-46,11],[-4,-46,15],[-1,-55,18]])assert.ok(!contains(r.after.data,u,v,h));
 const west=row(17.84,2.9,1.25,.56,.75,.40);
 assert.equal(fit('v19-ac-body',[west]).after,null);
});
test('southern sash, eave and metal tile seams move as a unit while ground-floor passage and south door stay in place',()=>{
 const southSash=row(9,7.495,6.41,3.6,2.04,.09);
 const sash=fit('v19-facade-glass',[southSash]).after.data;
 assert.ok(Math.abs(sash[13]-10.41)<.0001);assert.ok(Math.abs(P.local(sash[12],sash[14])[1]-5.145)<.0001);
 assert.deepEqual([...sash.slice(0,12)],[...Float32Array.from(southSash.slice(0,12))]);
 const fascia=fit('science2-step-fascia',[row(8.8,7.50,7.95,17.9,.28,.24)]).after.data;
 assert.ok(Math.abs(fascia[13]-11.95)<.0001);
 const beam=row(9,7.52,8.115,.025,.72,.025);
 assert.ok(Math.abs(fit('cyl8_1',[beam]).after.data[13]-12.115)<.0001);
 assert.equal(F.handles('science2-entry299-leaf-glass'),false);
 for(const name of ['floor','walls','soffit','piers','vents','plaques'])assert.equal(F.handles('science2-east-passage-'+name),false);
 assert.equal(fit('v19-facade-glass',[row(-.06,3.1,5.57,7.79,2.02,.09,26,Math.PI/2)]).after.count,0);
});
test('six recessed ground-floor bays and seven rows fit the through-passage, stepped tile ends and gallery',()=>{
 const glass=parts.get('shop'),east=parts.get('base');
 assert.equal(glass.length,6*5*6);
 assert.ok(glass.every(([u,v,y])=>Math.abs(u-.23)<1e-4&&v< -3.86&&v>F.northReturn&&y>=.279&&y<=3.161));
 assert.ok(east.filter(([u,v,y])=>y<3.19&&Math.abs(v)<3.05).length===0);
 const glassHeights=[...new Set(['pane0','pane1','pane2'].flatMap(n=>parts.get(n))
  .filter(([u])=>Math.abs(u-(F.front+.22))<1e-5).map(p=>p[2].toFixed(2)))];
 for(const lo of [4.84,8.48,12.08,15.68,19.28])assert.ok(glassHeights.includes(lo.toFixed(2)));
 assert.ok(parts.get('gallery').some(([u,,y])=>Math.abs(u-.84)<1e-5&&Math.abs(y-25.83)<1e-4));
 assert.ok(parts.get('wall').some(([u,,y])=>u>6.34&&Math.abs(y-F.ceiling)<1e-5));
 const letters=parts.get('science2-east-yifu-letters');
 for(const {v,y} of F.signs){
  const band=letters.filter(q=>Math.abs(q[2]-y)<1.05);
  assert.ok(band.length>20);assert.ok(band.every(q=>Math.abs(q[1]-v)<1.1&&q[0]<F.front+.001&&q[0]>F.front-.078));
 }
});
