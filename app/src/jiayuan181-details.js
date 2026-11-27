/* Jiayuan south central entrance. The 2024 campus-service photographs show
 * level access and dark framed glazed doors, not the inherited stair/window. */
(function(Y){'use strict';const A=Y.Architecture30,previous=A.render,ID='way/444894329',G=Y.Geo,M=Y.M;
function union(parts){const g=new G.Geometry(),box=G.box();for(const [x,y,z,w,h,d]of parts){const m=M.transform([x,y,z],[w,h,d],0);for(let i=0;i<box.v.length;i+=8){const p=M.apply(m,[box.v[i],box.v[i+1],box.v[i+2],1]);g.vertex(p.slice(0,3),box.v.slice(i+3,i+6),box.v.slice(i+6,i+8));}}return g;}
// A broad plane-leaf parking divider, documented in the 2024 campus-service
// south plaza installation photographs. Its individual slot and size are fitted.
// The perimeter is a horizontal section of the Rodin model made from four
// original PKU-3D construction views. Photographic artwork is not reproduced.
function addPlazaDivider(add,id){
 const contour=[
  [-0.291,-0.374],[-0.23,-0.361],[-0.188,-0.357],[-0.172,-0.365],[-0.154,-0.387],[-0.141,-0.419],
  [-0.135,-0.457],[-0.09,-0.391],[-0.059,-0.354],[-0.007,-0.307],[0.012,-0.296],[0.03,-0.292],
  [0.039,-0.292],[0.061,-0.323],[0.135,-0.45],[0.141,-0.408],[0.153,-0.374],[0.164,-0.358],
  [0.18,-0.349],[0.24,-0.352],[0.303,-0.362],[0.368,-0.377],[0.444,-0.401],[0.408,-0.344],
  [0.381,-0.289],[0.363,-0.238],[0.358,-0.205],[0.375,-0.171],[0.403,-0.14],[0.44,-0.111],
  [0.485,-0.085],[0.435,-0.07],[0.405,-0.056],[0.383,-0.038],[0.375,-0.023],[0.399,0.008],
  [0.437,0.046],[0.482,0.083],[0.55,0.131],[0.392,0.118],[0.331,0.119],[0.279,0.124],
  [0.259,0.156],[0.25,0.186],[0.245,0.222],[0.246,0.263],[0.178,0.217],[0.15,0.205],
  [0.131,0.202],[0.096,0.249],[0.056,0.316],[0.019,0.388],[-0.01,0.457],[-0.034,0.387],
  [-0.068,0.308],[-0.105,0.238],[-0.142,0.184],[-0.157,0.188],[-0.184,0.201],[-0.254,0.251],
  [-0.249,0.198],[-0.25,0.163],[-0.258,0.124],[-0.271,0.1],[-0.321,0.092],[-0.398,0.088],
  [-0.482,0.088],[-0.55,0.093],[-0.439,0.018],[-0.39,-0.022],[-0.355,-0.058],[-0.371,-0.082],
  [-0.395,-0.104],[-0.433,-0.129],[-0.473,-0.15],[-0.429,-0.165],[-0.401,-0.181],[-0.38,-0.202],
  [-0.373,-0.218],[-0.372,-0.257],[-0.381,-0.302],[-0.402,-0.36],[-0.435,-0.424],[-0.358,-0.395],
 ];
 // Offset west of the entrance axis; leave the central loading approach clear.
 const x=-205.8,z=600.2,height=.46;
 const point=(p,h,scale=1)=>[x+p[0]*scale,h,z+p[1]*scale];
 const side=new G.Geometry(),rim=new G.Geometry(),top=new G.Geometry();
 for(let i=0;i<contour.length;i++){
  const a=contour[i],b=contour[(i+1)%contour.length];
  side.quad(point(a,0),point(a,height),point(b,height),point(b,0));
  rim.quad(point(a,height),point(a,height+.002,.965),point(b,height+.002,.965),point(b,height));
  top.tri([x,height+.002,z],point(b,height+.002,.965),point(a,height+.002,.965));
 }
 add('jiayuan181-leaf-divider-side',side,'#828785',9,id);
 add('jiayuan181-leaf-divider-rim',rim,'#c4c6be',9,id);
 add('jiayuan181-leaf-divider-top',top,'#c9cbc2',9,id);
}
A.render=function(b,f,add){if(f.properties.id!==ID)return previous.call(this,b,f,add);
 const original=b.jiayuan,own=Object.prototype.hasOwnProperty.call(b,'jiayuan');
 b.jiayuan=function(w,d){const box=this.box,window=this.window,steps=this.steps,owned=['box','window','steps'].map(k=>Object.prototype.hasOwnProperty.call(this,k)),gap=4.1,head=4.95,depth=1.6;
  const south=()=>Math.abs(this.origin[2]-d/2)<1e-5&&Math.abs(this.rotation)<1e-5;
  this.box=function(x,y,z,ww,h,dd,c,mat,part){
   if(x===0&&y===11.4&&z===0&&ww===w&&h===22.8&&dd===d){
    const key='jiayuan181-portal-wall',side=(w-gap)/2;
    return this.mesh(key,this.geo(key,()=>union([[0,11.4,-depth/2,w,22.8,d-depth],[-(gap+side)/2,11.4,d/2-depth/2,side,22.8,depth],[(gap+side)/2,11.4,d/2-depth/2,side,22.8,depth],[0,(22.8+head)/2,d/2-depth/2,gap,22.8-head,depth]])),0,0,0,1,1,1,c,mat,part);
   }
   if(x===0&&y===.5&&z===0&&ww===w+1&&h===1&&dd===d+1){
    const key='jiayuan181-portal-base',side=(ww-gap)/2,cut=depth+.5;
    return this.mesh(key,this.geo(key,()=>union([[0,.5,-cut/2,ww,1,dd-cut],[-(gap+side)/2,.5,dd/2-cut/2,side,1,cut],[(gap+side)/2,.5,dd/2-cut/2,side,1,cut],[0,.03,dd/2-cut/2,gap,.06,cut]])),0,0,0,1,1,1,c,mat,part);
   }
   if(south()&&x===0&&y===7.6&&z===.25&&ww===4.1&&h===13.2){y=(14.2+head)/2;h=14.2-head;}
   return box.call(this,x,y,z,ww,h,dd,c,mat,part);
  };
  this.window=function(x,y,z,ww,h,...rest){
   if(south()&&x===0&&y===3&&ww===3.55&&h===3.65)return;
   if(south()&&x===0&&y===2.8&&ww===8&&h===4.9){
    // Four glass door leaves under one transom; widths remain a fitted bay.
    const front=-1.4,tone='#303c3c',put=(x,y,z,w,h,d,c,m)=>box.call(this,x,y,z,w,h,d,c,m,.7);
    for(const xx of[-2.005,2.005])put(xx,2.505,front,.09,4.89,.14,tone,9);
    for(const yy of[.105,3.8,4.905])put(0,yy,front,gap,.09,.14,tone,9);
    for(const xx of[-1,0,1])put(xx,1.9525,front,.065,3.605,.13,tone,9);
    for(const xx of[-1.5,-.5,.5,1.5])put(xx,1.9525,front-.035,.92,3.605,.045,'#546c76',5);
    put(0,4.3525,front-.035,3.92,1.015,.045,'#546c76',5);
    return;
   }
   return window.call(this,x,y,z,ww,h,...rest);
  };
  this.steps=function(x,z,ww,n,top){if(x===0&&z===d/2+3.8&&ww===20&&n===5&&top===.85)return;return steps.call(this,x,z,ww,n,top);};
  try{return original.call(this,w,d);}finally{for(const[k,i]of['box','window','steps'].map((k,i)=>[k,i]))if(owned[i])this[k]=[box,window,steps][i];else delete this[k];}
 };
 try{const result=previous.call(this,b,f,add);addPlazaDivider(add,f.properties.pickId);return result;}finally{if(own)b.jiayuan=original;else delete b.jiayuan;}
};Y.Jiayuan181Details={id:ID};
})(YY);
