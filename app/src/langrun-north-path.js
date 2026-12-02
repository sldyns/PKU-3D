/* October 2026 OSM west-bank footway, footbridge and continuation. Keep the
 * common junction on the campus graph, and the unchanged northern road end. */
(function(Y){'use strict';
const source='way/595764205',continuation='way/1568420010',key='site-walk-langrun-north-path';
const bends=[
 // The first segment also serves the fitted five-span bridge landing.
 // Its two archived end sections remain tied to the existing bridge frontage.
 [[-134.178,-522.584]],
 [[-125.253,-525.970]],[[-119.446,-530.501]],[[-118.805,-531.589],[-118.566,-533.099]],
 [[-118.968,-534.920]],[[-121.026,-540.816]],[[-122.110,-542.548],[-130.488,-551.331]],
 [[-130.933,-552.596],[-130.249,-553.840]],[[-122.068,-554.828]],[[-115.056,-568.985]]
];
const first=612,deck=620,dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
const lerp=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
const feature=()=>Y.CAMPUS?.features.find(f=>f.properties.pickId===218&&f.properties.id===source);
function plan(f){
 if(!f||f.properties.id!==source||f.properties.pickId!==218)return null;
 const p=f.geometry.coordinates;
 return {type:'LineString',coordinates:[p[0],...bends.flat(),...p.slice(bends.length+1)]};
}
function extend(g){
 if(!g||g.edges[deck]?.source!==source)return g;
 const nodes=g.nodes.slice(),edges=g.edges.slice();
 for(let i=0;i<bends.length;i++){
  const id=first+i,e=edges[id];
  if(e.source!==source||i&&e.a!==edges[id-1].b)throw Error('Review Langrun north path graph');
  const points=[nodes[e.a].p,...bends[i]],length=points.slice(1).reduce((s,p,j)=>s+dist(p,points[j]),0);
  edges[id]={...e,source:id===deck?Y.LangrunNorthFootbridge.source:id>deck?continuation:source,points,length};
  for(const nodeId of [e.a,e.b]){
   const n=nodes[nodeId]; nodes[nodeId]={...n,p:nodeId===e.b?points.at(-1):n.p,
    links:n.links.map(l=>l.edge===id?{...l,cost:length}:l)};
  }
 }
 for(let i=deck+2;edges[i]?.source===source;i++)edges[i]={...edges[i],source:continuation};
 return {...g,nodes,edges};
}
let layout;
function sections(){
 if(layout)return layout;
 const f=feature(),b=Y.LangrunNorthFootbridge,p=f.geometry.coordinates;
 const line=plan(f).coordinates,old=Y.Geo.ribbon(p,2,.12).v;
 const last=bends.flat().length+1,west=bends.slice(0,deck-first).flat().length;
 const s=[0];
 for(let i=1;i<line.length;i++)s.push(s.at(-1)+dist(line[i-1],line[i]));
 const cross=line.slice(0,last+1).map(([x,z],i)=>{
  if(i===west||i===west+1)return b.section(i-west);
  if(i<=1||i===last){
   // Keep transverse seams bit-for-bit coincident with the adjoining archive.
   const j=(i<=1?i:bends.length+1)*48;
   return [[old[j],old[j+2]],[old[j+40],old[j+42]]];
  }
  const a=line[i-1],c=line[i+1],len=dist(a,c);
  let nx=(a[1]-c[1])/len,nz=(c[0]-a[0])/len;
  if(i===west-2||i===west-1){
   // Distribute the inside turn over the last two short stations. The deck
   // end remains square and both edges keep advancing through the bend.
   const angle=(i===west-2?-10:35)*Math.PI/180;
   nx=Math.cos(angle);nz=Math.sin(angle);
  }
  return [[x+nx,z+nz],[x-nx,z-nz]];
 });
 const ids=bends.flatMap((v,i)=>v.map(()=>first+i));ids.push(first+bends.length);
 const segments=[];
 for(let i=1;i<last;i++){
  if(i===west)continue;
  const ref=i<west?s[west]:s[west+1],length=s[i+1]-s[i];
  const n=Math.ceil(length/1.5),ts=Array.from({length:n+1},(_,j)=>j/n);
  const cutoff=(ref+(i<west?-1:1)*b.approachLength-s[i])/length;
  if(cutoff>1e-7&&cutoff<1-1e-7&&!ts.some(t=>Math.abs(t-cutoff)<1e-7))ts.push(cutoff);
  ts.sort((a,b)=>a-b);
  segments.push({id:ids[i],west:i<west,rows:ts.map(t=>({distance:Math.abs(s[i]+length*t-ref),
   sides:cross[i].map((q,j)=>lerp(q,cross[i+1][j],t))}))});
 }
 const before=Float32Array.from(old.slice(48,(bends.length+1)*48));
 const triangles=new Set();
 for(let i=0;i<before.length;i+=24)triangles.add(sig(before,i));
 return layout={segments,triangles,last};
}
function sig(v,i){return [0,2,8,10,16,18].map(k=>v[i+k]).join('/');}
function removeOriginal(v){
 if(!feature())return v;
 const {triangles}=sections(),removed=[];
 for(let i=0;i<v.length;i+=24){
  if(v[i]<-170||v[i]>-105||v[i+2]<-583||v[i+2]>-486)continue;
  if(triangles.has(sig(v,i)))removed.push(i);
 }
 if(!removed.length)return v;
 if(removed.length!==triangles.size)throw Error('Incomplete Langrun north road archive');
 const out=new Float32Array(v.length-removed.length*24);let from=0,to=0;
 for(const i of removed){out.set(v.subarray(from,i),to);to+=i-from;from=i+24;}
 out.set(v.subarray(from),to);return out;
}
function graded(row,terrain){
 return row.sides.map(([x,z])=>[x,Y.LangrunNorthFootbridge.approachHeight(row.distance,x,z,terrain),z]);
}
function approaches(terrain){
 const b=Y.LangrunNorthFootbridge;
 return [true,false].map(west=>{
  const rows=new Map();
  for(const seg of sections().segments)if(seg.west===west)for(const r of seg.rows){
   if(r.distance<=b.approachLength+.00001)rows.set(r.distance.toFixed(5),{distance:r.distance,sides:graded(r,terrain)});
  }
  return [...rows.values()].sort((a,b)=>a.distance-b.distance);
 });
}
function surface(terrain,id){
 const g=new Y.Geo.Geometry();
 for(const seg of sections().segments){
  if(id!=null&&seg.id!==id)continue;
  let previous;
  for(const row of seg.rows){
   let side=graded(row,terrain);
   if(id!=null)side=[lerp(side[0],side[1],.05),lerp(side[0],side[1],.95)].map(([x,y,z])=>[x,y+.20,z]);
   if(previous)g.quad(previous[0],side[0],side[1],previous[1]);
   previous=side;
  }
 }
 return g;
}
function guide(key,terrain){
 if(!key.startsWith('route-'))return null;
 const id=Number(key.slice(6));
 // The whole northern continuation of edge 622 stays on its archived guide.
 if(!Number.isInteger(id)||id<=first||id>=first+bends.length||id===deck||!feature())return null;
 return {v:Float32Array.from(surface(terrain,id).v)};
}
Y.LangrunNorthPath={plan,extend,removeOriginal,approaches,key,guide,
 emit(engine,terrain){if(feature())engine.add(key,surface(terrain),Y.M.identity(),'#cbc7b7',[7,0,0,0]);}
};
})(YY);
