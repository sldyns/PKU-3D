/* The 2018 PKU Summer School and 2022 PKU News photographs show the same
 * four-part entrance, repeated circular metalwork and separate red characters. */
(function(Y){
 'use strict';
 const owner=128,sourceKey='035-east-main-box',prefix='xuewu128-focus-';
 const widths=[.165,.356,.451,.547,.640,.827];
 const opening=.081,sill=.53,head=3.93;

 function eastFrame(){
  const feature=Y.CAMPUS.features.find(f=>f.properties.pickId===owner);
  const ring=Y.Footprints.polygons(feature.geometry)[0][0];
  // The south-to-north edge is the outward-facing frame used by Building035.
  const end=ring.findIndex((point,i)=>i>0&&point[0]>-252&&ring[i-1][0]>-252);
  if(end<1)throw Error('Missing Xuewu east edge');
  const pair=[ring[end-1],ring[end]].sort((a,b)=>b[1]-a[1]);
  const [a,b]=pair,dx=b[0]-a[0],dz=b[1]-a[1];
  return {length:Math.hypot(dx,dz),root:Y.M.transform([a[0],0,a[1]],[1,1,1],Math.atan2(-dz,dx))};
 }

 function emit(engine){
  const {length,root}=eastFrame(),cube=Y.Geo.box(),M=Y.M;
  function draw(key,geometry,x,y,z,w,h,d,color,mat){
   engine.add(prefix+key,geometry,M.multiply(root,M.transform([x,y,z],[w,h,d],0)),color,[mat,owner,0,0]);
  }
  function box(x,y,z,w,h,d,color,mat=24,key='fittings'){
   draw(key,cube,x,y,z,w,h,d,color,mat);
  }
  const bayWidth=length*.10;
  // Each column lands on the existing 20 cm threshold. The flat face and its
  // two stone returns also appear in the 2018 oblique daytime view.
  for(let i=0;i<=4;i++){
   const x=length*.30+i*bayWidth;
   box(x,2.1625,-.13,.53,3.925,.46,'#b4b5ac',24,'door-pier');
  }
  for(let i=0;i<4;i++){
   const x=length*(.35+.10*i),clear=bayWidth-.53;
   box(x,2.53,-.202,clear,.085,.15,'#74807b');
   box(x,3.53,-.202,clear,.10,.15,'#74807b');
   if(i===1||i===2){
    // Two warm lightboxes over the middle portals remain visible after dark.
    box(x,3.035,-.162,clear-.13,.86,.12,'#656d67');
    box(x,3.035,-.092,clear-.21,.73,.033,'#d0af66',12);
   }else{
    box(x,3.035,-.204,clear-.15,.86,.052,'#536265',5);
   }
  }
  for(const ratio of [widths[0],widths[5]]){
   const x=length*ratio,w=length*opening,h=head-sill;
   // The glass stands behind the cutouts in the two formerly blind walls.
   box(x,(sill+head)/2,-.265,w-.08,h-.08,.055,'#566b70',5);
   for(const side of [-1,1])box(x+side*(w-.06)/2,(head+sill)/2,-.115,.082,h,.24,'#67756e');
   for(const y of [sill,1.28,2.19,3.08,head])box(x,y,-.11,w,.078,.24,'#838d85');
  }
  for(const ratio of widths){
   box(ratio*length,5.06,.026,.077*length,1.20,.035,'#526265',5);
  }

  // A single repeatable open rail panel has a central ring interrupting the
  // horizontal bars. The original continuous top and bottom rails are retained.
  const panel=new Y.Geo.Geometry(),half=.44,metal=.035,R=.407;
  const front=.045;
  function rect(x0,y0,x1,y1){
   panel.quad([x0,y0,front],[x1,y0,front],[x1,y1,front],[x0,y1,front]);
  }
  function ring(rx,ry){
   const p=(i,h)=>{const a=i*Math.PI/16;return [(rx+h)*Math.cos(a),(ry+h)*Math.sin(a),front];};
   for(let i=0;i<32;i++)panel.quad(p(i,metal/2),p(i+1,metal/2),p(i+1,-metal/2),p(i,-metal/2));
  }
  // Normalized x makes the same panel mesh serve all eight openings.
  const frameHalf=.048*length;
  ring(.57/frameHalf,R);
  for(const y of [-.30,-.12,.12,.30]){
   const edge=.57/frameHalf*Math.sqrt(1-(y/R)**2);
   rect(-.97,y-metal/2,-edge,y+metal/2);
   rect(edge,y-metal/2,.97,y+metal/2);
  }
  for(const x of [-.97,0,.97])rect(x-.016,-half,x+.016,half);
  for(const r of [.165,.260,.356,.451,.547,.640,.734,.827]){
   draw('ring-panels',panel,r*length,5.235,.31,frameHalf,1,1,'#414c47',9);
  }

  // Four independently mounted, plain red characters. Stroke shapes are
  // fitted for legibility; the original calligrapher and font are unknown.
  const characters=[
   // 学
   [[[21,7],[29,19]],[[44,4],[51,18]],[[77,4],[66,22]],[[13,37],[16,25],[85,25],[81,39]],
    [[30,44],[69,42],[52,57]],[[51,55],[52,82],[48,91],[35,88]],[[11,65],[88,62]]],
   // 五
   [[[15,17],[83,13]],[[48,16],[42,38],[34,76]],[[20,44],[68,39],[65,77]],[[8,84],[89,78]]],
   // 食
   [[[50,4],[39,19],[22,33],[7,40]],[[48,9],[62,22],[76,30],[91,33]],
    [[49,25],[54,34]],[[31,35],[30,86],[47,77]],[[32,37],[70,34],[68,60],[31,63]],
    [[32,48],[67,46]],[[48,63],[57,73],[66,80],[85,89]],[[76,60],[61,72]]],
   // 堂
   [[[25,10],[34,22]],[[50,3],[50,23]],[[78,9],[68,22]],[[11,37],[15,25],[86,25],[82,38]],
    [[33,38],[34,55]],[[34,38],[67,38],[66,55],[34,55]],[[50,56],[50,83]],
    [[23,69],[78,67]],[[10,87],[89,84]]]
  ];
  const lettering=new Y.Geo.Geometry(),unit=.0125;
  characters.forEach((strokes,i)=>{
   const cx=widths[i+1]*length,cy=5.47;
   for(const points of strokes){
    const edges=points.map(([x,y],j)=>{
     const prev=points[Math.max(0,j-1)],next=points[Math.min(points.length-1,j+1)];
     const dx=next[0]-prev[0],dy=prev[1]-next[1],n=Math.hypot(dx,dy);
     const thick=j===points.length-1?.029:.049;
     const ox=-dy/n*thick,oy=dx/n*thick,px=cx+(x-50)*unit,py=cy+(50-y)*unit;
     return [[px+ox,py+oy,.403],[px-ox,py-oy,.403]];
    });
    for(let j=1;j<edges.length;j++){
     const [a,b]=edges[j-1],[c,d]=edges[j];
     lettering.quad(b,d,c,a);
    }
   }
  });
  engine.add(prefix+'name',lettering,root,'#983e38',[24,owner,0,0]);
 }

 function signature(data){
  const words=new Uint32Array(data.buffer,data.byteOffset,data.length);
  let h=2166136261;
  for(const w of words)h=Math.imul(h^w,16777619);
  return h>>>0;
 }
 function handles(key){return key===sourceKey;}
 function fit(key,data,spatial,geometry){
  if(!handles(key))return null;
  const rows=data.length/28,hash=signature(data);
  if((rows===129&&hash===1002552109)||(rows===104&&hash===953289126))return null;
  const hasJoints=rows===171&&hash===364833957;
  if(!hasJoints&&!(rows===146&&hash===2520381182))throw Error('Unexpected Xuewu east facade rows');
  const offset=hasJoints?25:0,sidePanels=91+offset,firstPicket=96+offset,lastPicket=143+offset;
  const {length}=eastFrame(),out=[];
  for(let i=0;i<rows;i++){
   const row=data.subarray(i*28,(i+1)*28);
   if(row[21]!==owner)throw Error('Unexpected Xuewu facade owner');
   if(i>=firstPicket&&i<=lastPicket)continue;
   if(i!==sidePanels&&i!==sidePanels+1){out.push(...row);continue;}
   const left=i===sidePanels,oldWidth=length*.30;
   const center=(left?.15:.85)*length,window=(left?widths[0]:widths[5])*length;
   const min=center-oldWidth/2,max=center+oldWidth/2,l=window-length*opening/2,r=window+length*opening/2;
   for(const [a,b,lo,hi] of [[min,l,0,4.25],[r,max,0,4.25],[l,r,0,sill],[l,r,head,4.25]]){
    const sub=Y.M.transform([((a+b)/2-center)/oldWidth,((lo+hi)/2-2.125)/4.25,0],[(b-a)/oldWidth,(hi-lo)/4.25,1],0);
    out.push(...Y.M.multiply(row.subarray(0,16),sub),...row.subarray(16));
   }
  }
  const output=new Float32Array(out);
  return {data:output,count:output.length/28,geometry,spatial:Y.Visibility.prepare(output,geometry)};
 }
 Y.XuewuFocus={emit,handles,fit};
})(YY);
