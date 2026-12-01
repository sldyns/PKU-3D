const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const app = process.env.PKU_APP_ROOT || path.resolve(__dirname, '..');
const context = vm.createContext({YY:{}, Float32Array});
for (const name of ['math','geometry','footprints','yannan-door-plaques']) {
  const filename = path.join(app,'src',name+'.js');
  vm.runInContext(fs.readFileSync(filename,'utf8'),context,{filename});
}
const plaques = context.YY.YannanDoorPlaques;
const groups = new Map();
plaques.emit({add(key,mesh,matrix,colour,meta) {
  const vertices=[];
  for (let i=0; i<mesh.v.length; i+=8) vertices.push(mesh.v.slice(i,i+6));
  groups.set(key.replace('yannan-door-plaques-',''),{vertices,meta,matrix});
}});

test('No. 51 uses the two rear-pier faces for the offices and the outer pier for the address', () => {
  const writing=groups.get('258-ink').vertices;
  const address=groups.get('258-white').vertices;
  const centres=[-1.593,-1.389,1.388];
  for(const x of centres){
    const line=writing.filter(p=>Math.abs(p[0]-x)<.095);
    assert.ok(line.length>120);
    assert.ok(Math.min(...line.map(p=>p[1]))>.65);
    assert.ok(Math.max(...line.map(p=>p[1]))<2.75);
  }
  for(const p of writing){
    assert.ok(centres.some(x=>Math.abs(p[0]-x)<.095),'ink stays on one physical board');
    assert.ok(Math.abs(p[2]-.3465)<.00001 && p[5]>.999);
  }
  assert.ok(address.every(p=>p[0]>1.28&&p[0]<1.70&&Math.abs(p[2]-2.0255)<.00001&&p[5]>.999));
  const panel=groups.get('258-wood').vertices;
  assert.ok(panel.some(p=>Math.abs(p[2]-.33)<.00001),'timber backs contact the rear brick piers');
});

test('No. 57 calligraphy is carried by the lintel and the new address stays on the right gate pier', () => {
  const front=groups.get('5-green'),oak=groups.get('5-oak').vertices;
  assert.ok(front.vertices.length>600);
  assert.ok(front.vertices.every(p=>Math.abs(p[0])<.825&&p[1]>2.907&&p[1]<3.305&&
    Math.abs(p[2]-.0305)<.00001&&p[5]>.999));
  assert.ok(oak.some(p=>p[2]===0));
  assert.ok(Math.abs(front.matrix[14]-470.818)<.00005);
  assert.ok(groups.get('5-white').vertices.every(p=>p[0]>.912&&p[0]<1.216&&p[1]>1.94&&p[1]<2.16));
});

test('only the photographed faces are replaced, including after terrain grading', () => {
  const poses=[
    [5,-60.2164,470.999],[5,-59.152,470.870],[5,-41.819,470.689],
    [258,-114.660,342.872],[259,-80.441,341.727],[804,-144.863,446.074],
  ];
  const data=new Float32Array(poses.length*28),spatial=new Float32Array(poses.length*5);
  poses.forEach(([owner,x,z],i)=>{
    const row=data.subarray(i*28,i*28+28);
    row[12]=x;row[13]=8.55;row[14]=z;row[20]=8;row[21]=owner;
    spatial.fill(i,i*5,i*5+5);
  });
  const geometry={};
  const result=plaques.fit('v30-plane',data,spatial,geometry);
  assert.equal(result.geometry,geometry);
  assert.equal(result.count,3);
  assert.deepEqual([result.spatial[0],result.spatial[5],result.spatial[10]],[2,4,5]);
  assert.equal(plaques.fit('v30-plane',result.data,result.spatial,geometry),null);
  const box=new Float32Array(28);
  box[0]=2.1491;box[5]=.39;box[10]=.0906;box[12]=-60.2164;box[13]=8.54;
  box[14]=470.9346;box[20]=20;box[21]=5;
  assert.equal(plaques.fit('v30-box',box,new Float32Array(5),geometry).count,0);
  box[5]=.65;
  assert.equal(plaques.fit('v30-box',box,new Float32Array(5),geometry),null);
});

test('No. 60 is a rectangular address plate on the right pier of the central south arch', () => {
  const panel=groups.get('260-charcoal'),digits=groups.get('260-white');
  const frame=panel.matrix;
  // Prepared source row for that brick pier. The viewer adds terrain to owner 260.
  const pier={x:-78.5762863,y:1.624710,z:394.7857056,w:.3829625,h:2.609277,d:.4033158};
  assert.equal(panel.meta[1],260);
  assert.deepEqual(Array.from(digits.matrix),Array.from(frame));
  assert.ok(Math.abs(frame[12]-pier.x)<.001 && frame[13]>pier.y-pier.h/2 && frame[13]<pier.y);
  assert.ok(frame[14]>pier.z+pier.d/2 && frame[14]<pier.z+pier.d/2+.003);
  const xs=panel.vertices.map(v=>v[0]),ys=panel.vertices.map(v=>v[1]);
  assert.ok(Math.abs(Math.max(...xs)-Math.min(...xs)-.205)<.0001);
  assert.ok(Math.abs(Math.max(...ys)-Math.min(...ys)-.160)<.0001 && Math.max(...xs)<pier.w/2);
  assert.ok(digits.vertices.length>100 && digits.vertices.every(v=>v[2]>.011 && v[5]>.999));
  const rows=new Float32Array(3*28),bounds=new Float32Array(15);
  for(let i=0;i<3;i++){
    rows.set([-80.9664,9.5836,395.012085],i*28+12);
    rows[i*28+20]=8;
    rows[i*28+21]=i===2?261:260;
  }
  rows[28+12]+=.1;
  const result=plaques.fit('v30-plane',rows,bounds,{});
  assert.equal(result.count,2);
  assert.deepEqual(Array.from(result.data),Array.from(rows.subarray(28)));
});
