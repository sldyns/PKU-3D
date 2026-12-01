'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const app=path.resolve(__dirname,'..'),Y={CAMPUS:require('../data/campus.json')},ctx=vm.createContext({YY:Y,Float32Array});
for(const name of ['math','geometry','zhihua-west-paving','campus-terrain'])
 vm.runInContext(fs.readFileSync(path.join(app,'src',name+'.js'),'utf8'),ctx,{filename:name});
const P=Y.ZhihuaWestPaving,T=Y.CampusTerrain;T.configure(require('../data/campus-relief.json'));
const feature=id=>Y.CAMPUS.features.find(f=>f.properties.pickId===id);
let v;P.emit({add(key,g,m,col,meta){assert.equal(key,P.key);assert.equal(meta[1],187);v=T.warp(key,g).v;}});
const road=feature(31),rv=T.warp('roads-pond-ground-cut-5',Y.Geo.ribbon(road.geometry.coordinates,road.properties.width,.12)).v;
function top(mesh,[x,z]){
 let best=null;
 for(let i=0;i<mesh.length;i+=24){
  const a=j=>[mesh[i+j],mesh[i+j+1],mesh[i+j+2]],p=a(0),b=a(8),c=a(16);
  const bx=b[0]-p[0],bz=b[2]-p[2],cx=c[0]-p[0],cz=c[2]-p[2],det=bx*cz-bz*cx;
  if(det>=-1e-8)continue;
  const u=((x-p[0])*cz-(z-p[2])*cx)/det,w=((z-p[2])*bx-(x-p[0])*bz)/det;
  if(u>=-1e-5&&w>=-1e-5&&u+w<=1.00001)best=Math.max(best??-Infinity,p[1]+u*(b[1]-p[1])+w*(c[1]-p[1]));
 }
 return best;
}
test('West forecourt meets both flights and the planting wall at their original datum',()=>{
 const anchor=T.objectHeight(187,130,382);assert.equal(anchor,4.43);
 for(const u of [-14.7,-12.6,-8.75,-4.9,0,4.9,8.75,12.6,14.7]){
  assert.equal(top(v,P.world(u,6.35)),null);
  assert.ok(Math.abs(top(v,P.world(u,6.366))-anchor)<.0001);
 }
 // Both January orthophoto verge edges and the undetermined square stay clear.
 for(const [x,z] of [...feature(422).geometry.coordinates[0],feature(422).properties.centre])assert.equal(top(v,[x,z]),null);
 for(const u of [-17,17])assert.equal(top(v,P.world(u,12)),null);
 assert.equal(top(v,P.world(0,20)),null);
});
test('Each entrance connects to the mapped east curb with matching TIN triangles',()=>{
 for(const u of [-13,-10,8,12]){
  let left=19.2,right=28;
  for(let i=0;i<28;i++){const mid=(left+right)/2;if(top(rv,P.world(u,mid))===null)left=mid;else right=mid;}
  assert.ok(right>22&&right<26);
  const inside=top(v,P.world(u,left-.001)),outside=top(rv,P.world(u,right+.001));
  assert.ok(Number.isFinite(inside)&&Number.isFinite(outside));assert.ok(Math.abs(inside-outside)<.0001);
  assert.equal(top(v,P.world(u,right+.005)),null);
  let previous=inside;
  for(let d=left-.03;d>=6.37;d-=.1){const y=top(v,P.world(u,d));assert.ok(Number.isFinite(y));assert.ok(Math.abs(previous-y)<.01);previous=y;}
 }
});
test('Both ground skins open only under the recessed stone bedding',()=>{
 const g=new Y.Geo.Geometry(),a=[101,.02,361],b=[101,.02,402],c=[134,.02,402],d=[134,.02,361];g.quad(a,b,c,d);
 for(const key of ['campus-land-pond-ground-cut-2','geographic-basemap-pond-ground-cut-1']){
  const surface=T.warp(key,g).v;
  for(const u of [-12.5,0,12.5])assert.equal(top(surface,P.world(u,7)),null);
  for(const u of [-16,16])assert.ok(Number.isFinite(top(surface,P.world(u,7))));
  assert.ok(Number.isFinite(top(surface,feature(422).properties.centre)));
 }
});
test('The local recess preserves finished TIN faces near library tree 810500',()=>{
 const contours=require('../data/terrain-ground-faces.json');
 function atTree(mesh){
  const result=[];
  for(let i=0;i<mesh.length;i+=24){
   const xs=[mesh[i],mesh[i+8],mesh[i+16]],zs=[mesh[i+2],mesh[i+10],mesh[i+18]];
   if(Math.min(...xs)>106.845||Math.max(...xs)<102.845||Math.min(...zs)>172.499||Math.max(...zs)<168.499)continue;
   result.push(...mesh.subarray(i,i+24));
  }
  return result;
 }
 for(const key of ['campus-land-pond-ground-cut-2','geographic-basemap-pond-ground-cut-1']){
  // These two source triangles reach both the tree and the forecourt.
  const source=contours[key],index=(key.startsWith('campus-land')?1080:812)*3;
  const g=new Y.Geo.Geometry();g.tri(...source.triangles.slice(index,index+3).map(id=>[source.points[id*2],source.y,source.points[id*2+1]]));
  const corrected=atTree(T.warp(key,g).v);
  let original;delete Y.ZhihuaWestPaving;
  try{original=atTree(T.warp(key,g).v);}finally{Y.ZhihuaWestPaving=P;}
  assert.ok(original.length);assert.deepEqual(corrected,original);
 }
});
test('A walker stands on the published stone under both entrances even below the former ground',()=>{
 for(const name of ['footprints','walk-network'])vm.runInContext(fs.readFileSync(path.join(app,'src',name+'.js'),'utf8'),ctx,{filename:name});
 const viewer=fs.readFileSync(path.join(app,'src/app-v29.js'),'utf8');
 vm.runInContext(viewer.slice(0,viewer.indexOf('/* Time-based orbit transitions')),ctx);
 const floors=[];
 for(let i=0;i<v.length;i+=24){
  if(v[i+4]<.9)continue;
  for(let j=i;j<i+24;j+=8)floors.push(v[j],v[j+1],v[j+2]);
 }
 // A buried support outside the excavated edge must still yield to the ground.
 const verge=P.world(-15,8),[x,z]=verge;
 floors.push(x-.2,4,z-.2,x-.2,4,z+.2,x+.2,4,z+.2,x-.2,4,z-.2,x+.2,4,z+.2,x+.2,4,z-.2);
 floors.crossingEnd=0;T.registerDecks(floors);
 const walker=Y.WalkNetwork.createWalker(Y.CAMPUS,{network:{nodes:[],edges:[]}});
 for(const p of [[123.92299,374.10163],[124.66123,390.28481]]){
  const stone=top(v,p);assert.ok(stone<T.walkHeight(...p)-.04);
  walker.position=p;assert.ok(Math.abs(walker.supportFloor()-stone)<.000002);
 }
 assert.ok(Math.abs(walker.surface(...verge)-T.walkHeight(...verge)-.02)<.00001);
});
