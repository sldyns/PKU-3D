/* YanyuanCore Occlusion: Conservative 96x56 CPU depth rasterizer shared by PKU-3D and PKU-GTA. */
(function(Y){'use strict';
 const Core=(Y.YanyuanCore=Y.YanyuanCore||{});
 const W=96,H=56,CELL=64;

 class DepthView{
  constructor(){this.z=new Float32Array(W*H);this.x=new Float64Array(4);this.y=new Float64Array(4);this.vp=null;}
  raster(f){
   const m=this.vp,x=this.x,y=this.y;
   const sides=f[6]===f[9]&&f[7]===f[10]&&f[8]===f[11]?3:4;
   let far=0,minX=W,maxX=0,minY=H,maxY=0;
   for(let k=0;k<sides;k++){
    const a=f[k*3],b=f[k*3+1],c=f[k*3+2],w=m[3]*a+m[7]*b+m[11]*c+m[15];
    if(w<.8||w>290)return;
    far=Math.max(far,w);
    x[k]=((m[0]*a+m[4]*b+m[8]*c+m[12])/w+1)*W*.5;
    y[k]=((m[1]*a+m[5]*b+m[9]*c+m[13])/w+1)*H*.5;
    minX=Math.min(minX,x[k]);maxX=Math.max(maxX,x[k]);minY=Math.min(minY,y[k]);maxY=Math.max(maxY,y[k]);
   }
   const x0=Math.max(0,Math.ceil(minX)),x1=Math.min(W-1,Math.floor(maxX)-1),y0=Math.max(0,Math.ceil(minY)),y1=Math.min(H-1,Math.floor(maxY)-1);
   if(x1<x0||y1<y0)return;
   const sign=Math.sign((x[1]-x[0])*(y[2]-y[0])-(y[1]-y[0])*(x[2]-x[0]));if(!sign)return;
   for(let py=y0;py<=y1;py++){
    let lo=x0,hi=x1;
    for(let j=0;j<sides&&lo<=hi;j++){
     const k=(j+1)%sides,dx=(x[k]-x[j])*sign,dy=(y[k]-y[j])*sign;
     const k0=dx*(py-y[j])+dy*x[j]+Math.min(0,dx)-Math.max(0,dy)-.001;
     if(dy>.00001)hi=Math.min(hi,Math.floor(k0/dy));
     else if(dy<-.00001)lo=Math.max(lo,Math.ceil(k0/dy));
     else if(k0<0)hi=lo-1;
    }
    for(let ix=py*W+lo,end=py*W+hi;ix<=end;ix++)if(far<this.z[ix])this.z[ix]=far;
   }
  }
  hides(b){
   const m=this.vp,x=(b[0]+b[3])*.5,y=(b[1]+b[4])*.5,z=(b[2]+b[5])*.5;
   const rx=x-b[0]+.05,ry=y-b[1]+.05,rz=z-b[2]+.05;
   const w=m[3]*x+m[7]*y+m[11]*z+m[15],dw=Math.abs(m[3])*rx+Math.abs(m[7])*ry+Math.abs(m[11])*rz,near=w-dw;
   if(near<2)return false;
   const u=(m[0]*x+m[4]*y+m[8]*z+m[12])/w,v=(m[1]*x+m[5]*y+m[9]*z+m[13])/w;
   const du=(Math.abs(m[0])*rx+Math.abs(m[4])*ry+Math.abs(m[8])*rz+Math.abs(u)*dw)/near;
   const dv=(Math.abs(m[1])*rx+Math.abs(m[5])*ry+Math.abs(m[9])*rz+Math.abs(v)*dw)/near;
   const x0=Math.max(0,Math.floor((1+u-du)*W*.5)),x1=Math.min(W-1,Math.floor((1+u+du)*W*.5));
   const y0=Math.max(0,Math.floor((1+v-dv)*H*.5)),y1=Math.min(H-1,Math.floor((1+v+dv)*H*.5));
   if(x0>x1||y0>y1)return false;
   const zb=this.z,lim=near-.12;
   if(zb[y0*W+x0]>=lim||zb[y0*W+x1]>=lim||zb[y1*W+x0]>=lim||zb[y1*W+x1]>=lim||zb[((y0+y1)>>1)*W+((x0+x1)>>1)]>=lim)return false;
   for(let j=y0;j<=y1;j++)for(let i=x0;i<=x1;i++)if(zb[j*W+i]>=lim)return false;
   return true;
  }
 }

 class Occlusion{
  constructor(vertices){
   this.cells=new Map();this.passes=new Map();this.bounds=new WeakMap();
   for(let i=0;i<vertices.length;i+=12){
    const p=vertices.subarray(i,i+12),x=(p[0]+p[3]+p[6]+p[9])/4,z=(p[2]+p[5]+p[8]+p[11])/4;
    const key=Math.floor(x/CELL)+','+Math.floor(z/CELL);
    let list=this.cells.get(key);if(!list){list=[];this.cells.set(key,list);}
    list.push(p);
   }
  }
  forView(context){
   const {slot,vp,lodEye}=context;
   if(context.state?.distantDetail||context.state?.isolate||context.state?.explode)return null;
   if(slot!==0&&slot!==3)return null;
   // High aerial overviews see over walls; skip CPU wall rasterization above 95m.
   if(lodEye&&lodEye[1]-(context.waterLevel||0)>95)return null;
   let view=this.passes.get(slot);if(!view){view=new DepthView();this.passes.set(slot,view);}
   if(view.vp===vp)return view;
   view.vp=vp;view.z.fill(Infinity);
   const [cx,,cz]=lodEye,c=Math.floor(cx/CELL),r=Math.floor(cz/CELL);
   for(let x=c-3;x<=c+3;x++)for(let z=r-3;z<=r+3;z++){
    const faces=this.cells.get(x+','+z);if(!faces)continue;
    for(const face of faces){
     if(slot===3&&Math.min(face[1],face[4],face[7],face[10])<=context.waterLevel+.02)continue;
     view.raster(face);
    }
   }
   return view;
  }
  hidden(b,view){
   if(!view||b.animated||b.waterMaterial||b.materials?.has(4)||b.qualityRole==='tree')return false;
   let box=this.bounds.get(b);
   if(box===undefined){
    const sp=b.spatial,a=[Infinity,Infinity,Infinity,-Infinity,-Infinity,-Infinity];
    for(let j=0;j<sp.length;j+=5)for(let k=0;k<3;k++){a[k]=Math.min(a[k],sp[j+k]-sp[j+3]);a[k+3]=Math.max(a[k+3],sp[j+k]+sp[j+3]);}
    box=Math.max(a[3]-a[0],a[4]-a[1],a[5]-a[2])<250?a:null;this.bounds.set(b,box);
   }
   return !!box&&view.hides(box);
  }
 }

 Core.Occlusion=Occlusion;
})(YY);
