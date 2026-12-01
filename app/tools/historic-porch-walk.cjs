'use strict';

// Centre, transverse and outward axes of the four photographed exterior
// entrances. Cai's actual front is slightly skewed against its building axis.
function frame(id,origin,across,out,half,toe,door) {
  const det=across[0]*out[1]-across[1]*out[0];
  const point=(u,s)=>[origin[0]+u*across[0]+s*out[0],origin[1]+u*across[1]+s*out[1]];
  const local=p=>{
    const x=p[0]-origin[0],z=p[2]-origin[1];
    return [(x*out[1]-z*out[0])/det,(z*across[0]-x*across[1])/det];
  };
  return {id,half,toe,door,point,local};
}
const angle=Math.atan2(-.277,19.857),cu=Math.cos(angle),su=Math.sin(angle);
const cb=Math.cos(.00792),sb=Math.sin(.00792);
const bei=(x,z)=>[-94.051+x*cb+z*sb,-238.7355-x*sb+z*cb];
const cai=frame(109,[-203.231,-207.107],[16.526/16.529136,-.322/16.529136],[.02393,.99975],1.6,1.02,-2.38);
const jun=frame(111,[-151.5105,-212.5035],[cu,su],[-su,cu],1.75,1.73,-4.12);
const south=frame(112,bei(0,25.875),[cb,-sb],[sb,cb],1.75,1.935,-4.19);
const west=frame(112,bei(-9.575,-1.85),[sb,cb],[-cb,sb],1.75,2.29,-.485);
const sites=[cai,jun,south,west];
const steps=new Map([['caizhai109-body163-steps',cai],['jun111-steps-box',jun],
  ['bei112-south-step',south],['bei112-west-step',west]]);
const slabs=new Map([['caizhai109-body163-base',[cai]],['jun111-base-top',[jun]],
  ['caizhai109-body163-threshold',[cai]],['bei112-stone-platform',[south,west]]]);
const barriers=new Map([['caizhai109-body163-step-cheeks',cai],['caizhai109-body163-door-panel',cai],
  ['caizhai109-body163-door-glass',cai],['caizhai109-body163-door-meeting',cai],
  ['jun111-south-recess-openings-box',jun],['bei112-west-door',west],['bei112-south-door',south]]);
