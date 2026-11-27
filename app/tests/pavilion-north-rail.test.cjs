'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const app=process.env.PKU_APP_ROOT||path.resolve(__dirname,'..'),env=vm.createContext({YY:{},Float32Array,atob});
for(const file of ['data','math','geometry','models','footprints','architecture-adapter','architecture-v30','landscape-v42','pavilion-north-rail']){
 vm.runInContext(fs.readFileSync(path.join(app,'src',file+'.js'),'utf8'),env);
}
const Y=env.YY,parts=[],centre=Y.Landscape42.hill,ground=Y.Landscape42.elevation(...centre)+.50;
Y.PavilionNorthRail.emit({add(key,mesh,m,color,id){
 const dx=m[12]-centre[0],dz=m[14]-centre[1],c=Math.cos(.02),s=Math.sin(.02);
 const x=dx*c-dz*s,z=dx*s+dz*c,w=Math.hypot(m[0],m[2]),d=Math.hypot(m[8],m[10]);
 parts.push({key,mesh,color,id,z,d,min:x-w/2,max:x+w/2,base:m[13]-ground-m[5]/2,top:m[13]-ground+m[5]/2});
}});
test('the north rail sits on the model deck and occupies only the two observed panel lengths',()=>{
 assert.equal(ground,4.15);
 assert(parts.every(p=>p.key==='pavilion390-north-rail'&&p.id[0]===6&&p.id[1]===390&&p.mesh===parts[0].mesh));
 assert(parts.every(p=>Math.abs(p.z+2.58)<.00005&&p.d<=.151&&p.base>.011&&p.top<=.394));
 assert(Math.abs(Math.min(...parts.map(p=>p.min))+1.57)<.00005);
 assert(Math.abs(Math.max(...parts.map(p=>p.max))-2.43)<.00005);
 assert.equal(new Set(parts.map(p=>p.color)).size,2);
});
test('the cap is continuous and the field beneath it remains open fretwork',()=>{
 const woodAt=(x,y)=>parts.some(p=>p.min<=x&&p.max>=x&&p.base<=y&&p.top>=y);
 for(const x of [-1.52,-1.1,0,1,1.62,1.70,2.38]){
  assert(woodAt(x,.37));assert(woodAt(x,.025));assert(!woodAt(x,.42));
 }
 for(const x of [-2.3,-2,-1.7,2.50])assert(!woodAt(x,.37));
 let open=0,total=0;
 for(let x=-1.55;x<2.41;x+=.025)for(let y=.052;y<.30;y+=.012){
  total++;if(!woodAt(x,y))open++;
 }
 assert(open/total>.70);
});
