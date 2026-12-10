/* YanyuanCore TerrainRanges: Frustum-guarded hierarchical draw-range tree shared by PKU-3D and PKU-GTA. */
(function(Y){'use strict';
 const Core=(Y.YanyuanCore=Y.YanyuanCore||{});

 class TerrainRanges{
  constructor(pack,engine){
   this.trees=new WeakMap();
   if(!pack||!Number.isSafeInteger(pack.span)||pack.span<=0||pack.span%3)return;
   for(const [key,{hash,count,boxes}] of Object.entries(pack.meshes||{})){
    const b=engine.buckets.get(key),size=Math.ceil(count/pack.span);
    if(!b||b.resource.hash!==hash||b.count!==1||b.vertexCount!==count||b.data[22]!==0||
       !size||boxes.length!==size*6||!boxes.every(Number.isSafeInteger))continue;
    let leaves=1;while(leaves<size)leaves*=2;
    const bounds=new Float32Array(leaves*2*6);
    for(let i=0;i<size;i++)for(let k=0;k<6;k++)bounds[(leaves+i)*6+k]=boxes[i*6+k]/8;
    for(let i=size;i<leaves;i++)bounds.set([Infinity,Infinity,Infinity,-Infinity,-Infinity,-Infinity],(leaves+i)*6);
    for(let i=leaves-1;i>0;i--){
     for(let k=0;k<6;k++){
      const child=i*12+k;
      bounds[i*6+k]=k<3?Math.min(bounds[child],bounds[child+6]):Math.max(bounds[child],bounds[child+6]);
     }
    }
    this.trees.set(b,{bounds,leaves,count,span:pack.span});
   }
  }
  visible(b,planes,slot,state){
   if(slot!==0||state.distantDetail||state.explode||state.meshCulling===false)return null;
   const tree=this.trees.get(b);if(!tree)return null;
   const {bounds,leaves,count,span}=tree,ranges=[];
   const saved=tree.planes;
   if(saved?.length===planes.length&&planes.every((p,i)=>{
    const last=saved[i],dx=last[0]-p[0],dy=last[1]-p[1],dz=last[2]-p[2],offset=last[3]-p[3];
    const min=dx*bounds[dx>=0?6:9]+dy*bounds[dy>=0?7:10]+dz*bounds[dz>=0?8:11]+offset;
    const max=dx*bounds[dx>=0?9:6]+dy*bounds[dy>=0?10:7]+dz*bounds[dz>=0?11:8]+offset;
    return min>=.001&&max<=2*last[4];
   }))return tree.ranges;
   if(planes.length>30)return null;
   const guarded=planes.map(([x,y,z,w])=>{const margin=3*Math.hypot(x,y,z);return [x,y,z,w+margin,margin];});
   function visit(node,first,length,mask){
    if(first>=count)return;
    const a=node*6;
    for(let j=0;mask&&j<guarded.length;j++){
     const bit=1<<j;if(!(mask&bit))continue;
     const [x,y,z,w]=guarded[j];
     const highX=x>=0?3:0,highY=y>=0?4:1,highZ=z>=0?5:2;
     if(x*bounds[a+highX]+y*bounds[a+highY]+z*bounds[a+highZ]+w<0)return;
     const lowX=x>=0?0:3,lowY=y>=0?1:4,lowZ=z>=0?2:5;
     if(x*bounds[a+lowX]+y*bounds[a+lowY]+z*bounds[a+lowZ]+w>=0)mask&=~bit;
    }
    if(mask&&node<leaves){
     const half=length/2;
     visit(node*2,first,half,mask);visit(node*2+1,first+half,half,mask);
    }else{
     const end=Math.min(count,first+length),last=ranges[ranges.length-1];
     if(last&&first-last[0]-last[1]<=span)last[1]=end-last[0];
     else ranges.push([first,end-first]);
    }
   }
   visit(1,0,span*leaves,(1<<planes.length)-1);
   tree.planes=guarded;tree.ranges=ranges;
   return ranges;
  }
 }

 Core.TerrainRanges=TerrainRanges;
})(YY);
