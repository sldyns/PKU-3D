const test = require('node:test'), assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const root = process.env.PKU_APP_ROOT || path.resolve(__dirname, '..');
const read = f => fs.readFileSync(path.join(root, f), 'utf8');
const ctx = vm.createContext({YY: {}, Float32Array, Set, Map, atob});
for (const file of ['data', 'math', 'geometry', 'footprints', 'visibility', 'campus-terrain', 'ciji-gate'])
  vm.runInContext(read('src/'+file+'.js'), ctx, {filename: file});
const Y = ctx.YY, G = Y.CijiGate, M = Y.M;
Y.CampusTerrain.configure(JSON.parse(read('data/campus-relief.json')));
Y.CijiPlaque = JSON.parse(read('data/ciji-plaque.json'));
const parts = new Map();
G.emit({add(key,g,m,color,meta) {
  assert.equal(meta[1], 1108);
  if (!parts.has(key)) parts.set(key, []);
  parts.get(key).push({g,m,color});
}});
const close = (a,b,e=1e-5) => assert.ok(Math.abs(a-b)<e, a+' differs from '+b);

test('gate plan, opposite walking entries and the front camera agree on the lake-facing side', () => {
  const f = Y.CAMPUS.features.find(f => f.properties.pickId===1108);
  const outline = f.geometry.coordinates[0].map(p=>G.local(...p));
  close(Math.hypot(outline[1][0]-outline[0][0],outline[1][1]-outline[0][1]),4.3);
  close(Math.hypot(outline[2][0]-outline[1][0],outline[2][1]-outline[1][1]),3);
  for (const north of [false,true]) {
    const a=G.approach(north),[u,v]=G.local(...a.p),dx=G.centre[0]-a.p[0],dz=G.centre[1]-a.p[1];
    assert.equal(Math.sign(v),north?1:-1);
    if(north)assert.ok(Math.abs(u)<.2);
    close(Math.sin(a.yaw),dx/Math.hypot(dx,dz)); close(-Math.cos(a.yaw),dz/Math.hypot(dx,dz));
  }
  const yaw=f.properties.frontObservation46.yaw,p=G.plan(0,1);
  close(Math.sin(yaw),p[0]-G.centre[0]); close(Math.cos(yaw),p[1]-G.centre[1]);
  const aspect=390/844;
  for(const north of [false,true]){
    const a=G.approach(north,aspect),dist=Math.abs(G.local(...a.p)[1]);
    assert.ok((dist-2.74)*Math.tan(1.05/2)*aspect>3.39);
  }
  const path=Y.CAMPUS.features.find(f=>f.properties.pickId===438);
  for(const aspect of [.35,.46,.75,1.45]){
    const p=G.approach(false,aspect).p,road=path.geometry.coordinates;
    assert.ok(road.slice(1).some((b,i)=>{
      const a=road[i],dx=b[0]-a[0],dz=b[1]-a[1],t=((p[0]-a[0])*dx+(p[1]-a[1])*dz)/(dx*dx+dz*dz);
      return t>=0&&t<=1&&Math.hypot(p[0]-a[0]-t*dx,p[1]-a[1]-t*dz)<path.properties.width/2-.3;
    }));
  }
});

test('the original tiled slope reaches the ridge seat continuously', () => {
  const raw=new Float32Array(28);
  raw.set(M.transform([23,5.68,-86.5],[6.9,1.43,4.65],Math.PI-.16)); raw[21]=1108;
  assert.ok(G.fitRow('v9-roof-hipgable',raw,0));
  const peak=raw[13]+raw[5], g=parts.get('ciji-ridge-mouldings')[0].g.v,section=[];
  for(let i=0;i<g.length;i+=8)if(Math.abs(g[i+2])>.079 && Math.abs(Math.abs(g[i])-6.9*(4.3/5.8)*.34)<.001)section.push(g[i+1]);
  assert.ok(section.length>8); assert.ok(Math.min(...section)<peak && Math.max(...section)>peak);
  const r=Y.CijiPlaque, ink=parts.get('ciji-plaque-ink')[0];
  assert.equal(ink.g.v.length,r.triangles.length*8); assert.equal(r.license,'CC BY-SA 4.0');
  for(let i=0;i<ink.g.v.length;i+=8){assert.ok(ink.g.v[i+2]>1.6);assert.ok(ink.g.v[i+5]>.99);}
  assert.equal(parts.get('ciji-frieze').length,2);
});

