'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=process.env.PKU_APP_ROOT||path.resolve(__dirname,'..'),read=f=>fs.readFileSync(path.join(root,f),'utf8');
const env=vm.createContext({YY:{},Float32Array});
for(const f of ['data','math','geometry','lianda-stele-seat'])vm.runInContext(read('src/'+f+'.js'),env,{filename:f});
const Y=env.YY,seat=Y.LiandaSteleSeat;
test('only the three old pedestal stones are retired; inscription strokes and other plinths stay',()=>{
 const row=(id,x,y,z)=>{const a=new Float32Array(28);a[0]=x;a[5]=y;a[10]=z;a[20]=10;a[21]=id;return a;};
 const stones=[[1.92,.16,1.44],[1.43,.28,1.12],[1.65,.15,1.26]].map(v=>row(1115,...v));
 const mixed=new Float32Array([...stones[0],...row(1115,.69,.012,.004),...stones[1],...row(1117,1.65,.15,1.26),...stones[2]]);
 assert.deepEqual(Array.from(seat.oldRows(mixed)),[0,56,112]);
 assert.equal(seat.oldRows(mixed.subarray(0,112)).length,0);
});
test('the two photo-checked lips enclose a narrower waist at the original seat height and depth',()=>{
 let part;seat.emit({add:(key,g,m,c,row)=>{part={key,v:g.v,m,c,row};}});
 const {key,v,m,row}=part,f=Y.CAMPUS.features.find(f=>f.properties.pickId===1115);
 assert.equal(key,'lianda1115-profiled-seat');assert.equal(row[0],10);assert.equal(row[1],1115);
 assert(Math.abs(m[12]-f.properties.centre[0])<.00003&&Math.abs(m[14]-f.properties.centre[1])<.00003&&Math.abs(m[13]-.10)<.00001);
 const layers=new Map();for(let i=0;i<v.length;i+=8){const a=layers.get(v[i+1])||[];a.push([v[i],v[i+2]]);layers.set(v[i+1],a);}
 const extent=(h,k)=>Math.max(...layers.get(h).map(p=>p[k]))-Math.min(...layers.get(h).map(p=>p[k]));
 assert.equal(Math.min(...layers.keys()),0);assert.equal(Math.max(...layers.keys()),.56);
 assert.equal(extent(0,1),1.44);assert.equal(extent(.209,1),1.12);assert.equal(extent(.414,1),1.26);
 assert(Math.abs(extent(0,0)/extent(.522,0)-1.003)<.002);assert(extent(.209,0)<.89*extent(.414,0));
 assert(v.length/24<80);
});
