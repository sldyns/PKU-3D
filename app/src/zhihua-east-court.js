/* School of Mathematical Sciences east lawn. Two university views, the 2026
 * east elevation and 2023/25/26 orthophotos establish the staggered decks. */
(function(Y){
 'use strict';
 const centre=[160.307,381.7865],angle=.0467,c=Math.cos(angle),s=Math.sin(angle);
 const world=(u,v)=>[centre[0]+c*u+s*v,centre[1]-s*u+c*v];
 const local=(x,z)=>[(x-centre[0])*c-(z-centre[1])*s,(x-centre[0])*s+(z-centre[1])*c];
 const lawn='zh38-east-lawn',deck='zh38-east-deck',stone='zh38-east-low-retaining-wall';
 const path='zh38-east-path',hedge='zh38-east-hedge',caps='zhihua187-timber-seats';
 const materials=new Map([[lawn,['#879b60',0,2]],[deck,['#ba8769',20,1]],[stone,['#d2d2c9',24,2]],
  [path,['#c6c6bb',26,2]],[hedge,['#687d4b',3,2]],[caps,['#765447',20,0]]]);
 const north=[26.9,-17.55,37.7,-12.42],south=[29.05,1.62,40.2,6.52];
 const point=(u,v,y,h)=>{const [x,z]=world(u,v);return [x,h(x,z)+y,z];};
 function shape(key,height=()=>0){
  const g=new Y.Geo.Geometry();
  const corners=(u0,v0,u1,v1,y)=>[[u0,v0],[u0,v1],[u1,v1],[u1,v0]].map(([u,v])=>point(u,v,y,height));
  function top(u0,v0,u1,v1,y){g.quad(...corners(u0,v0,u1,v1,y));}
  function sides(lower,upper){
   for(let i=0;i<4;i++){const j=(i+1)%4;g.quad(lower[i],lower[j],upper[j],upper[i]);}
  }
  function block(u0,v0,u1,v1,base,cap,bevel=0){
   const low=corners(u0,v0,u1,v1,base),lip=corners(u0,v0,u1,v1,cap-bevel);
   sides(low,lip);
   if(bevel){
    const face=corners(u0+bevel,v0+bevel,u1-bevel,v1-bevel,cap);
    sides(lip,face);g.quad(...face);
   }else g.quad(...lip);
  }
  function planks(rect,axis,base,cap,width,gap,deckEnds=false){
   const [u0,v0,u1,v1]=rect,span=axis==='u'?u1-u0:v1-v0,count=Math.max(1,Math.round(span/width));
   for(let i=0;i<count;i++){
    const a=(span*i/count)+(i?gap/2:0),b=(span*(i+1)/count)-(i+1<count?gap/2:0);
    if(deckEnds){
     const low=corners(u0,v0+a,u1,v0+b,base),high=corners(u0,v0+a,u1,v0+b,cap);
     g.quad(...high);
     // Only the two long grain edges face a groove. The exterior fascia
     // closes the two short ends once across the entire deck.
     for(const k of [1,3]){const j=(k+1)%4;g.quad(low[k],low[j],high[j],high[k]);}
    }else if(axis==='u')block(u0+a,v0,u0+b,v1,base,cap);
    else block(u0,v0+a,u1,v0+b,base,cap);
   }
  }
  if(key===lawn){
   const xs=[26.04,north[0],south[0],32.5,35.4,north[2],south[2],42.05];
   const zs=[-17.55,north[3],-8,-4,0,south[1],south[3]];
   for(let i=1;i<xs.length;i++)for(let j=1;j<zs.length;j++){
    const u=(xs[i-1]+xs[i])/2,v=(zs[j-1]+zs[j])/2;
    if([north,south].some(([a,b,c,d])=>u>a&&u<c&&v>b&&v<d))continue;
    top(xs[i-1],zs[j-1],xs[i],zs[j],.061);
   }
  }else if(key===deck){
   for(const rect of [north,south]){
    top(...rect,.067);
    sides(corners(...rect,.020),corners(...rect,.077));
    planks(rect,'v',.067,.077,.14,.009,true);
   }
  }else if(key===stone){
   // The north seat returns across the back of the deck. A separate low
   // planter and a small square seat flank its paved access on the west.
   block(37.10,-17.55,37.75,-14.25,.035,.479,.022);
   block(37.10,-14.25,37.75,-11.05,.035,.515,.022);
   block(32.15,-18.11,37.75,-17.55,.035,.515,.022);
   block(33.25,-15.80,34.60,-14.98,.067,.49,.018);
   const a=27.00,b=-19.02,d=29.75,e=-16.40,w=.22;
   block(a,b,d,b+w,.035,.46);block(a,e-w,d,e,.035,.46);
   block(a,b+w,a+w,e-w,.035,.46);block(d-w,b+w,d,e-w,.035,.46);
   // South seat faces the lawn; its longer wing points north.
   block(28.94,.12,29.51,6.54,.035,.515,.022);
   block(28.94,6.54,31.85,7.09,.035,.515,.022);
   block(31.85,6.54,35.97,7.09,.035,.479,.022);
   block(35.97,6.54,38.26,7.09,.035,.515,.022);
  }else if(key===caps){
   planks([37.12,-17.55,37.73,-14.25],'u',.475,.517,.088,.008);
   planks([31.85,6.555,35.97,7.075],'v',.475,.517,.087,.008);
  }else if(key===path){
   // Keep the north and south access strips serving the original wing doors.
   top(28,-20.2,44,-17.55,.068);
   top(26.04,-20.2,28,-17.55,.068);
   top(26.04,6.52,43,9.20,.068);
   top(28,15.70,44,18.50,.068);
  }else if(key===hedge){
   // The photographs show clipped beds along the returns, with gaps on
   // both approaches. Their ends are estimates at orthophoto resolution.
   for(const [a,b,d,e,h] of [[32.14,-19.42,37.82,-18.18,.52],[29.04,7.15,38.20,7.93,.52],
    [26.15,9.53,41.20,10.38,.48],[27.25,-18.76,29.50,-16.66,.73],
    [26.04,-13.57,26.63,5.90,.33]]){
    const lip=corners(a,b,d,e,h-.13),face=corners(a+.075,b+.075,d-.075,e-.075,h);
    sides(corners(a,b,d,e,.045),lip);sides(lip,face);g.quad(...face);
   }
  }
  return g;
 }
 function fit(key,source){
  const material=materials.get(key);
  if(!material||!material[2])return null;
  const count=source.length/28;
  if(count!==material[2]||Array.from({length:count},(_,i)=>source[i*28+21]).some(id=>id!==187))throw Error('Unexpected Zhihua east court rows: '+key);
  const data=new Float32Array(source.subarray(0,28));data.set(Y.M.identity());data.set(Y.M.color(material[0]),16);data[20]=material[1];
  const geometry=shape(key);return {geometry,data,count:1,spatial:Y.Visibility.prepare(data,geometry)};
 }
 function emit(engine){const [colour,mat]=materials.get(caps);engine.add(caps,shape(caps),Y.M.identity(),colour,[mat,187,0,0]);}
 // Only the old nine-metre ornamental crown stood inside the north deck.
 // The 2023 and 2026 east views put low planting in its outlined stone bed.
 function fitPlant(key,row,i){
  const foliage=key.startsWith('zh38-leaves-9.3-0.65-');
  if(!foliage&&key!=='zh38-tree-trunk'&&key!=='cyl8_1')return false;
  const p=local(row[i+12],row[i+14]);
  if(Math.hypot(p[0]-32.8,p[1]+15.4)>.025)return false;
  const target=world(28.43,-17.71),scale=.16;
  for(const k of [0,1,2,4,5,6,8,9,10])row[i+k]*=scale;
  row[i+12]=target[0];row[i+14]=target[1];row[i+13]=.19+scale*row[i+13];return true;
 }
 Y.ZhihuaEastCourt={handles:key=>materials.has(key),fit,emit,shape,world,local,fitPlant,
  isSeat:key=>key===stone||key===caps,isHedge:key=>key===hedge};
})(YY);
