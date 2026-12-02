'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const app=process.env.PKU_APP_ROOT||path.resolve(__dirname,'..');
const context=vm.createContext({YY:{}});
for(const module of ['math','geometry','visibility','science-two-south-porch','science-building-plaques']){
 vm.runInContext(fs.readFileSync(path.join(app,'src',module+'.js'),'utf8'),context);
}
const Y=context.YY,records=new Map(),supports=[],headTiles=[],endJambs=[];
Y.ScienceTwoSouthPorch.emit({add(key,g,m){
 if(key==='science2-south-plaques')supports.push(m);
}});
Y.ScienceBuildingPlaques.emit({add(key,g,m,color,props){
 if(key==='science1-west-stone-header'){headTiles.push(m);return;}
 if(key==='s15-west-stone-jamb-outer'){endJambs.push({m,props});return;}
 assert.ok(!records.has(key));records.set(key,{g,m,color,props});
}});
function near(a,b,epsilon=.00008){assert.ok(Math.abs(a-b)<epsilon,a+' ≠ '+b);}

test('the 2025 south-entrance picture fixes which pier and which level carries each legend',()=>{
 const evidence=[
  [-1,0,'北京大学天文学系'],[-1,1,'信息科学中心'],
  [1,0,'北京天体物理中心'],[1,1,'电子学院'],
  [1,2,'国家重点实验室'],[1,3,'地球物理学系'],
 ];
 for(const [side,level,title] of evidence){
  const plate=Y.ScienceBuildingPlaques.plates.find(p=>p.side===side&&p.level===level);
  assert.ok(plate.lines.some(row=>row[0]===title));
  assert.ok(!plate.lines.some(row=>row[0]==='电子学系'));
 }
 assert.ok(records.has('science2-plaque-badge-west-third'));
 assert.ok(records.has('science2-plaque-badge-electronics'));
 assert.equal(supports.length,9);
});

test('the two stone end jambs meet the lintel and cover the outside frames of the sidelights',()=>{
 const head=headTiles[2],yaw=-Math.PI/2+Math.atan2(.854,15.411);
 const c=Math.cos(yaw),s=Math.sin(yaw);
 for(const side of [-1,1]){
  const panels=endJambs.filter(({m})=>side*((m[12]-235.604)*c-(m[14]-310.5)*s)>0)
                      .sort((a,b)=>a.m[13]-b.m[13]);
  assert.equal(panels.length,5);
  let previous=.54;
  for(const {m,props} of panels){
   assert.equal(props[1],15);
   near(m[13]-m[5]/2,previous);
   const dx=m[12]-235.604,dz=m[14]-310.5;
   near(side*(dx*c-dz*s)+Math.hypot(m[0],m[2])/2,5.34);
   near(dx*s+dz*c+Math.hypot(m[8],m[10])/2,-.638);
   previous=m[13]+m[5]/2;
  }
  near(previous,head[13]-head[5]/2);
 }
});

test('all south-entrance marks face the viewer and sit inside one of the existing brass supports',()=>{
 for(const [key,{g,m,props}] of records){
  if(!key.startsWith('science2-'))continue;
  assert.equal(props[1],26);
  const support=supports.find(n=>Math.abs(m[12]-n[12])<.03&&Math.abs(m[13]-n[13])<.001);
  assert.ok(support,key);
  const [nx,nz]=[m[8],m[10]],delta=(m[12]-support[12])*nx+(m[14]-support[14])*nz;
  near(delta,Math.hypot(support[8],support[10])/2);assert.ok(nz>.99);
  const halfWidth=Math.hypot(support[0],support[2])/2;
  for(let i=0;i<g.v.length;i+=8){
   assert.ok(Math.abs(g.v[i])<=halfWidth+.0001,key);
   assert.ok(Math.abs(g.v[i+1])<=support[5]/2+.0001,key);
   assert.ok(g.v[i+2]>0&&g.v[i+2]<.008);assert.ok(g.v[i+5]>.999);
  }
 }
});
test('the three brush characters sit on the north face of the red stone pedestal below its bust',()=>{
 const {g,m,props}=records.get('science5-ma-yinchu-pedestal-name');
 const angle=Math.atan2(2.143,43.898),cx=379.875732,cz=375.943939;
 const signedDistance=(m[12]-cx)*Math.sin(angle)+(m[14]-cz)*Math.cos(angle);
 near(signedDistance,-.323);assert.ok(m[10]<-.998);assert.equal(props[1],2);
 const intervals=[0,0,0];
 for(let i=0;i<g.v.length;i+=8){
  const x=g.v[i],elevation=m[13]+g.v[i+1];assert.ok(Math.abs(x)<.32);
  assert.ok(elevation>.83&&elevation<1.1);near(g.v[i+2],0);assert.ok(g.v[i+5]>.999);
  intervals[x<-.12?0:x<.050?1:2]++;
 }
 assert.ok(intervals.every(n=>n>50));
});

test('Science One displays one eight-character bronze name on the inner lintel between the outer columns',()=>{
 assert.equal(Y.ScienceBuildingPlaques.computerScience,'计算机科学技术系');
 const {g,m,props}=records.get('science1-west-department-letters');
 assert.equal(props[1],15);assert.equal(headTiles.length,5);
 assert.ok(m[8]<-.99);near(m[13],3.807);
 const footprint=Math.hypot(m[12]-235.604,m[14]-310.5);
 near(footprint,.638);
 const front=headTiles[2],tileDepth=Math.hypot(front[8],front[10])/2;
 near((m[12]-front[12])*m[8]+(m[14]-front[14])*m[10],tileDepth);
 const letters=new Set(),depths=new Set();
 for(let i=0;i<g.v.length;i+=8){
  const [x,y,z]=g.v.slice(i,i+3);
  assert.ok(Math.abs(x)<2.42&&Math.abs(y)<.232);
  letters.add(Math.round((x+2.10)/.603));depths.add(Math.round(z*1000));
 }
 assert.equal(letters.size,8);assert.deepEqual([...depths].sort((a,b)=>a-b),[0,27]);
});
