const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const context=vm.createContext({YY:{}}),src=path.join(__dirname,'../src');
for(const name of ['math','geometry','stanford-north-room-plates']){
 const file=path.join(src,name+'.js');
 vm.runInContext(fs.readFileSync(file,'utf8'),context);
}
const pieces=[];
context.YY.StanfordNorthRoomPlates.emit({add:(key,g,pose,color,props)=>pieces.push({key,pose,color,props})});
const close=(x,y,tol=.001)=>assert.ok(Math.abs(x-y)<tol,`${x} expected ${y}`);
const wings=[
 {id:369,x:-67.063,z:-501.7596,tx:.990593,tz:-.136843,front:2.50325,center:-.765225,opening:1.06},
 {id:371,x:-39.5674,z:-505.6895,tx:.989004,tz:-.147889,front:2.45373,center:.802725,opening:1.11}
];
for(const {id,x,z,tx,tz,front,center,opening} of wings){
 test(`room plate ${id} is on solid masonry between its door and adjacent window`,()=>{
  const own=pieces.filter(p=>p.props[1]===id),plates=own.filter(p=>p.key.endsWith('room-plate'));
  assert.equal(plates.length,2);assert.deepEqual(plates.map(p=>p.color),['#9f7c54','#deddd7']);
  for(const {pose:m} of plates){
   const u=tx*(m[12]-x)+tz*(m[14]-z),d=-tz*(m[12]-x)+tx*(m[14]-z);
   close(u,center);assert.ok(Math.abs(u)>(opening+.15)/2);
   const thickness=Math.hypot(m[8],m[10]);assert.ok(d-thickness/2>=front-.0001&&d+thickness/2<front+.020);
   assert.ok(Math.abs(m[8]/thickness+tz)<.0001&&Math.abs(m[10]/thickness-tx)<.0001);
  }
  assert.equal(plates[1].props[0],29);
  const casing=plates[0].pose,insert=plates[1].pose;
  close(casing[13]-.622,1.43);close(casing[5],.27);assert.ok(insert[13]+insert[5]/2<casing[13]+casing[5]/2-.07);
  const slab=own.find(p=>p.key.endsWith('door')).pose;
  close(tx*(slab[12]-x)+tz*(slab[14]-z),2*center);
  close(slab[13]-slab[5]/2,.622);close(slab[13]+slab[5]/2,1.445);
 });
}