function areas() {
  return sites.map(f=>{
    // Narrow to the open central bay under the colonnade. The rest of each
    // footprint stays solid, including the rooms beyond the closed leaves.
    const h=f.half-.007,t=f.toe-.007;
    const ring=[[-h,t],[h,t],[h,.23],[.98,.23],[.98,f.door-.15],[-.98,f.door-.15],[-.98,.23],[-h,.23],[-h,t]];
    return {pickId:f.id,ring:ring.map(([u,s])=>f.point(u,s))};
  });
}
function clip(poly,dist) {
  const out=[];
  for(let i=0;i<poly.length;i++){
    const a=poly[i],b=poly[(i+1)%poly.length],da=dist(a),db=dist(b);
    if(da>=0)out.push(a);
    if((da<0)!==(db<0)){
      const t=da/(da-db);
      out.push(a.map((v,j)=>v+t*(b[j]-v)));
    }
  }
  return out;
}
function landing(f,tri,floor) {
  // Bound inherited building-sized platform solids to the centre passage.
  // Include the .225 m outside lip where the west top tread meets the sill.
  let p=tri;
  for(const [k,edge,sign] of [[0,-.98,1],[0,.98,-1],[1,f.door-.15,1],[1,.235,-1]])
    p=clip(p,q=>(f.local(q)[k]-edge)*sign);
  for(let i=2;i<p.length;i++)floor(f.id,[p[0],p[i-1],p[i]]);
}
function collect(key,geometry,rows,Y,floor,wall) {
  const tread=steps.get(key),slab=slabs.get(key),block=barriers.get(key);
  const site=tread||block||slab?.[0];
  if(!site)return;
  const v=geometry().v;
  for(let i=0;i<rows.length;i+=28){
    if(rows[i+21]!==site.id)continue;
    const mat=rows[i+20],m=rows.subarray(i,i+16);
    if(block===jun&&(mat!==6||Math.abs(m[5]-3.27)>.002))continue;
    for(let j=0;j<v.length;j+=24){
      const tri=[0,8,16].map(k=>Y.M.apply(m,[v[j+k],v[j+k+1],v[j+k+2],1]).slice(0,3));
      const n=Y.M.cross(Y.M.sub(tri[1],tri[0]),Y.M.sub(tri[2],tri[0])),len=Math.hypot(...n);
      if(len<1e-10)continue;
      if(block){
        if(Math.abs(n[1])<.01*len)wall(site.id,tri);
      }else if(n[1]>.99*len){
        if(tread)floor(tread.id,tri);
        else for(const f of slab)landing(f,tri,floor);
      }else if(tread&&Math.abs(n[1])<.01*len){
        const us=tri.map(p=>tread.local(p)[0]);
        if(Math.max(...us)-Math.min(...us)<.003)wall(site.id,tri);
      }
    }
  }
}
// The west door photograph shows the threshold below the two flanking stone
// caps. Its height is fitted from the relative sill, pavement and cap levels.
const westSill=.405,westHalfOpening=1.25;
function platformGeometry(G){
  const W=19.15,D=51.75,SW=W/2,porch=3.7,B=.86;
  const g=G.box(),v=g.v,top=.5,low=westSill/B-.5;
  // Work in the original unit box so the building keeps its instance, datum
  // and existing UV mapping on the undisturbed top and west facade.
  const front=-.5,back=(-SW+.68)/(W+.45);
  const z0=(-porch/2-westHalfOpening)/(D+.45),z1=(-porch/2+westHalfOpening)/(D+.45);
  g.v=[];
  for(let i=0;i<v.length;i+=24)if(v[i+3]>-.99&&v[i+4]<.99)g.v.push(...v.slice(i,i+24));
  function face(a,b,c,d,uv){
    for(const tri of [[a,b,c],[a,c,d]])g.tri(...tri,tri.map(uv));
  }
  const flat=([x,y,z])=>[x+.5,.5-z],end=([x,y,z])=>[z+.5,y+.5];
  const deck=(l,r,n,s,y)=>face([l,y,s],[r,y,s],[r,y,n],[l,y,n],flat);
  const west=(x,n,s,b,t)=>face([x,b,n],[x,b,s],[x,t,s],[x,t,n],end);
  deck(front,.5,-.5,z0,top);deck(front,.5,z1,.5,top);deck(back,.5,z0,z1,top);
  deck(front,back,z0,z1,low);
  west(front,-.5,z0,-.5,top);west(front,z1,.5,-.5,top);west(front,z0,z1,-.5,low);
  west(back,z0,z1,low,top);
  const side=([x,y])=>[x+.5,y+.5];
  face([front,low,z0],[back,low,z0],[back,top,z0],[front,top,z0],side);
  face([back,low,z1],[front,low,z1],[front,top,z1],[back,top,z1],side);
  return g;
}
// Derive these geometry and instance changes from the retained base scene.
function fitGeometry(key,geometry,rows,Y) {
  if(key==='caizhai109-body163-steps'||key==='caizhai109-body163-step-cheeks') {
    if(rows.length!==28||rows[21]!==109)return null;
    // The rigid hall datum leaves the whole first stone about 34 mm above
    // the graded lawn. Fit its bedding and share the rise between the three
    // existing treads, retaining their widths, noses and the porch top.
    const terrain=Y.CampusTerrain,toe=cai.point(0,cai.toe);
    const start=terrain.ground(...toe)+.02-terrain.objectHeight(109,...toe);
    const bed=Math.min(...[-1.9,1.9].map(u=>terrain.ground(...cai.point(u,cai.toe))-.005-terrain.objectHeight(109,...toe)));
    const g=geometry(),v=Float32Array.from(g.v),cheek=key.endsWith('cheeks')?.16:0;
    for(let i=1;i<v.length;i+=8){
      if(Math.abs(v[i])<1e-6){v[i]=bed;continue;}
      const step=Math.round((v[i]-cheek)/.24);
      if(step>=1&&step<=3)v[i]=start+(.72-start)*step/3+cheek;
    }
    return {...g,v};
  }
  if(key!=='bei112-stone-platform'||rows.length!==28||rows[21]!==112)return null;
  const v=platformGeometry(Y.Geo).v;
  return {...geometry(),v:Float32Array.from(v)};
}
function fitRows(key,rows,Y) {
  if(!['bei112-west-step','bei112-west-door','bei112-joint263-leaf-joint'].includes(key))return false;
  let changed=false;
  for(let i=0;i<rows.length;i+=28){
    if(rows[i+21]!==112)continue;
    const h=rows[i+5],sill=westSill,delta=.86-sill;
    // Retain upper head and photo-fitted width. Only the two narrow jamb
    // seams extending down the sides of the leaf need to reach the new sill.
    if(key==='bei112-west-step'){
      const level=Math.round(h/(.86/3));
      if(level<1||level>3||Math.abs(h-level*.86/3)>.001)continue;
      rows[i+5]=sill*level/3;
      rows[i+13]+=(rows[i+5]-h)/2;
    }else{
      if(Math.abs(h-(key==='bei112-west-door'?2.64:2.65))>.001)continue;
      rows[i+5]=h+delta;rows[i+13]-=delta/2;
    }
    changed=true;
  }
  return changed;
}
module.exports={collect,areas,fitGeometry,fitRows};