test('fieldstone sheets and the walking apron meet the terrace and both rail spans use the same frame', () => {
  const ends=[[16.2,-87.75],[31.6,-90.25]].map(p=>G.local(...p));
  const edge=u=>ends[0][1]+(ends[1][1]-ends[0][1])*(u-ends[0][0])/(ends[1][0]-ends[0][0]);
  for(const [key,rows] of parts)if(key.startsWith('site-walk-ciji-')){
    const src=rows[0].g, v=G.fitApron(key,src,Y.CampusTerrain.height,.01).v; let touched=0;
    for(let j=0;j<v.length;j+=8){const [u,d]=G.local(v[j],v[j+2]);assert.ok(v[j+4]>.94);
      if(Math.abs(d-edge(u))<.0002){close(v[j+1],.261+(key.endsWith('bed')?0:.006));touched++;}
    }
    if(key.endsWith('bed'))assert.ok(touched>6);
  }
  const rails=parts.get('ciji-rail-tube').map(q=>[0,1].map(t=>{
    const p=M.apply(q.m,[0,t,0,1]);return G.local(p[0],p[2]);
  }));
  assert.equal(rails.length,8);
  for(const [a,b] of rails)for(const p of [a,b]){close(Math.abs(p[0]),3.05);close(Math.abs(p[1]),2.74);}
  assert.equal(parts.get('ciji-steps').length,4);
});

test('the southern stonework meets the offset road and the lawn at their respective heights',()=>{
  const key='site-walk-ciji-bed',floor=Y.CampusTerrain.height;
  const v=G.fitApron(key,parts.get(key)[0].g,floor,.01).v;
  for(const [u,cover] of [[0,.035],[2.08,.12],[3.85,.035]]){
    const [x,z]=G.plan(u,-6.149);let y;
    for(let i=0;i<v.length;i+=24){
      const ax=v[i],az=v[i+2],bx=v[i+8]-ax,bz=v[i+10]-az,cx=v[i+16]-ax,cz=v[i+18]-az;
      const det=bx*cz-bz*cx,s=((x-ax)*cz-(z-az)*cx)/det,t=(bx*(z-az)-bz*(x-ax))/det;
      if(s>=0&&t>=0&&s+t<=1){y=v[i+1]+s*(v[i+9]-v[i+1])+t*(v[i+17]-v[i+1]);break;}
    }
    close(y,floor(x,z)+cover,.012);
  }
});

test('visitors reach the outside of the Ciji enclosure and the Snow tablet forecourt in both directions', () => {
  for(const file of ['network','walk-route-search','walk-network'])
    vm.runInContext(read('src/'+file+'.js'),ctx,{filename:file});
  const ways=new Set(['way/240825571','way/1098805616','way/1098805617']);
  const roads=Y.CAMPUS.features.filter(f=>ways.has(f.properties.id));
  const network=Y.Network.build(roads.map(f=>({points:f.geometry.coordinates,source:f.properties.id,
    kind:f.properties.tags.highway,w:f.properties.width})));
  vm.runInContext(read('src/water392-road316.js'),ctx,{filename:'water392-road316'});
  const before=JSON.stringify(network),graph=Y.WalkNetwork.walkingGraph(network);
  const fitted=graph.edges.filter(e=>G.visitorEdge(e)),distance=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
  assert.equal(fitted.length,4);
  const gate=G.visitorStop(1108),tomb=G.visitorStop(1105),lake=Y.CAMPUS.features.find(f=>f.properties.pickId===252);
  for(const edge of fitted){
    assert.ok(distance(graph.nodes[edge.a].p,edge.points[0])<1e-5);
    assert.ok(distance(graph.nodes[edge.b].p,edge.points.at(-1))<1e-5);
    for(const points of [edge.points,edge.points.slice().reverse()]){
      const route=Y.WalkNetwork.plan({network},points[0],points.at(-1));
      assert.ok(route&&!route.mapOnly);
      assert.equal(route.points.length,points.length);
      assert.ok(route.points.every((p,i)=>distance(p,points[i])<1e-5));
      for(let station=0;station<route.length;station+=.10){
        const p=Y.Network.sample(route.points,station).point,[u,v]=G.local(...p);
        const outside=Math.hypot(Math.max(0,Math.abs(u)-3.05),Math.max(0,Math.abs(v)-2.74));
        assert.ok(outside>.90);
        assert.ok(!Y.Footprints.inside(p,lake.geometry));
      }
    }
  }
  for(const [start,end] of [[gate,tomb],[tomb,gate]]){
    const r=Y.WalkNetwork.plan({network},start,end);
    assert.ok(distance(r.points[0],start)<1e-5&&distance(r.points.at(-1),end)<1e-5);
    assert.ok(r.length>20&&r.length<22);
  }
  const stone=Y.CAMPUS.features.find(f=>f.properties.pickId===1105);
  assert.ok(distance(tomb,stone.properties.centre)>2.30);
  assert.equal(JSON.stringify(network),before);
});
