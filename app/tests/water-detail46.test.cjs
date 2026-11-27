const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.resolve(__dirname,'..'),c=vm.createContext({YY:{},atob:s=>Buffer.from(s,'base64').toString('binary')});
vm.runInContext(fs.readFileSync(path.join(root,'src/water-detail.js'),'utf8'),c);
vm.runInContext(fs.readFileSync(path.join(root,'src/engine.js'),'utf8'),c);
const field=c.YY.WATER_SHORE;
function upload(value){c.YY.WATER_SHORE=value;c.YY.CAMPUS={features:[{properties:{id:field.feature,pickId:876}}]};let image;
 const e=Object.create(c.YY.Engine.prototype);e.gl={createTexture:()=>({}),bindTexture(){},texParameteri(){},texImage2D(...args){image={width:args[3],height:args[4],bytes:args.at(-1)};}};e.initShore();return{e,image};}
test('mapped bank field uploads original metric samples and resolves the current feature ID',()=>{
 const {e,image}=upload(field);assert.equal(e.shoreId,876);assert.equal(image.bytes.length,field.width*field.height*2);assert.equal(image.width,512);assert.equal(image.height,384);
 const campus=JSON.parse(fs.readFileSync(path.join(root,'data/campus.json'),'utf8')),ring=campus.features.find(f=>f.properties.id===field.feature).geometry.coordinates[0];
 const [xmin,zmin,xscale,zscale]=field.bounds,stepX=1/(xscale*field.width),stepZ=1/(zscale*field.height);
 // All untouched stretches still use the mapped bank. Two local areas now
 // draw a different interface: the channel cut and the exposed west shoal.
 const tolerance=Math.hypot(stepX,stepZ)/2+field.range/255;
 for(const [x,z]of ring){
  if((x>=-92&&x<=-70&&z>=-197.9&&z<=-191)||(x>=-157&&x<=-140&&z>=-146&&z<=-112))continue;
  const col=Math.floor((x-xmin)*xscale*field.width),row=Math.floor((z-zmin)*zscale*field.height);assert.ok(image.bytes[2*(row*field.width+col)]/255*field.range<=tolerance);}
 assert.ok(image.bytes.some(v=>v===255),'open water retains the saturated, unchanged range');
});
test('missing water detail retains a complete neutral fallback texture',()=>{
 const {e,image}=upload(undefined);assert.equal(e.shoreId,-1);assert.equal(image.width,1);assert.deepEqual(Array.from(image.bytes),[255,255]);
});
test('malformed, overflowing or truncated bank packets fail before texture upload',()=>{
 for(const raw of [[0,4],[255,2],[1],[1,2]]){const value={...field,width:2,height:1,rle:Buffer.from(raw).toString('base64')};assert.throws(()=>upload(value),/water-bank field/);}
});

test('upwind open-water distance distinguishes the island lee from the unobstructed basin',()=>{
 const {image}=upload(field),[west,north,sx,sz]=field.bounds;
 const fetch=(x,z)=>{const col=Math.floor((x-west)*sx*field.width),row=Math.floor((z-north)*sz*field.height);return image.bytes[2*(row*field.width+col)+1]*field.fetch.metres/255;};
 assert.ok(Math.abs(fetch(-8,-155)-7.4)<4);
 assert.ok(Math.abs(fetch(32,-165)-47.7)<4);
 assert.equal(fetch(76,-176),64);
});

test('the island channel and west shoal drive distance and exposure at real wet texels',()=>{
 const bank=upload(field).image.bytes, packet=field.fetch, packed=Buffer.from(packet.rle,'base64');
 const exposure=[];
 for(let i=0;i<packed.length;i+=2)for(let n=0;n<packed[i];n++)exposure.push(packed[i+1]);
 const [west,north,sx,sz]=field.bounds;
 function texel(x,z,w,h){return Math.floor((x-west)*sx*w)+w*Math.floor((z-north)*sz*h);}
 function distance(x,z){return field.range/255*bank[2*texel(x,z,field.width,field.height)];}
 function fetch(x,z){return packet.metres/255*exposure[texel(x,z,packet.width,packet.height)];}
 // The bridge cut exposes water through the old outline. Near the straight
 // south lip the closest bank is 0.274 m from this texel centre.
 assert.ok(Math.abs(distance(-78.889,-191.274)-.274)<.02);
 assert.ok(distance(-84.516,-194.432)>2.9);
 // Independent intersections with cooked soil at lake level and with the
 // actual bridge channel, at the centres of the 128 × 96 upwind samples.
 assert.ok(Math.abs(fetch(-142.941,-135.876)-4.024)<.13);
 assert.ok(Math.abs(fetch(-61.076,-187.342)-30.068)<.13);
});
