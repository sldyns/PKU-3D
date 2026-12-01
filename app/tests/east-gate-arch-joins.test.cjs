const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const app=path.resolve(__dirname,'..');
const ctx=vm.createContext({YY:{},document:{createElement:()=>({getContext:()=>({scale(){}})})}});
const Y=ctx.YY;
Y.CAMPUS=JSON.parse(fs.readFileSync(path.join(app,'data/campus.json'),'utf8'));
for(const name of ['math','geometry','models','visibility','gates-v33','ceremonial-gate-stonework','site-fabric'])
 vm.runInContext(fs.readFileSync(path.join(app,'src',name+'.js'),'utf8'),ctx,{filename:name});

test('East Gate leaves clear the dressed stone, meet their fixed stiles and retain a small paving clearance',()=>{
 const gate=Y.CAMPUS.features.find(f=>f.properties.pickId===764),centre=gate.geometry.coordinates;
 const {leafKey}=Y.CeremonialGateStonework,source=[];
 let mesh;
 const b=new Y.Builder({add(key,g,m,c,meta,uv=[0,0,1,1]){
  if(key===leafKey){mesh=g;source.push(...m,...Y.M.color(c),1,...meta,...uv);}
 }});
 b.eastGateLion=()=>{};b.lettering=()=>{};
 Y.Gates33.render(b,gate);
 const rows=Float32Array.from(source),fit=Y.SiteFabric.fitCourtyard(leafKey,rows,mesh);
 assert.equal(fit.count,4);assert.equal(fit.geometry,mesh);assert.equal(fit.spatial.length,20);
 const stiles=[],pivots=[];
 Y.CeremonialGateStonework.emit({add(key,g,m){
  if(key==='east-gate-arch-end-stile')stiles.push(m);
  if(key==='east-gate-leaf-pivot')pivots.push(m);
 }});
 assert.equal(stiles.length,4);assert.equal(pivots.length,4);
 const near=(a,b)=>assert.ok(Math.abs(a-b)<.0001,`${a} versus ${b}`);
 for(let i=0;i<rows.length;i+=28){
  const m=fit.data.slice(i,i+16),x=centre[1]-m[14],side=Math.sign(x),inner=Math.abs(x)<9,stile=stiles.find(v=>Math.abs(v[14]-m[14])<.001);
  assert.ok(stile);near(m[12],stile[12]);
  assert.ok(pivots.some(v=>Math.abs(v[14]-m[14])<.001));
  const towardStone=p=>Y.M.apply(stile,[-p,1.5,0,1]);
  const root=centre[1]-towardStone(.275)[2];
  assert.ok(inner?side*root<7.63:side*root>10.375,'metal back intersects the fixed stone reveal');
  let lowest=Infinity,stoneGap=Infinity;
  for(let j=0;j<mesh.v.length;j+=8){
   const vx=mesh.v[j],vy=mesh.v[j+1],vz=mesh.v[j+2];
   const wx=m[0]*vx+m[8]*vz+m[12],wy=m[5]*vy+m[13],wz=m[2]*vx+m[10]*vz+m[14];
   lowest=Math.min(lowest,wy);
   if(Math.abs(wx-centre[0])>(inner?.69:.725))continue;
   const edge=inner?(wy<.12+.54?7.67:7.63):(wy<.12+.38?10.225:10.375);
   const along=side*(centre[1]-wz);
   stoneGap=Math.min(stoneGap,inner?along-edge:edge-along);
  }
  assert.ok(stoneGap>.01&&stoneGap<.04,'leaf clears the shaft and projecting plinth');
  near(lowest-.12,.065);
  near(m[5]*4+m[13],4.12);
  near(Math.atan2(m[2],m[0]),Math.atan2(rows[i+2],rows[i]));
 }
 assert.deepEqual([...rows],source.map(Math.fround));
});

test('East Gate uses the photographed vertical inscription inside the stone reveal',()=>{
 const plaque=JSON.parse(fs.readFileSync(path.join(app,'data/east-gate-plaque.json'),'utf8'));
 Y.EastGatePlaque=plaque;
 try{
  const outputs=new Map();
  Y.CeremonialGateStonework.emit({add(key,g,m,c,meta){outputs.set(key,{g,m,c,meta});}});
  const board=outputs.get('east-gate-inscribed-tablet'),ink=outputs.get('east-gate-vertical-calligraphy');
  assert.equal(ink.meta[1],764);assert.equal(board.meta[1],764);assert.deepEqual(board.m,ink.m);
  assert.equal(plaque.glyphs.map(g=>g.character).join(''),'北京大学');
  const positions=(mesh,k)=>mesh.v.filter((_,i)=>i%8===k);
  const x=positions(board.g,0),y=positions(board.g,1),z=positions(board.g,2);
  assert.ok(Math.min(...x)>6.4-.444&&Math.max(...x)<6.4+.444);
  assert.ok(Math.min(...y)>.97&&Math.max(...y)<4.88);
  assert.ok(Math.max(...z)<1.016&&Math.max(...z)>.906);
  // Independently observed ink boxes on the rectified 164-by-888 photograph.
  const observed=[[35,128,140,215],[56,299,120,410],[51,496,126,567],[54,649,134,763]];
  let first=0;
  for(const [i,glyph] of plaque.glyphs.entries()){
   const n=glyph.triangles.length*8,v=ink.g.v.slice(first,first+n);first+=n;
   assert.ok(v.length>0);
   let left=Infinity,top=Infinity,right=-Infinity,bottom=-Infinity;
   for(let k=0;k<v.length;k+=8){
    const u=(.5+(v[k]-6.4)/.71)*164,t=(4.70-v[k+1])/3.64*888;
    left=Math.min(left,u);right=Math.max(right,u);top=Math.min(top,t);bottom=Math.max(bottom,t);
    assert.ok(v[k+2]>Math.max(...z)&&v[k+2]-Math.max(...z)<.003);
    assert.ok(v[k+5]>.999,'native lettering must face east after its instance rotation');
   }
   for(const [j,edge] of [left,top,right,bottom].entries())
    assert.ok(Math.abs(edge-observed[i][j])<5,'brush outline retains its measured position');
  }
  assert.equal(first,ink.g.v.length);

  // Only the four former type-set planes and the old tablet are superseded.
  const row=(width,height,depth,owner,mat)=>Float32Array.from([
   ...Y.M.transform([454.289,4.62,126.897],[width,height,depth],Math.PI/2),
   1,1,1,1,mat,owner,0,.85,0,0,1,1]);
  const old=row(3.90737,.97684,1,764,8),other=row(3.90737,.97684,1,765,8);
  const scene=Float32Array.from([...old,...other,...old,...old,...old]);
  const fit=Y.SiteFabric.fitCourtyard('plane',scene,Y.Geo.plane());
  assert.deepEqual([...fit.data],[...other]);
  const stone=row(.83,3.9,.08,764,10),sameSize=row(.83,3.9,.08,765,10);
  const boxes=Y.SiteFabric.fitCourtyard('box',Float32Array.from([...stone,...sameSize]),Y.Geo.box());
  assert.deepEqual([...boxes.data],[...sameSize]);
 }finally{delete Y.EastGatePlaque;}
});
