'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs'),vm=require('node:vm');
const src=path.join(__dirname,'../src'),ctx=vm.createContext({YY:{},Float32Array,performance});
for(const name of ['data','math','geometry','network','water392-road316','shaoyuan-restaurant-approach','walk-network']){
 vm.runInContext(fs.readFileSync(path.join(src,name+'.js'),'utf8'),ctx,{filename:name});
}
const Y=ctx.YY,site=Y.ShaoyuanRestaurantApproach;
const distance=(p,q)=>Math.hypot(p[0]-q[0],p[1]-q[1]);
test('the mapped west restaurant approach turns onto the runner and ends outside the glazing',()=>{
 const old=site.way.geometry.coordinates,line=site.passage(site.source,old),last=line.at(-1);
 const local=([x,z])=>{
  const r=Math.atan2(2.676,53.096);
  return [(x+392.448)*Math.cos(r)-(z-256.756)*Math.sin(r),(x+392.448)*Math.sin(r)+(z-256.756)*Math.cos(r)];
 };
 assert.strictEqual(old[0],line[0]);
 assert.ok(distance(local(line[1]),[5.65,-6.25])<.001&&distance(local(last),[5.65,-4.09])<.001);
 assert.ok(distance(local(site.paving.at(-1)),[5.65,-5.15])<.001);
 assert.deepEqual(site.passage(site.source,old.slice().reverse()),line.slice().reverse());
 assert.equal(site.passage('way/128753717',old),null);
 assert.deepEqual(site.way.properties.modelPlan.coordinates,line);
 const nodes=old.map((p,id)=>({id,p,links:[{edge:0,to:1-id,cost:distance(...old)}]}));
 const edges=[{id:0,a:0,b:1,points:old,source:site.source,length:distance(...old)}];
 const graph=Y.WalkNetwork.walkingGraph({nodes,edges});
 assert.ok(graph.polylineEdges.has(0));assert.deepEqual(graph.nodes[1].p,last);
 assert.equal(graph.nodes[0].links[0].cost,distance(line[0],line[1])+distance(line[1],last));
 assert.deepEqual(Array.from(nodes[1].p),[-382.993,256.279]);
});
test('the only replaced surface is the original two-metre footway and its paving stops at the toe',()=>{
 const make=line=>Float32Array.from(Y.Geo.ribbon(line,2,.12).v);
 const old=make(site.way.geometry.coordinates),near=make([[-384,249],[-377,256]]),src=new Float32Array([...old,...near]);
 const output=Y.WalkNetwork.fitPavedWays(src),fitted=make(site.paving);
 assert.equal(output.length,fitted.length+near.length);assert.deepEqual(output.slice(fitted.length),near);
 for(let i=0;i<fitted.length;i+=8){
  assert.equal(output[i],fitted[i]);assert.equal(output[i+2],fitted[i+2]);
 }
 assert.strictEqual(Y.WalkNetwork.fitPavedWays(near),near);
});
