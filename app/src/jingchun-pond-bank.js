/* In PKU's "Lotus at PKU", the Humanities Hall shore has layered pale stones
 * and low planting above the water. Limit that treatment to the photographed
 * side. The lengths and individual stone shapes are proportional fits. */
(function(Y){
'use strict';
function emit(engine,terrain){
 const pond=Y.Water358,ring=pond.ring,water=pond.H.water;
 const rock=[new Y.Geo.Geometry(),new Y.Geo.Geometry(),new Y.Geo.Geometry()];
 let seed=3581302;
 const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
 const shrubs=[];
 for(let i=14;i<=16;i++){
  const a=ring[i],b=ring[i+1],dx=b[0]-a[0],dz=b[1]-a[1],len=Math.hypot(dx,dz);
  // d increases landward, u follows the mapped northeast bank.
  const point=(u,d,y)=>[a[0]+(dx*u+dz*d)/len,y,a[1]+(dz*u-dx*d)/len];
  for(let u=.06;u<len-.32;){
   const span=Math.min(.46+1.64*random(),len-u);
   const middle=u+span*.5,edge=point(middle,0,0);
   const h=terrain.height(edge[0],edge[2]),toe=.32+random()*.46;
   const corners=[[.06,.24],[.95,.22],[1,-toe*.70],[.77,-toe],[.15,-toe*.94],[0,-toe*.5]];
   const g=rock[Math.floor(random()*rock.length)],base=[],shoulder=[],cap=[];
   const crown=h+.025+random()*.25;
   for(const [fraction,d] of corners){
    const t=u+fraction*span;
    base.push(point(t,d*.94,water-.10));
    shoulder.push(point(t,d,h-.025-random()*.09));
    cap.push(point(t+(middle-t)*(.09+random()*.13),d*.79,crown+random()*.07));
   }
   const centre=point(middle,-toe*.24,crown+.075);
   for(let j=0;j<corners.length;j++){
    const k=(j+1)%corners.length;
    g.quad(base[k],base[j],shoulder[j],shoulder[k]);g.quad(shoulder[k],shoulder[j],cap[j],cap[k]);
    g.tri(cap[k],cap[j],centre);
   }
   // Short, darker fragments of a lower course sit partly under the overhang.
   // Use the water plane itself for their lowest contacts.
   if(random()<.65&&span>.75){
    const low=[],high=[],width=.27+random()*.31,top=water+.12+.15*random();
    for(const [fraction,d] of corners){
     const t=u+span*(.28+.73*fraction),apron=-toe*.88+width*d;
     low.push(point(t,apron-.11,water-.07));
     high.push(point(t+.04,apron-.07,top+.048*random()));
    }
    const chip=rock[Math.floor(random()*3)],c=point(middle+.12,-toe*.91,top+.067);
    for(let j=0;j<6;j++){
     const k=(j+1)%6;chip.quad(low[k],low[j],high[j],high[k]);chip.tri(high[k],high[j],c);
    }
   }
   u+=span+.012+random()*.07;
  }
  // The vegetation is rooted behind the stones, leaving gaps at the water.
  for(let u=.45;u<len-.30;u+=.46+random()*.75){
   const p=point(u,.47+random()*1.15,0);
   shrubs.push([p[0],terrain.height(p[0],p[2])+.015,p[2],random(),random()]);
   if(random()<.68){
    const q=point(Math.min(len,u+.35),1.32+random()*1.1,0);
    shrubs.push([q[0],terrain.height(q[0],q[2])+.015,q[2],.45+random()*.62,random()]);
   }
  }
 }
 const colors=['#ada895','#999781','#b6a68c'];
 rock.forEach((g,i)=>engine.add('jingchun-bank-stone-'+i,g,Y.M.identity(),colors[i],[21,358,0,0]));
 const leaves=new Y.Geo.Geometry(),wood=new Y.Geo.Geometry(),uv=[[.2,-1],[.5,-1],[.8,-1]];
 for(let i=0;i<18;i++){
  const theta=i*2.39996,r=.24+.35*random(),tall=.49+.35*random();
  const dir=[Math.cos(theta),Math.sin(theta)];
  const at=(t,side,y)=>[r*dir[0]*t-dir[1]*side,y,r*dir[1]*t+dir[0]*side];
  const stem=[at(.02,-.009,-.035),at(.06,0,-.035),at(.02,.009,-.035)];
  const twig=at(.9,0,tall*.93);
  for(let j=0;j<3;j++)wood.tri(stem[j],twig,stem[(j+1)%3]);
  for(let n=1;n<=4;n++)for(const sign of [-1,1]){
   const start=.19+n*.15,spread=.114+.12*random(),h=tall*start;
   const root=at(start,0,h),tip=at(start+.17,sign*spread,h+.047);
   const mid=at(start+.10,sign*spread*.52,h+.085);
   const l=at(start+.016,sign*spread*.68,h+.041),r=at(start+.16,sign*spread*.32,h+.04);
   const sideA=sign===1?l:r,sideB=sign===1?r:l;
   leaves.tri(root,sideA,mid,uv);leaves.tri(sideA,tip,mid,uv);
   leaves.tri(tip,sideB,mid,uv);leaves.tri(sideB,root,mid,uv);
  }
 }
 for(const [x,y,z,tone,turn] of shrubs){
  const scale=.86+.86*tone,m=Y.M.transform([x,y,z],[scale*1.18,scale*(.85+.35*turn),scale],turn*Math.PI*2);
  engine.add('jingchun-bank-shrub-leaves',leaves,m,tone>.5?'#548345':'#406e42',[45,358,0,0]);
  engine.add('jingchun-bank-shrub-stems',wood,m,'#676048',[18,358,0,0]);
 }
}
Y.JingchunPondBank={emit};
})(YY);
