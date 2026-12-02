'use strict';

// The prepared render meshes define support. Record only the millimetres needed
// by the procedural builder, keeping the same vertices and instance order.
module.exports=function groundFootings(probe,porticoTread){
 const records=new Map(),plinthHeights=new Map([[260,.20],[340,.26],[420,2.02],[440,.28],[520,.28]]);
 const sports=new Set([49,50,51,198,287,288,289]);
 function register(key,rows,geometry){
  const box=key==='box',graveBase=key==='snow1105-hewn-base',fixture=key==='new-sun-entrance-bollards'||key==='new-sun-bollard-hardware';
  if(!box&&!graveBase&&!fixture&&!['new-sun-tablet-platform','centennial-return-stone'].includes(key))return;
  const parts=[],rim=[];
  if(fixture||graveBase){
   // Use the tapered bollard shoe's actual contact polygon.
   const seen=new Set(),v=geometry().v;
   for(let i=0;i<v.length;i+=8){
    if(Math.abs(v[i+1]-(graveBase?-.5:0))>1e-6)continue;
    const id=v[i]+','+v[i+2];if(seen.has(id))continue;
    seen.add(id);rim.push([v[i],v[i+2]]);
   }
   if(rim.length<3)throw Error('Missing fixture base on '+key);
  }
  // Locate the two screen returns from the gate's own baked frame. Only
  // their unowned 70 x 90 mm uprights have the 2.4 m return-post template.
  const checkpoint=[];
  if(box)for(let i=0;i<rows.length;i+=28){
   if(rows[i+21]===1340&&rows[i+20]===29&&Math.abs(rows[i+5]-2.44)<.001)
    checkpoint.push([rows[i+12],rows[i+14]]);
  }
  for(let i=0;i<rows.length;i+=28){
   const m=rows.subarray(i,i+16),h=m[5],depth=Math.hypot(m[8],m[10]);
   // Fit the Snow tomb’s lowest stone and the lowest Shaoyuan tread to the rendered soil.
   if(box&&porticoTread?.(rows,i)!==0){
    const id=rows[i+21],material=rows[i+20];
    // The original builder places each boundary plinth and sports post at
    // the same 16 cm construction datum. Other cubes include roofs and gates.
    const width=Math.hypot(m[0],m[2]);
    const upright=material===29&&Math.abs(width-.07)<.001&&Math.abs(depth-.09)<.001;
    const frame=upright&&id===1340&&Math.abs(h-2.44)<.001&&Math.abs(m[13]-h/2-.12)<.001;
    const screen=upright&&id===0&&Math.abs(h-2.4)<.001&&Math.abs(m[13]-h/2-.16)<.001&&
     checkpoint.some(([x,z])=>Math.hypot(m[12]-x,m[14]-z)<10);
    // Keep the two southeast pedestrian canopies and reader heads level. Their
    // square posts and floor-standing cabinets extend down to the sloping paving.
    const southeast=id===766&&material===29&&Math.abs(m[13]-h/2-.12)<.001&&(
     Math.abs(h-2.95)<.001&&Math.abs(width-.13)<.001&&Math.abs(depth-.13)<.001||
     Math.abs(h-1.06)<.001&&Math.abs(width-.21)<.001&&Math.abs(depth-1.10)<.001);
    // These fixed parts sit on the gates' 12 cm construction datum. Keep
    // the main shafts on their shoes, the rear booth on its slab, and the
    // moving leaves and horizontal rails at their authored clearances.
    const nearHeight=height=>Math.abs(h-height)<.001;
    const south=id===760&&material===10&&(nearHeight(.32)||nearHeight(3.22));
    const yanyuan=id===767&&(material===10&&nearHeight(.20)||
     material===29&&(nearHeight(3.14)||nearHeight(2.46)||nearHeight(1.14)));
    const northeast=id===1337&&material===29&&(
     nearHeight(1.22)||nearHeight(.96)||nearHeight(.82)||nearHeight(2.28));
    const gateFoot=(south||yanyuan||northeast)&&Math.abs(m[13]-h/2-.12)<.001;
    if(!frame&&!screen&&!southeast&&!gateFoot){
     if(Math.abs(m[13]-h/2-.16)>.001)continue;
     if(id===0&&material===10){
      const baseHeight=plinthHeights.get(Math.round(depth*1000));
      if(baseHeight===undefined||Math.abs(h-baseHeight)>.001)continue;
     }else if(material!==29||Math.abs(depth-.09)>.001||Math.abs(Math.hypot(m[0],m[2])-.09)>.001||
             !sports.has(id))continue;
    }
   }else if(key==='centennial-return-stone'&&h<10)continue;
   const points=[],bottom=fixture?0:-.5;
   function add(x,z){points.push({x,z,floor:probe(m[12]+x*m[0]+z*m[8],m[14]+x*m[2]+z*m[10])});}
   if(fixture||graveBase){
    add(0,0);for(const [x,z] of rim)add(x,z);
   }else{
    const nx=Math.max(1,Math.ceil(Math.hypot(m[0],m[2])/.45)),nz=Math.max(1,Math.ceil(depth/.45));
    for(let x=0;x<=nx;x++)for(let z=0;z<=nz;z++)add(x/nx-.5,z/nz-.5);
    add(0,0);
   }
   parts.push({i,m,bottom,fixture,points});
  }
  if(parts.length)records.set(key,parts);
 }
 function corrections(){
  const result={};
  for(const [key,parts] of records){
   const fits=[];
   for(const {i,m,bottom,fixture,points} of parts){
    let gap=-Infinity;
    for(const {x,z,floor} of points){
     if(!Number.isFinite(floor.floor)){gap=NaN;break;}
     const y=m[13]+bottom*m[5]+x*m[1]+z*m[9];
     gap=Math.max(gap,y-floor.floor);
    }
    if(!Number.isFinite(gap))continue;
    const extension=fixture?0:Math.max(0,Math.ceil((gap+.012)*1000));
    const shift=fixture?Math.round((-gap-.003)*1000):0;
    if(extension||shift)fits.push(i/28,extension,shift);
   }
   if(fits.length)result[key]=fits;
  }
  return result;
 }
 return {register,corrections,has:key=>records.has(key)};
};
