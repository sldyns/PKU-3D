/* YanyuanCore SceneryPipeline: Unified meshopt LODs + Occlusion + TerrainRanges + Districts
   consumed directly by both PKU-3D and PKU-GTA. */
(function(Y){'use strict';
 const Core=(Y.YanyuanCore=Y.YanyuanCore||{});

 class SceneryPipeline{
  constructor(engine){
   this.scratch=new Float32Array(0);this.levels=new Uint8Array(0);
   this.engine=engine;this.records=null;this.views=[];this.byBucket=new WeakMap();
   this.walls=null;this.terrain=null;this.batches=null;this.buffer=null;
  }
  async loadEarly(rootUrl,current=()=>!this.engine.disposed){
   const e=this.engine;
   if(typeof fetch!=='function'||(typeof location==='object'&&location.protocol==='file:'))return;
   const root=typeof rootUrl==='string'?new URL(rootUrl,document.baseURI):rootUrl;
   const load=async(name,method)=>{try{const r=await fetch(new URL(name,root));return r.ok?r[method]():null;}catch{return null;}};
   const loadGz=async(name)=>{
    if(typeof DecompressionStream!=='function')return null;
    try{
     const r=await fetch(new URL(name,root));if(!r.ok)return null;
     const buf=await r.arrayBuffer(),u8=new Uint8Array(buf);
     if(u8.length>=2&&u8[0]===31&&u8[1]===139)return await new Response(new Blob([u8]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
     return buf;
    }catch{return null;}
   };
   const invalidate=()=>{e.visibilityCaches?.clear();e.lastReflection=-1;};
   const scene=Y.SCENE_PACKAGE46?.sourceHash;if(!scene)return;
   const [walls,terrain]=await Promise.all([this.walls?null:loadGz('walls.bin.gz').then(b=>b||load('walls.bin','arrayBuffer')),this.terrain?null:load('terrain.json','json')]);
   if(!current())return;
   if(!this.walls&&walls&&walls.byteLength%48===0&&Core.Occlusion)this.walls=new Core.Occlusion(new Float32Array(walls));
   if(!this.terrain&&terrain?.scene===scene&&Core.TerrainRanges)this.terrain=new Core.TerrainRanges(terrain,e);
   if(this.walls||this.terrain)invalidate();
   if(!this.batches&&Core.Districts){
    const batches=await Core.Districts.load(e,root);
    if(!current()){batches?.dispose();return;}
    if(batches){this.batches=batches;invalidate();}
   }
  }
  async loadDetails(rootUrl,current=()=>!this.engine.disposed,regional=null){
   const e=this.engine,g=e.gl;
   if(typeof fetch!=='function'||(typeof location==='object'&&location.protocol==='file:'))return;
   const root=typeof rootUrl==='string'?new URL(rootUrl,document.baseURI):rootUrl;
   const load=async(name,method)=>{
    try{const r=await fetch(new URL(name,root));return r.ok?r[method]():null;}catch{return null;}
   };
   const loadGz=async(name)=>{
    if(typeof DecompressionStream!=='function')return null;
    try{
     const r=await fetch(new URL(name,root));
     if(!r.ok)return null;
     const buf=await r.arrayBuffer();
     const u8=new Uint8Array(buf);
     if(u8.length>=2&&u8[0]===31&&u8[1]===139)return await new Response(new Blob([u8]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
     return buf;
    }catch{return null;}
   };
   const waitIdle=async()=>{
    for(let w=0;w<40&&e.state?.interacting&&current();w++)await new Promise(r=>setTimeout(r,60));
   };
   const invalidate=()=>{e.visibilityCaches?.clear();e.lastReflection=-1;};
   const scene=Y.SCENE_PACKAGE46?.sourceHash;if(!scene)return;
   if(!this.walls||!this.terrain){
    const [walls,terrain]=await Promise.all([this.walls?null:loadGz('walls.bin.gz').then(b=>b||load('walls.bin','arrayBuffer')),this.terrain?null:load('terrain.json','json')]);
    if(!current())return;
    if(!this.walls&&walls&&walls.byteLength%48===0&&Core.Occlusion)this.walls=new Core.Occlusion(new Float32Array(walls));
    if(!this.terrain&&terrain?.scene===scene&&Core.TerrainRanges)this.terrain=new Core.TerrainRanges(terrain,e);
    if(this.walls||this.terrain)invalidate();
   }

   const catalog=regional?regional.lod:await load('catalog.json','json');
   if(!catalog||!current()||(!regional&&catalog.scene!==scene))return;
   const indices=async()=>{
    if(!regional){
     const v3=await loadGz('indices-v3.bin.gz');
     if(v3&&v3.byteLength>=12){
      try{
       const dv=new DataView(v3),u8=new Uint8Array(v3);
       if(dv.getUint32(0,true)===0x33584449&&dv.getUint32(4,true)===catalog.bytes){
        const decUrl=new URL('../scene/meshopt_decoder.js',root).href;
        const mod=await (Core._meshoptMod||(Core._meshoptMod=import(decUrl).then(async m=>{await m.MeshoptDecoder.ready;return m.MeshoptDecoder;})));
        const spans=dv.getUint32(8,true),out=new Uint8Array(catalog.bytes);
        let pos=12;
        for(let si=0;si<spans;si++){
         const off=dv.getUint32(pos,true),cnt=dv.getUint32(pos+4,true),w=u8[pos+8],mode=u8[pos+9],encLen=dv.getUint32(pos+12,true);pos+=16;
         if(mode===1)mod.decodeIndexBuffer(out.subarray(off,off+cnt*w),cnt,w,u8.subarray(pos,pos+encLen));
         else out.set(u8.subarray(pos,pos+encLen),off);
         pos+=encLen;
        }
        return out.buffer;
       }
      }catch{}
     }
     const v2=await loadGz('indices-v2.bin.gz');
     if(v2&&v2.byteLength===catalog.bytes&&v2.byteLength%2===0){
      const src=new Uint8Array(v2),n=src.length>>>1,out=new Uint16Array(n);
      let prev=0;
      for(let i=0;i<n;i++){
       const z=src[i]|(src[n+i]<<8);
       prev=(prev+((z>>>1)^-(z&1)))&0xffff;
       out[i]=prev;
      }
      return out.buffer;
     }
     return load('indices.bin','arrayBuffer');
    }
    try{
     const r=await fetch(new URL(catalog.file,new URL(regional.base,document.baseURI)));
     return r.ok&&r.body?new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer():null;
    }catch{return null;}
   };
   const data=await indices();
   if(!data||data.byteLength!==catalog.bytes||!current())return;
   const bytes=new Uint8Array(data);
   await waitIdle();if(!current())return;
   this.buffer=g.createBuffer();g.bindVertexArray(null);g.bindBuffer(g.ELEMENT_ARRAY_BUFFER,this.buffer);
   g.bufferData(g.ELEMENT_ARRAY_BUFFER,bytes.length,g.STATIC_DRAW);
   for(let offset=0;offset<bytes.length;offset+=524288){
    await waitIdle();if(!current())return;
    g.bindVertexArray(null);g.bindBuffer(g.ELEMENT_ARRAY_BUFFER,this.buffer);
    g.bufferSubData(g.ELEMENT_ARRAY_BUFFER,offset,bytes.subarray(offset,offset+524288));
    if(offset+524288<bytes.length){
     await new Promise(requestAnimationFrame);
     if(!current())return;
    }
   }
   g.bindBuffer(g.ELEMENT_ARRAY_BUFFER,null);this.records=catalog.records;
   this._lodRawData=data;
   await this.attachMegaLod(current);
   if(!current())return;
   invalidate();

   if(regional||!Core.Districts||this.batches)return;
   const batches=await Core.Districts.load(e,root);
   if(!current()){batches?.dispose();return;}
   this.batches=batches;invalidate();
  }
  async attachMegaLod(current=()=>!this.engine.disposed){
   const e=this.engine,g=e.gl,mega=e.megaArena,data=this._lodRawData;
   if(!this.records||!data||!mega?.ready||!mega._rawIndices||this._megaLodAttached)return;
   this._megaLodAttached=true;
   const rawIdx=mega._rawIndices;mega._rawIndices=null;this._lodRawData=null;
   const yieldSlice=()=>new Promise(resolve=>setTimeout(resolve,0));
   const waitIdle=async()=>{for(let w=0;w<40&&e.state?.interacting&&current();w++)await new Promise(r=>setTimeout(r,50));};
   this._megaLodQueue=[];
   for(const v of this.views){
    if(v._lodSrc&&v.megaCount===0&&v._lodSrc.owner.megaVertBase>=0){
     const {owner,offset,count,width}=v._lodSrc;
     if(owner._staticRecord&&!v._staticRecord)v._staticRecord={offset:owner._staticRecord.offset,count:owner._staticRecord.count,staticBuffer:owner._staticRecord.staticBuffer,vao:null};
     this._megaLodQueue.push({view:v,owner,offset,count,width});
    }
   }
   let cp=performance.now(),bi=0;
   for(const b of e.buckets.values()){
    if(b.megaCount>0)this.prepare(b);
    if((++bi&127)===0&&performance.now()-cp>8){await yieldSlice();if(!current()||e.megaArena!==mega)return;cp=performance.now();}
   }
   if(this._megaLodQueue.length){
    let extra=0;for(const q of this._megaLodQueue)extra+=q.count;
    const merged=new Uint32Array(rawIdx.length+extra);merged.set(rawIdx,0);
    let cur=rawIdx.length;const pendingMeta=[];
    cp=performance.now();
    for(let qi=0;qi<this._megaLodQueue.length;qi++){
     const {view,owner,offset,count,width}=this._megaLodQueue[qi];
     const base=owner.megaVertBase;
     if(width===2){const s=new Uint16Array(data,offset,count);for(let i=0;i<count;i++)merged[cur+i]=base+s[i];}
     else{const s=new Uint32Array(data,offset,count);for(let i=0;i<count;i++)merged[cur+i]=base+s[i];}
     pendingMeta.push([view,owner,base,cur*4,count]);
     cur+=count;
     if((qi&31)===31&&performance.now()-cp>8){await yieldSlice();if(!current()||e.megaArena!==mega)return;cp=performance.now();}
    }
    const mergedBytes=new Uint8Array(merged.buffer,merged.byteOffset,merged.byteLength);
    await waitIdle();if(!current()||e.megaArena!==mega)return;
    const nextIb=g.createBuffer();
    if(nextIb){
     g.bindVertexArray(null);g.bindBuffer(g.ELEMENT_ARRAY_BUFFER,nextIb);
     g.bufferData(g.ELEMENT_ARRAY_BUFFER,mergedBytes.byteLength,g.STATIC_DRAW);
     const SLICE=1024*1024;
     let uploaded=0;
     for(let off=0;off<mergedBytes.byteLength;off+=SLICE){
      await waitIdle();if(!current()||e.megaArena!==mega){g.deleteBuffer(nextIb);return;}
      g.bindVertexArray(null);g.bindBuffer(g.ELEMENT_ARRAY_BUFFER,nextIb);
      const len=Math.min(SLICE,mergedBytes.byteLength-off);
      g.bufferSubData(g.ELEMENT_ARRAY_BUFFER,off,mergedBytes.subarray(off,off+len));
      uploaded+=len;
      if(off+SLICE<mergedBytes.byteLength){
       if(uploaded>=4*1024*1024){uploaded=0;g.flush?.();await (typeof requestAnimationFrame==='function'?new Promise(requestAnimationFrame):yieldSlice());}
       else await yieldSlice();
       if(!current()||e.megaArena!==mega){g.deleteBuffer(nextIb);return;}
      }
     }
     g.bindVertexArray(mega.vao);g.bindBuffer(g.ELEMENT_ARRAY_BUFFER,nextIb);
     g.bindVertexArray(null);g.bindBuffer(g.ELEMENT_ARRAY_BUFFER,null);
     const oldIb=mega.ib;mega.ib=nextIb;if(oldIb)g.deleteBuffer(oldIb);
     for(const [view,owner,base,offBytes,count] of pendingMeta){
      view.megaSlot=owner.megaSlot;view.megaRow=owner.megaRow;view.megaVertBase=base;view.megaOffsetBytes=offBytes;view.megaCount=count;view.megaInstCount=owner.megaInstCount;view.megaResource=view.resource;
      if(owner._staticRecord&&!view._staticRecord)view._staticRecord={offset:owner._staticRecord.offset,count:owner._staticRecord.count,staticBuffer:owner._staticRecord.staticBuffer,vao:null};
     }
     mega._activePlan=null;mega._activePlan2=null;mega._activePlan3=null;
     e.visibilityCaches?.clear();e.lastReflection=-1;
    }
   }
   this._megaLodQueue=null;
  }
  prepare(b){
   if(b._scPipe===this&&b._scSelf===b)return b._scOpt;
   if(this.byBucket.has(b)){const c=this.byBucket.get(b);b._scPipe=this;b._scSelf=b;b._scOpt=c;return c;}
   const key=b.qualityKey||'';
   if(key.includes('-pond-ground-cut-')||/^(?:ground-plate|geographic-basemap|campus-land|mapped-green|lawn-|roads-|footpaths-|road-plazas|water-edge|site-verge-campus-|site-walk-campus-)/.test(key)){
    this.byBucket.set(b,null);b._scPipe=this;b._scSelf=b;b._scOpt=null;return null;
   }
   const r=b.resource,entry=this.records?.[r.hash];
   let choice=null;
   const leaves=(b.uniformMaterial===45||b.uniformMaterial===46)&&/leaves|crown|spray|shrub|groundcover|hedge|needle|foliage/.test(key);
   const roofTiles=/roof.*(?:tile|rib|course|ridge)|(?:tile|rib|course).*roof|tile-(?:ribs|courses|rows)/i.test(key);
   const trunk=b.qualityRole==='tree'&&b.uniformMaterial===6&&b.lodViews?.length===3&&key.endsWith('-wood');
   if((b.qualityRole!=='tree'||trunk)&&entry&&!r.page208&&!b.animated&&(b.primaryOpaque||leaves)&&!b.escalatorTreads){
    const makeView=(offset,count,width)=>{
     const resource=Object.assign(Object.create(r),{indexBuffer:this.buffer,indexType:width===2?'uint16':'uint32',indexByteOffset:offset,indexByteOffset208:0,vertexCount:count,ranges:null});
     const view=Object.assign(Object.create(b),{resource,vertexCount:count,passes:new Map(),lodViews:null,rangeAccept:null,worldRanges:null,rangeBounds:null,distantRoofFit:null,_staticEntry:null,_staticRecord:b._staticRecord?{offset:b._staticRecord.offset,count:b._staticRecord.count,staticBuffer:b._staticRecord.staticBuffer,vao:null}:null,_lodSrc:{owner:b,offset,count,width},megaCount:0,megaSlot:-1,megaRow:-1,megaOffsetBytes:0,megaInstCount:0});
     if(this._megaLodQueue&&b.megaVertBase>=0)this._megaLodQueue.push({view,owner:b,offset,count,width});
     this.views.push(view);return view;
    };
    const farEntry=trunk||entry.length===4?entry.slice(0,3):entry.slice(4,7);
    const reduced=makeView(...farEntry);
    if(trunk){
     choice={mid:b.lodViews[1],far:b.lodViews[2],midError:0,farError:0,tree:true,distantTrunk:reduced,trunkError:entry[3]};
    }else{
     const mid=entry.length===4?reduced:makeView(...entry.slice(0,3));
     choice={mid,far:reduced,midError:entry[3],farError:entry[7]??entry[3],leaves,roofTiles};
    }
   }else if(b.lodViews?.length===3){
    choice={mid:b.lodViews[1],far:b.lodViews[2],midError:0,farError:0,tree:b.qualityRole==='tree'};
   }
   if(choice){
    const box=[Infinity,Infinity,Infinity,-Infinity,-Infinity,-Infinity];
    let reach=0,maxScale=0,unitReach=0;
    for(let i=0,j=0;j<b.spatial.length;i+=28,j+=5){
     const d=b.data,sp=b.spatial,radius=sp[j+3];
     const instReach=Math.hypot(sp[j]-d[i+12],sp[j+1]-d[i+13],sp[j+2]-d[i+14])+radius;
     const instScale=Math.sqrt(d[i]*d[i]+d[i+1]*d[i+1]+d[i+2]*d[i+2]+d[i+4]*d[i+4]+d[i+5]*d[i+5]+d[i+6]*d[i+6]+d[i+8]*d[i+8]+d[i+9]*d[i+9]+d[i+10]*d[i+10]);
     reach=Math.max(reach,instReach);maxScale=Math.max(maxScale,instScale);
     if(instScale>1e-5)unitReach=Math.max(unitReach,instReach/instScale);
     for(let k=0;k<3;k++){box[k]=Math.min(box[k],sp[j+k]-radius);box[k+3]=Math.max(box[k+3],sp[j+k]+radius);}
    }
    Object.assign(choice,{box,reach,maxScale,unitReach});
   }
   this.byBucket.set(b,choice);b._scPipe=this;b._scSelf=b;b._scOpt=choice;return choice;
  }
  fastView(b,context){
   if(!this.records||(context.slot!==0&&context.slot!==2&&context.slot!==3)||context.state.distantDetail||context.state.isolate||context.state.explode)return undefined;
   if(context.state.selected&&b.ids?.has(context.state.selected))return undefined;
   const option=this.prepare(b);if(!option)return null;
   const [x,y,z]=context.lodEye,slotScale=context.slot===2?.45:(context.slot===3?.68:1),focal=context.focal*slotScale,scale=option.maxScale;
   const a=option.box,exact=b.count===1&&b.resource.waterLocalBox&&b.waterBoundSource===b.resource.waterLocalBox&&b.waterDrawBounds;
   const dx=exact?Math.max(0,Math.abs(x-exact[0])-exact[3]):Math.max(a[0]-x,x-a[3],0);
   const dy=exact?Math.max(0,Math.abs(y-exact[1])-exact[4]):Math.max(a[1]-y,y-a[4],0);
   const dz=exact?Math.max(0,Math.abs(z-exact[2])-exact[5]):Math.max(a[2]-z,z-a[5],0);
   const adaptive=this.engine?.gameAdaptive;
   const fineRelief=adaptive&&!option.leaves&&!option.tree&&b.count===1&&b.vertexCount>=18000&&option.midError*scale<=.025;
   const smallOrnament=b.count>4&&scale<=.15&&!option.leaves&&!option.tree;
   const localTier=fineRelief||(adaptive&&smallOrnament);
   const midFloor=localTier?3.5:smallOrnament?10:option.roofTiles?180:option.leaves?40:24;
   const farFloor=localTier?(smallOrnament?8:25):smallOrnament?22:option.roofTiles?280:option.leaves?120:70;
   const mid=Math.max(midFloor,option.midError*scale*focal*(localTier?2.2:1),option.tree?option.reach*focal/270:0);
   const trunkView=option.distantTrunk,farView=trunkView||option.far;
   const far=Math.max(mid+(localTier?4:22),trunkView&&!adaptive?85:farFloor,(trunkView?option.trunkError*(adaptive?.7:1.05):option.farError*(localTier?1.4:1/1.4))*scale*focal,option.tree?option.reach*focal/115:0);
   const boxDistance=dx*dx+dy*dy+dz*dz;
   if(boxDistance>far*far)return farView;
   if(b.count===1&&boxDistance>mid*mid)return option.mid;
   if(boxDistance<=(mid-option.reach)*(mid-option.reach)&&mid>option.reach)return b;
   return undefined;
  }
  select(b,context,count,stream,trackedLi=true,dataOmitted=false){
   if(!this.records||(context.slot!==0&&context.slot!==2&&context.slot!==3)||context.state.distantDetail||context.state.isolate||context.state.explode)return null;
   if(context.state.selected&&b.ids?.has(context.state.selected))return null;
   const option=this.prepare(b);if(!option)return null;
   const [x,y,z]=context.lodEye,slotScale=context.slot===2?.45:(context.slot===3?.68:1),focal=context.focal*slotScale,scale=option.maxScale;
   const a=option.box;
   const exact=b.count===1&&b.resource.waterLocalBox&&b.waterBoundSource===b.resource.waterLocalBox&&b.waterDrawBounds;
   const dx=exact?Math.max(0,Math.abs(x-exact[0])-exact[3]):Math.max(a[0]-x,x-a[3],0);
   const dy=exact?Math.max(0,Math.abs(y-exact[1])-exact[4]):Math.max(a[1]-y,y-a[4],0);
   const dz=exact?Math.max(0,Math.abs(z-exact[2])-exact[5]):Math.max(a[2]-z,z-a[5],0);
   const adaptive=this.engine?.gameAdaptive;
   const fineRelief=adaptive&&!option.leaves&&!option.tree&&b.count===1&&b.vertexCount>=18000&&option.midError*scale<=.025;
   const smallOrnament=b.count>4&&scale<=.15&&!option.leaves&&!option.tree;
   const localTier=fineRelief||(adaptive&&smallOrnament);
   const midFloor=localTier?3.5:smallOrnament?10:option.roofTiles?180:option.leaves?40:24;
   const farFloor=localTier?(smallOrnament?8:25):smallOrnament?22:option.roofTiles?280:option.leaves?120:70;
   const mid=Math.max(midFloor,option.midError*scale*focal*(localTier?2.2:1),option.tree?option.reach*focal/270:0);
   const trunkView=option.distantTrunk,farView=trunkView||option.far;
   const far=Math.max(mid+(localTier?4:22),trunkView&&!adaptive?85:farFloor,
    (trunkView?option.trunkError*(adaptive?.7:1.05):option.farError*(localTier?1.4:1/1.4))*scale*focal,
    option.tree?option.reach*focal/115:0);
   const boxDistance=dx*dx+dy*dy+dz*dz;
   if(boxDistance>far*far)return [{b:farView,count}];
   if(count===1&&b.count===1)return boxDistance>mid*mid?[{b:option.mid,count}]:null;
   const offset=stream.used,data=stream.data,liOff=offset/28;
   const li=trackedLi&&stream.trackLocalIdx&&stream.localIdx&&liOff+count<=stream.localIdx.length?stream.localIdx:null;
   const srcData=dataOmitted&&li?b.data:data;
   if(this.levels.length<count)this.levels=new Uint8Array(count);
   const totals=[0,0,0];
   if(option.tree&&option.unitReach>0){
    const trunkErrScale=trunkView?option.trunkError*(adaptive?.7:1.05)*focal:0;
    const farBase=trunkView&&!adaptive?85:farFloor;
    for(let n=0;n<count;n++){
     const i=dataOmitted&&li?li[liOff+n]*28:offset+n*28;
     const s=Math.sqrt(srcData[i]*srcData[i]+srcData[i+1]*srcData[i+1]+srcData[i+2]*srcData[i+2]+srcData[i+4]*srcData[i+4]+srcData[i+5]*srcData[i+5]+srcData[i+6]*srcData[i+6]+srcData[i+8]*srcData[i+8]+srcData[i+9]*srcData[i+9]+srcData[i+10]*srcData[i+10])||1;
     const r=option.unitReach*s;
     const iMid=Math.max(midFloor,r*focal/270);
     const iFar=Math.max(iMid+22,farBase,trunkErrScale*s,r*focal/115);
     const dist2=(srcData[i+12]-x)**2+(srcData[i+13]-y)**2+(srcData[i+14]-z)**2;
     const tier=dist2>(iFar+r)**2?2:dist2>(iMid+r)**2?1:0;
     this.levels[n]=tier;totals[tier]++;
    }
   }else{
    const far2=(far+option.reach)**2,near2=(mid+option.reach)**2;
    for(let n=0;n<count;n++){
     const i=dataOmitted&&li?li[liOff+n]*28:offset+n*28;
     const distance=(srcData[i+12]-x)**2+(srcData[i+13]-y)**2+(srcData[i+14]-z)**2;
     const tier=distance>far2?2:distance>near2?1:0;
     this.levels[n]=tier;totals[tier]++;
    }
   }
   if(totals[0]===count)return null;
   const views=[b,option.mid,farView],only=totals.indexOf(count);if(only>=0)return [{b:views[only],count}];
   if(!dataOmitted){
    if(this.scratch.length<count*28)this.scratch=new Float32Array(count*28);
    this.scratch.set(data.subarray(offset,offset+count*28));
   }
   const write=[offset,offset+totals[0]*28,offset+(totals[0]+totals[1])*28];
   let liSrc=null,liWrite=null;
   if(li){
    if(!this.liScratch||this.liScratch.length<count)this.liScratch=new Int32Array(count);
    liSrc=this.liScratch;liSrc.set(li.subarray(liOff,liOff+count));
    liWrite=[liOff,liOff+totals[0],liOff+totals[0]+totals[1]];
   }
   for(let i=0;i<count;){
    const tier=this.levels[i];let j=i+1;while(j<count&&this.levels[j]===tier)j++;
    if(!dataOmitted){data.set(this.scratch.subarray(i*28,j*28),write[tier]);write[tier]+=(j-i)*28;}
    if(li){li.set(liSrc.subarray(i,j),liWrite[tier]);liWrite[tier]+=j-i;}
    i=j;
   }
   return totals.flatMap((n,i)=>n?[{b:views[i],count:n}]:[]);
  }
  dispose(){
   const g=this.engine.gl;
   for(const v of this.views)for(const pass of v.passes.values())g.deleteVertexArray(pass.vao);
   this.views.length=0;this._lodRawData=null;this.batches?.dispose();this.batches=null;
   if(this.buffer){g.deleteBuffer(this.buffer);this.buffer=null;}
  }
 }

 Core.SceneryPipeline=SceneryPipeline;
})(YY);
