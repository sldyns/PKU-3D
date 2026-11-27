'use strict';

// November 2026 street-office photographs register the asphalt between the
// dining hall's curved west facade and the circular stair windows of No. 59.
// Keep the existing mapped width. The northern limit bounds the photographed
// reach; it does not locate a surveyed construction joint or a shelter post.
const sourceKey='footpaths-pond-ground-cut-6',asphaltKey='changchun-dining-west-asphalt';
const way='way/1150086655',southNode=[-555.108,-47.823],northNode=[-560.531,-85.130],start=18;
function partition(geometry,network){
 const edge=network.edges.find(e=>e.source===way&&e.points.length===2&&
  e.points.every(([x,z],i)=>Math.hypot(x-[northNode,southNode][i][0],z-[northNode,southNode][i][1])<.01));
 if(!edge||edge.w!==2.4)throw Error('Review the mapped Changchun dining west aisle');
 const [a,b]=edge.points,ux=(b[0]-a[0])/edge.length,uz=(b[1]-a[1])/edge.length,half=edge.w/2;
 const station=(x,z)=>(x-a[0])*ux+(z-a[1])*uz;
 const offset=(x,z)=>(z-a[1])*ux-(x-a[0])*uz;
 const minX=Math.min(a[0],b[0])-half-1,maxX=Math.max(a[0],b[0])+half+1;
 const minZ=Math.min(a[1],b[1])-half-1,maxZ=Math.max(a[1],b[1])+half+1;
 const input=geometry.v,parts=[];
 for(let i=0;i<input.length;i+=24){
  const x=input[i],z=input[i+2];
  if(x<minX||x>maxX||z<minZ||z>maxZ)continue;
  const tri=[0,8,16].map(j=>input.subarray(i+j,i+j+8));
  const stations=tri.map(p=>station(p[0],p[2]));
  if(Math.min(...stations)<-.005||Math.max(...stations)<=start||Math.max(...stations)>edge.length+half||
     tri.some(p=>Math.abs(offset(p[0],p[2]))>half+.005))continue;
  const north=[],south=[];
  for(let j=0;j<3;j++){
   const k=(j+2)%3,p=tri[k],r=tri[j],s=stations[k],t=stations[j];
   if((s<start)!==(t<start)){
    // Orient shared edges identically before interpolating all eight words.
    const lo=s<t?p:r,hi=s<t?r:p,f=(start-Math.min(s,t))/Math.abs(t-s);
    const crossing=lo.map((n,axis)=>n+(hi[axis]-n)*f);
    north.push(crossing);south.push(crossing);
   }
   (t<start?north:south).push(r);
  }
  parts.push({at:i,north:fan(north),south:fan(south)});
 }
 if(parts.length!==4)throw Error('Review the delivered triangles at the Changchun dining aisle');
 const kept=new Float32Array(input.length+parts.reduce((n,p)=>n+p.north.length-24,0));
 let read=0,write=0;const asphalt=[];
 for(const p of parts){
  kept.set(input.subarray(read,p.at),write);write+=p.at-read;
  kept.set(p.north,write);write+=p.north.length;read=p.at+24;
  asphalt.push(...p.south);
 }
 kept.set(input.subarray(read),write);
 return {path:{...geometry,v:kept},asphalt:{v:Float32Array.from(asphalt),detailWidth:geometry.detailWidth||0}};
}
function fan(polygon){
 const out=[];
 for(let j=2;j<polygon.length;j++)out.push(...polygon[0],...polygon[j-1],...polygon[j]);
 return out;
}
module.exports={sourceKey,asphaltKey,partition};
