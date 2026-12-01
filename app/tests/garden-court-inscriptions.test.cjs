const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const ctx=vm.createContext({YY:{},Float32Array}),Y=ctx.YY;
for(const file of ['math','geometry','visibility','garden-court-inscriptions']){
 vm.runInContext(fs.readFileSync(path.join(__dirname,'../src',file+'.js'),'utf8'),ctx,{filename:file});
}
const signs=Y.GardenCourtInscriptions,parts=new Map();
signs.emit({add:(key,g,m,c,p)=>parts.set(key,{g,m,c,p})});
function makeRow(x,y,z,id,material){
 const row=new Float32Array(28);row.set(Y.M.transform([x,y,z]));row[20]=material;row[21]=id;return row;
}
test('only the two registered printed atlas faces give way to their photographed names',()=>{
 const shape=Y.Geo.plane();
 for(const [key,x,z,id] of [['plane',-18.96278,-357.68317,23],['v30-plane',-18.33580,-526.18347,355]]){
  const rows=[makeRow(x,3.8,z,id,8),makeRow(x,3.8,z,7,8),makeRow(x+.03,3.8,z,id,8),makeRow(x,3.8,z,id,6)];
  const data=Float32Array.from(rows.flatMap(r=>[...r])),bounds=Y.Visibility.prepare(data,shape);
  const fit=signs.fit(key,data,bounds,shape);
  assert.equal(fit.geometry,shape);assert.equal(fit.count,3);assert.deepEqual(fit.data,data.slice(28));
  assert.deepEqual(fit.spatial,bounds.slice(5));
  assert.equal(signs.fit(key,fit.data,fit.spatial,shape),null);
 }
});
test('Zhifuxuan keeps the transom contact as the wide generic backing is resized to the photographed board',()=>{
 const geo=Y.Geo.box(),rows=makeRow(-18.348684,3.74,-526.27759,355,6);
 rows.set(Y.M.transform([-18.348684,3.74,-526.27759],[1.7,.44,.18],.13605));
 const fit=signs.fit('v30-langrun355-sign-backing',rows,Y.Visibility.prepare(rows,geo),geo);
 assert.ok(Math.abs(Math.hypot(fit.data[0],fit.data[2])-1.29)<.0001);
 assert.ok(Math.abs(fit.data[5]-.574)<.0001);
 assert.deepEqual(fit.data.slice(8,16),rows.slice(8,16));
 assert.equal(signs.fit('v30-langrun355-sign-backing',fit.data,fit.spatial,geo),null);
 const board=parts.get('zhifu355-hall-board').m;
 const reach=Math.hypot(board[12]-rows[12],board[14]-rows[14]);
 assert.ok(reach<.0951&&reach>.086);
 assert.ok(Math.abs(board[13]-rows[13])<.001);
});
test('courtyard-facing gold contours retain islands, inter-character space, and the Huai Xin signature and seal',()=>{
 for(const [prefix,id,width,separators] of [['huaixin23-gate',23,3.7,[.36,.62,.797]],['zhifu355-hall',355,1.29,[.35,.637]]]){
  const sign=parts.get(prefix+'-inscription'),front=[];
  assert.equal(sign.p[1],id);
  for(let j=0;j<sign.g.v.length;j+=8)if(sign.g.v[j+5]>.99)front.push(sign.g.v[j]/width+.5);
  assert.ok(front.length>650);
  for(const gap of separators)assert.ok(front.every(u=>Math.abs(u-gap)>.005));
  const limits=[0,...separators,1];
  for(let i=1;i<limits.length;i++)assert.ok(front.some(u=>u>limits[i-1]&&u<limits[i]));
  const rim=parts.get(prefix+'-gilded-frame').g.v;
  for(let j=0;j<rim.length;j+=8)assert.ok(rim[j+5]>.99);
 }
 const seal=parts.get('huaixin23-gate-signature-seal');
 assert.equal(seal.p[1],23);
 for(let i=0;i<seal.g.v.length;i+=8){assert.ok(seal.g.v[i]>1.1);assert.ok(seal.g.v[i+1]<-.10);}
 const board=parts.get('huaixin23-gate-board').m;
 // Gate beam spans y=4.14..4.34. The top edge of the plaque overlaps it.
 assert.ok(board[13]+board[5]/2>4.14);
});
