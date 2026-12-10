/* Consolidated offline zone: Legacy districts v1..v27 & shared ClusterKit helpers */
;
(function(Y){'use strict';
 const G=Y.Geo,M=Y.M,BK=Y.BuilderKit;
 Y._CK={
  group(b,prefix,name,fn){const old=b.e.add;b.e.add=function(k,...a){return old.call(this,prefix+name+'-'+k,...a);};try{return fn();}finally{b.e.add=old;}},
  box(b,k,x,y,z,w,h,d,c,mat=24,part=.7,r=0){b.mesh(k,b.geo(k,G.box),x,y,z,w,h,d,c,mat,part,r);},
  mkBox(dC,dM=24,dP=.7){return function(k,x,y,z,w,h,d,c=dC,mat=dM,part=dP,r=0){this.mesh(k,this.geo(k,G.box),x,y,z,w,h,d,c,mat,part,r);};},
  setAtlas(b,px,py,pw,ph,paint,err){
   if(b.e.setAtlas){const old=b.e.setAtlas;b.e.setAtlas=function(cv){this.setAtlas=old;const res=old.call(this,cv),pxs=cv.getContext('2d').getImageData(px/2,py/2,pw/2,ph/2).data;for(let i=3;i<pxs.length;i+=4)if(pxs[i])throw Error(err);paint();if(this.gl)this.setAtlas(cv);return res;};}else paint();
  },
  wallBands(loY,hiY,width,holes,emit){
   const ls=[loY,hiY,...holes.flatMap(q=>[q.lo,q.hi])].filter((v,i,a)=>a.indexOf(v)===i).sort((a,c)=>a-c);
   for(let j=1;j<ls.length;j++){const lo=ls[j-1],hi=ls[j],cuts=holes.filter(q=>q.lo<=lo+1e-7&&q.hi>=hi-1e-7).sort((a,c)=>a.x-c.x);let cur=0;for(const q of cuts){if(q.x-q.w/2>cur+1e-6)emit(cur,q.x-q.w/2,lo,hi);cur=q.x+q.w/2;}if(width>cur+1e-6)emit(cur,width,lo,hi);}
  }
 };
})(YY);

;
(function(Y){'use strict';const {Builder:B,COLORS:C,Geo:G,M}=Y,P=B.prototype;
const brick='#93958e',trim='#c7c5ba',frame='#4b5655';
P.drainpipes=function(w,d,h){for(let sx of[-1,1])for(let sz of[-1,1]){let x=sx*(w/2+.14),z=sz*(d/2-.7);this.cyl(x,.55,z,.058,h,'#68706a',8,1,9,.8);for(let yy=2;yy<h;yy+=3.8)this.box(x,yy,z,.18,.06,.18,'#7d847e',9,.8)}};
P.entry=function(w,z,height=4.5,title='',stair=1.0){
 this.box(0,height/2+stair,z+.16,w,height,.22,'#263331',9,.65);
 for(let x=-w/2+.9;x<w/2;x+=1.8)this.window(x,height/2+stair,z+.40,1.64,height-.12,0,'#674e43');
 for(let s of[-1,1]){this.box(s*(w/2+.42),height/2+stair,z+.28,.62,height+.25,.66,trim,10,.8);this.box(s*(w/2+.5),stair*.55,z+2.0,.6,stair*1.1,3.4,trim,10,.2)}
 this.box(0,height+stair+.36,z+1.05,w+2.3,.24,2.4,'#949f9b',9,1.2);this.steps(0,z+3.3,w+1.6,6,stair);this.noPlant(0,z+2,w+4,5.0);
 if(title)this.lettering(title,0,height+stair+1.4,z+.44,Math.min(w+9,26),1.22,0,'#663d34');
};
P.studentcenter=function(p,w,d){
 const f=d/2,wing=w*.31,cw=w-wing*2;
 this.block(0,-d*.18,w,d*.64,21.0,5,brick,true,Math.round(w/4.6));
 for(let side of[-1,1]){const x=side*(w-wing)/2;this.solid(x,d*.32,wing,d*.36);this.box(x,8.7,d*.32,wing,16.7,d*.36,brick,1,.75);this.box(x,17.16,d*.32,wing+.8,.25,d*.36+.8,trim,10,1.4);
  for(let yy of[4.4,9.5,14.6])for(let iz=0;iz<4;iz++)this.window(x+side*(wing/2+.16),yy,d*.16+iz*d*.09,2.45,3.0,side*Math.PI/2,frame);
 }
 this.solid(0,d*.32,cw,d*.36);this.box(0,11.25,d*.32,cw,11.4,d*.36,brick,1,.7);
 this.box(0,18.0,f-.7,w,.65,2.0,trim,10,1.6);
 for(let s of[-1,1]){this.box(s*(cw/2+wing/2),1.65,f+.18,wing,3.0,.48,'#cccfc8',10,.5);
  for(let i=0;i<4;i++){let x=s*(cw/2+2.5+i*(wing-5)/3);this.box(x,9.75,f+.16,2.65,12.0,.18,'#283532',9,.7);for(let yy of[6.2,12.0])this.window(x,yy,f+.39,2.28,5.08,0,'#34443d');this.box(x,1.6,f+.47,1.4,2.2,.06,'#3d4640',5,.7)}
 }
 this.box(0,9.08,f+.42,w,.54,.28,'#d2d2c8',10,1.0);
 this.window(0,12.0,f+.41,cw*.72,4.9,0,'#33483e');
 for(let x=-cw*.32;x<cw*.34;x+=2.2)this.box(x,12.0,f+.57,.065,4.8,.06,'#829187',9,.8);
 this.box(0,3.45,f-.8,cw*.74,5.7,.32,'#2b3732',5,.7);
 for(let x of[-3.1,0,3.1])this.window(x,4.5,f+.16,2.8,4.6,0,'#684a3c');
 this.box(0,7.2,f+.3,cw*.76,.26,.4,trim,10,1.1);
 this.steps(0,f+5.6,cw*.85,10,2.45);
 for(let s of[-1,1]){this.box(s*cw*.48,1.5,f+2.9,1.0,2.8,5.8,'#c9ccc5',10,.3);this.box(s*cw*.48,3.02,f+2.9,1.27,.20,6.0,'#e0e1d6',10,.3)}
 this.lettering('新太阳学生中心',0,16.05,f+.5,26,1.36,0,'#7d4135');
 this.noPlant(0,f+3.2,cw+5,9);this.drainpipes(w,d,17.8);
};
P.teaching2=function(p,w,d){
 const dep=d*.32,arm=w*.19;
 this.block(0,-d/2+dep/2,w,dep,p.h,5,brick,true,Math.round(w/4.7));
 this.local(-w/2+arm/2,0,dep/2,Math.PI/2,()=>this.block(0,0,d-dep,arm,p.h-2.5,4,'#999b94',true,Math.round((d-dep)/4.7)));
 this.box(w*.08,.19,d*.07,w*.70,.32,d*.54,'#b9b8ab',7);
 this.local(w*.01,0,-d/2+dep,0,()=>this.entry(9,0,4.8,'李兆基公共教学楼',.85));
 this.lettering('第二教学楼',w*.24,p.h-2.0,-d/2+dep+.20,20,1.1,0,'#704f43');
 this.drainpipes(w,dep,p.h);
};
P.lowTeaching=function(p,w,d){
 const H=p.h-.7,N=p.floors,fh=H/N;
 const wing=(ww,dd)=>{
  this.solid(0,0,ww,dd);this.box(0,H/2,0,ww,H,dd,'#aaa69a',1,.55);
  this.box(0,H-fh/2,0,ww+.06,fh,dd+.06,'#dbddd1',10,.7);
  for(const side of[-1,1])for(let j=0;j<N;j++)for(let x=-ww/2+2.1;x<ww/2-1;x+=4.15){
   this.window(x,(j+.53)*fh,side*(dd/2+.12),2.8,fh*.57,side<0?Math.PI:0,'#657570');
   this.box(x,(j+.53)*fh-fh*.33,side*(dd/2+.25),3.0,.12,.45,'#c3c6bb',10,.9);
  }
  this.hip(0,H+.25,0,ww+2.1,dd+2.1,1.1);
 };
 if(p.id===74){
  wing(w,d);
  const x=w/2-.18,z=-d/2+4.8,sw=8.8;
  this.box(x+.24,H/2,z,.18,H,sw,'#8aaba5',5,.85);
  for(let j=0;j<=N*2;j++)this.box(x+.36,j*H/(N*2),z,.12,.09,sw,'#788b81',9,1);
  for(let j=-2;j<=2;j++)this.box(x+.36,H/2,z+j*sw/4,.12,H,.10,'#7a8d83',9,1);
  this.box(w/2-4.8,H/2,-d/2-.14,9.4,H,.18,'#8aaba5',5,.85);
  for(let j=0;j<=N*2;j++)this.box(w/2-4.8,j*H/(N*2),-d/2-.26,9.4,.09,.10,'#788b81',9,1);
  for(let j=0;j<=4;j++)this.box(w/2-9.3+j*2.25,H/2,-d/2-.26,.10,H,.10,'#7a8d83',9,1);
  this.local(0,0,d/2,0,()=>{this.entry(7.3,0,3.8,'刘卿楼',.4);this.box(0,4.85,1.1,10.5,.5,4,'#e0e0d4',10,1.2);});
  this.local(0,0,-d/2-.18,Math.PI,()=>this.lettering('刘 卿 楼',0,H*.69,.1,10,1.1,0,'#63736d'));
 }else{
  this.local(0,0,0,Math.PI/2,()=>wing(d,w));
  this.local(-w/2,0,0,-Math.PI/2,()=>this.entry(6.0,0,3.8,'第四教学楼',.4));
 }
};
P.heren=function(p,w,d){
 const draw=(ww,dd)=>{
 this.block(0,0,ww,dd,p.h,p.floors,'#969991',true,Math.max(4,Math.round(ww/4.8)));
 for(let s of[-1,1]){for(let yy of[.8,4.6,8.7,p.h+.8])this.box(0,yy,s*(dd/2+.21),ww,.18,.28,'#c4c5ba',10,1.0);
  for(let x=-ww/2+1.8;x<ww/2;x+=4.9)this.box(x,p.h*.5+.5,s*(dd/2+.1),.2,p.h,.18,'#b0b1a7',1,.9)}
 const no=String(p.id-100);this.entry(4.5,dd/2,3.7,no+'号楼',.7);
 this.lettering(p.id<=121?'河仁苑':p.id===122?'外国哲学研究所':p.id===124?'全球健康发展研究院':'23号楼',0,p.h-1.15,dd/2+.35,Math.min(ww*.64,24),1.0,0,'#775749');
 this.drainpipes(ww,dd,p.h);
 };
 if(d>w)this.local(0,0,0,Math.PI/2,()=>draw(d,w));else draw(w,d);
};
P.fang=function(p,w,d){
 this.block(0,-d*.06,w,d*.88,p.h,p.floors,'#a6a89e',true,Math.round(w/5.6));
 for(let s of[-1,1]){this.box(s*w*.38,8.0,d*.40,6.8,15.2,2.5,'#c3c2b5',10,.85);for(let yy=3.5;yy<15;yy+=3.8)this.window(s*w*.38,yy,d*.40+1.4,4.8,2.9,0,'#575e55')}
 this.entry(9,d*.38,5.2,'方李邦琴楼',1.0);
 this.lettering('对外汉语教育学院',0,12.65,d*.38+.25,25,1.25,0,'#735845');
 this.drainpipes(w,d*.88,p.h);
};
P.canteen=function(p,w,d){
 const compact=p.type==='songlin',yn=p.type==='yannanfood',xue=p.type==='xueyi',h=p.h;
 if(xue){this.block(0,0,w*.48,d,h,1,'#b7b5a7',true,9);for(let s of[-1,1])this.block(s*w*.37,0,w*.26,d*.87,h-.7,1,'#aaaea2',true,4)}
 else this.block(0,0,w,d,h,p.floors||2,compact?'#92978c':'#aeb0a5',!compact,Math.max(5,Math.round(w/4.5)));
 const n=compact?3:yn?3:2;for(let i=0;i<n;i++)this.local((i-(n-1)/2)*w/(n+.5),0,0,0,()=>this.entry(compact?4.4:5.0,d/2,compact?3.3:3.7,'',.5));
 this.box(0,compact?h+.2:3.8,d/2+1.2,w-.8,.14,2.2,'#79877d',9,1.2);
 this.lettering(compact?'松林快餐':yn?'燕南食堂':'学一食堂',0,h-.7,d/2+.26,Math.min(24,w*.42),1.2,0,'#754e3c');
 this.drainpipes(w,d,h);this.noPlant(0,d/2+2.2,w,5.5);
};
P.nongyuan=function(w,d){
 const h=16.2;this.block(0,-d*.04,w,d*.92,h,3,'#b9b8aa',false,Math.round(w/5.7));
 const front=d*.42;
 for(let side of[-1,1]){this.box(side*w*.42,h*.5+.65,front+1.1,w*.14,h,3.6,'#a0a496',1,.75);
  for(let f=0;f<3;f++)this.window(side*w*.42,3.0+f*5.25,front+3.01,w*.105,3.8,0,'#5a665c')}
 for(let f=1;f<3;f++){this.box(0,f*5.25+.60,front+.42,w,.26,.55,'#e0dacc',10,1.0);this.box(0,f*5.25+.44,-d*.50,w,.13,.35,'#999d92',10,1.0)}
 this.entry(12,front+.22,4.9,'农园食堂',.85);
 this.box(0,h+1.8,-d*.05,w*.75,1.2,d*.66,'#9da397',7,1.5);
 for(let x of[-w*.29,w*.29]){this.box(x,h+2.85,-d*.2,6.0,1.5,8.3,'#8b9592',9,1.6);for(let j=0;j<6;j++)this.box(x,h+3.61,-d*.2-3.5+j*1.35,5.7,.12,.3,'#63716d',9,1.6)}
 this.drainpipes(w,d*.92,h);this.noPlant(0,front+3.5,w*.7,8);
};
P.historymuseum=function(p,w,d){
 this.block(0,-d*.08,w,d*.84,5.4,1,'#bbbbae',true,9);
 this.entry(8,d*.34,3.7,'北京大学校史馆',.85);
 for(let s of[-1,1])this.box(s*w*.40,3.5,d*.35,5.6,5.2,.8,'#c1bfae',10,.9);
 this.noPlant(0,d*.42+2,w,5);
};
})(YY);
;
(function(Y){'use strict';const P=Y.Builder.prototype,G=Y.Geo;
const pale='#c6c6ba',edge='#d3d3c9',shadow='#77827f',metal='#68716d';
P.scienceOne=function(p,w,d){
 const arm=w*.19,bar=d*.22,h=22.2;
 this.noPlant(0,0,w+3,d+3);
 for(const side of[-1,1])this.local(0,0,side*(d-bar)/2,0,()=>{this.s19Wall(w,bar,h,5,18);this.s19Roof(w,bar,h+.55,7.6,18,2.6);});
 for(const side of[-1,1])this.local(side*(w-arm)/2,0,0,Math.PI/2,()=>{this.s19Wall(d-2*bar,arm,h,5,10);this.s19Roof(d-2*bar,arm,h+.55,7.6,10,2.6);});
 this.box(0,.13,0,w-2*arm,.15,d-2*bar,'#aab19c',7);
 this.box(0,.23,0,5,.12,d-2*bar,'#c1c3b6',7);
 this.entry(10,d/2,4.2,'理科一号楼',.65);
};
P.scienceTeaching=function(p,w,d){
 const wing=w*.20,bar=d*.20;
 this.block(0,-d/2+bar/2,w,bar,p.h,5,'#c0c0b4',false,Math.round(w/4.9));
 for(let s of[-1,1])this.block(s*(w-wing)/2,bar/2,wing,d-bar,p.h-.6,5,'#c7c6b9',false,4);
 this.block(0,d*.03,w-wing*2,d*.16,p.h-5,4,'#bbbeb2',false,Math.round(w*.6/4.9));
 this.block(0,d/2-bar/2,w-wing*2,bar,p.h-1.5,5,'#c8c7ba',false,Math.round(w*.6/4.9));
 for(let s of[-1,1]){this.box(0,.2,s*d*.24,w-wing*2-.8,.17,d*.19,'#a4ad97',0);this.noPlant(0,s*d*.24,w-wing*2,d*.2);}
 this.entry(9,d/2,4.1,'黄廷方楼',.7);
 this.lettering('理科教学楼',-w*.29,p.h-1.6,d/2+.27,16,1.05,0,'#665d50');
 for(let s of[-1,1])for(let i=0;i<4;i++){let x=s*(w*.32+i*w*.047);this.box(x,p.h*.5,d/2+.28,.36,p.h-1.6,.42,'#dddbce',10,1);}
 this.drainpipes(w,d,p.h);this.noPlant(0,d/2+2,15,6);
};
P.songlinCompact=function(p,w,d){
 this.block(0,0,w,d,p.h,1,'#acafa4',false,3);
 this.entry(3.1,d/2,2.55,'',.34);
 for(let s of[-1,1])this.window(s*w*.30,2.22,d/2+.21,w*.23,2.3,0,'#64736b');
 this.box(0,p.h-.08,d/2+.23,w+.4,.8,.47,'#64766b',9,1.1);
 this.lettering('松林快餐',0,p.h-.04,d/2+.5,9.2,.8,0,'#e9e4d2');
 this.box(0,3.3,d/2+1.04,w-.3,.12,2.0,'#7b8b80',9,1.2);
 this.box(-w*.29,.82,d/2+.6,w*.22,.19,.72,'#b9b9a9',10,.7);
 this.box(w*.29,.82,d/2+.6,w*.22,.19,.72,'#b9b9a9',10,.7);
 this.drainpipes(w,d,p.h);this.noPlant(0,d/2+2.0,w+2,5);
};
P.sportsFence=function(w,d,gate='south'){
 const h=3.0,c='#708377';
 const edges=[{a:[-w/2,-d/2],b:[w/2,-d/2],key:'north'},
 {a:[w/2,-d/2],b:[w/2,d/2],key:'east'},
 {a:[w/2,d/2],b:[-w/2,d/2],key:'south'},
 {a:[-w/2,d/2],b:[-w/2,-d/2],key:'west'}];
 for(const {a,b,key}of edges){const L=Math.hypot(b[0]-a[0],b[1]-a[1]),u=[(b[0]-a[0])/L,(b[1]-a[1])/L];
 const ranges=key===gate?[[0,L/2-1.0],[L/2+1.0,L]]:[[0,L]];
 for(let [s,e]of ranges){const at=(t,y)=>[a[0]+u[0]*t,y,a[1]+u[1]*t];
  for(let yy of[.55,1.4,2.2,3.05])this.beam(at(s,yy),at(e,yy),yy===3.05?.027:.013,c,9,.15);
  let n=Math.max(1,Math.ceil((e-s)/3));for(let j=0;j<=n;j++){let q=at(s+(e-s)*j/n,0);this.cyl(q[0],0,q[2],.048,h+.15,c,8,1,9,.1);}
  for(let j=s+.3;j<e;j+=.55){this.beam(at(j,.4),at(j,3.02),.009,c,9,.1);}
 }
 }
};
P.basketball=function(p,w,d){
 this.solid(0,0,w+1.2,d+1.2);this.noPlant(0,0,w+2.4,d+3);
 this.box(0,.25,0,w,.18,d,'#ac7763',11);
 const cw=Math.min(15,w-1.1),cd=Math.min(28,d-2.5),white='#e6e1cc';
 this.box(0,.36,0,cw,.045,cd,'#7f9783',11);
 let serial=0;const line=(pts,width=.08)=>this.mesh('v6-basket-line-'+p.id+'-'+serial++,G.ribbon(pts,width,.398),0,0,0,1,1,1,white,10);
 line([[-cw/2,-cd/2],[cw/2,-cd/2],[cw/2,cd/2],[-cw/2,cd/2],[-cw/2,-cd/2]]);
 line([[-cw/2,0],[cw/2,0]]);
 const arc=(cx,cz,r,a,b,n=32)=>Array.from({length:n+1},(_,i)=>[cx+Math.cos(a+(b-a)*i/n)*r,cz+Math.sin(a+(b-a)*i/n)*r]);
 line(arc(0,0,1.8,0,Math.PI*2,48));
 for(let s of[-1,1]){let end=s*cd/2,ft=end-s*5.8,rim=end-s*1.58;
  this.box(0,.375,end-s*2.9,4.9,.028,5.8,'#ad7964',11);
  line([[-2.45,end],[-2.45,ft],[2.45,ft],[2.45,end]]);line(arc(0,ft,1.8,s>0?Math.PI:0,s>0?2*Math.PI:Math.PI));
  let a=s>0?Math.PI:0;line(arc(0,rim,6.75,a,a+Math.PI,48));
  for(let x of[-6.75,6.75])line([[x,end],[x,rim]]);
  let pole=end+s*.95;this.box(0,.62,pole,1.25,.52,1.5,'#727f73',9);
  this.cyl(0,.3,pole,.13,3.95,'#546a5c',12,1,9,.4);this.beam([0,3.75,pole],[0,3.75,end-s*1.15],.07,'#5c7163',9);
  this.box(0,3.44,end-s*1.15,1.8,1.05,.06,'#c5d4cb',9,.4);
  this.box(0,3.34,end-s*1.20,.60,.40,.015,'#586d64',9,.4);this.box(0,3.34,end-s*1.215,.49,.31,.015,'#d4ddd3',9,.4);
  for(let j=0;j<20;j++){let t=j*Math.PI/10,u=(j+1)*Math.PI/10;
   this.beam([Math.cos(t)*.225,3.05,rim+Math.sin(t)*.225],[Math.cos(u)*.225,3.05,rim+Math.sin(u)*.225],.012,'#be7757',9,.5);
   if(j%2===0)this.beam([Math.cos(t)*.225,3.03,rim+Math.sin(t)*.225],[Math.cos(t+.25)*.14,2.63,rim+Math.sin(t+.25)*.14],.008,'#ccd1c5',10,.5);
  }
 }
 this.sportsFence(w+1.2,d+1.2,'south');
};
P.smallPitch=function(p,w,d){
 this.solid(0,0,w+1.2,d+1.2);this.noPlant(0,0,w+2.6,d+2.6);
 this.box(0,.25,0,w,.18,d,'#758e6b',0);
 const fw=w-3,fd=d-3;for(let i=0;i<8;i++)this.box(-fw/2+(i+.5)*fw/8,.36,0,fw/8,.03,fd,i%2?'#77976b':'#809d73',0);
 let n=0;const line=pts=>this.mesh('v6-futsal-'+p.id+'-'+n++,G.ribbon(pts,.1,.405),0,0,0,1,1,1,'#ece7d6',10);
 line([[-fw/2,-fd/2],[fw/2,-fd/2],[fw/2,fd/2],[-fw/2,fd/2],[-fw/2,-fd/2]]);line([[0,-fd/2],[0,fd/2]]);
 line(Array.from({length:41},(_,i)=>[Math.cos(i*Math.PI/20)*3,Math.sin(i*Math.PI/20)*3]));
 for(let s of[-1,1]){let x=s*fw/2;line([[x,-4],[x-s*6,-4],[x-s*6,4],[x,4]]);
  for(let z of[-1.5,1.5])this.beam([x,.45,z],[x,2.45,z],.055,'#dedfd3',10,.4);
  this.beam([x,2.45,-1.5],[x,2.45,1.5],.055,'#dedfd3',10,.4);
  for(let i=0;i<13;i++){let z=-1.5+i*.25;this.beam([x+s*.9,.45,z],[x,2.45,z],.01,'#bcc8b8',10,.4);}
 }
 this.sportsFence(w+1.2,d+1.2,'east');
};
P.netCourt=function(p,w,d){
 this.solid(0,0,w,d);this.noPlant(0,0,w+2,d+2);
 const tennis=p.type==='tennisCourt',cw=tennis?10.97:9,cd=tennis?23.77:18;
 this.box(0,.25,0,w,.18,d,tennis?'#7b9a80':'#b58b6e',11);
 this.box(0,.36,0,cw,.035,cd,tennis?'#668d7c':'#b99c7a',11);
 let n=0;const line=pts=>this.mesh('court26-line-'+p.id+'-'+n++,G.ribbon(pts,.08,.41),0,0,0,1,1,1,'#ebe6d4',10);
 line([[-cw/2,-cd/2],[cw/2,-cd/2],[cw/2,cd/2],[-cw/2,cd/2],[-cw/2,-cd/2]]);
 if(tennis){for(const x of[-4.115,4.115])line([[x,-cd/2],[x,cd/2]]);for(const z of[-6.4,6.4])line([[-4.115,z],[4.115,z]]);line([[0,-6.4],[0,6.4]]);}else{line([[-cw/2,0],[cw/2,0]]);for(const z of[-3,3])line([[-cw/2,z],[cw/2,z]]);}
 const nh=tennis?1.05:2.43;
 for(const x of[-cw/2-.55,cw/2+.55])this.cyl(x,.35,0,.07,nh,'#6b7e70',8,1,9,.2);
 for(let j=0;j<=4;j++)this.beam([-cw/2-.55,.35+nh-j*.14,0],[cw/2+.55,.35+nh-j*.14,0],j===0?.025:.009,'#d1d8c9',10,.2);
 for(let x=-cw/2-.5;x<cw/2+.5;x+=.32)this.beam([x,.35+nh,0],[x,.35+nh-.56,0],.009,'#849080',9,.2);
 this.sportsFence(w,d,'east');
};
})(YY);
;
(function(Y){'use strict';const P=Y.Builder.prototype,G=Y.Geo;
const stone='#b8b8ac',cream='#d0d0c6',brick='#92988f',slate='#59605d',trim='#c6c6ba';
P.plainGable=function(x,y,z,w,d,h=2.5,col=slate,part=2){
 const g=this.geo('plain-gable',()=>{const t=new G.Geometry();t.quad([-.5,0,.5],[.5,0,.5],[.5,1,0],[-.5,1,0]);t.quad([.5,0,-.5],[-.5,0,-.5],[-.5,1,0],[.5,1,0]);return t});
 this.mesh('plain-gable',g,x,y,z,w,h,d,col,2,part);
 const end=this.geo('gable-end',()=>new G.Geometry().tri([0,0,-.5],[0,1,0],[0,0,.5]));
 for(let s of[-1,1]){this.mesh('gable-end',end,x+s*(w/2-.28),y,z,1,h,d-.5,brick,1,part);this.box(x,y-.12,z+s*d/2,w,.23,.24,slate,2,part)}
 this.box(x,y+h,z,w,.16,.27,col,2,part);
};
P.airConditioner=function(x,y,z,r=0){this.local(x,y,z,r,()=>{this.box(0,0,0,1.0,.65,.38,'#b7b9ae',9,.85);this.box(0,0,.21,.59,.48,.025,'#818c85',9,.85);for(let k=0;k<6;k++)this.box(-.24+k*.094,0,.235,.012,.44,.01,'#bfc4ba',9,.85);this.box(0,-.41,0,1.12,.055,.46,'#65736b',9,.85)});};
P.westDorm=function(p,w,d){
 const h=p.h,n=p.floors||5,bays=Math.max(5,Math.round(w/4.8));this.solid(0,0,w+.8,d+.8);
 this.box(0,.3,0,w+1,.6,d+1,stone,10);this.box(0,h/2+.45,0,w,h,d,'#c4c3b7',13,.5);
 this.box(0,.86,0,w+.2,.75,d+.2,'#9b9e93',1,.55);
 const step=w/(bays+1),fh=(h-1.2)/n;
 for(let side of[-1,1])for(let f=0;f<n;f++){
  let yy=1.4+(f+.48)*fh;for(let i=1;i<=bays;i++){let xx=-w/2+i*step;
   this.window(xx,yy,side*(d/2+.12),step*.62,fh*.58,side<0?Math.PI:0,'#586867');
   if(f>0&&i%3===1)this.airConditioner(xx+step*.34,yy-.3,side*(d/2+.47),side<0?Math.PI:0);
  }
  this.box(0,1.22+f*fh,side*(d/2+.20),w,.12,.21,trim,10,.9);
 }
 for(let s of[-1,1])for(let f=0;f<n;f++)for(let zz of[-d*.23,d*.23])this.window(s*(w/2+.12),2.2+f*fh,zz,d*.23,fh*.56,s*Math.PI/2,'#647270');
 this.box(0,h/2,d/2+.21,2.35,h-.9,.18,'#a7aea1',13,.7);
 for(let f=0;f<n;f++)this.window(0,2.35+f*fh,d/2+.35,1.45,1.7,0,'#70847d');
 this.entry(4.8,d/2,3.1,'',.5);this.box(0,3.65,d/2+1.1,7.3,.2,2.6,'#c4c8bb',10,1.1);
 this.sign(p.blockNumber+'楼',w*.32,h-2.5,d/2+.3,5.0,1.25,0,true);
 this.parapet(0,h+.45,0,w,d,trim,.7);this.box(0,h+.57,0,w-1.2,.15,d-1.2,'#969e93',7,1.5);
 this.box(0,h+1.25,-d*.15,4,1.2,d*.35,'#aaaFA3',10,1.8);this.drainpipes(w,d,h);this.noPlant(0,d/2+2,10,5);
};
P.shaoyuanBlock=function(p,w,d){
 if(p.blockNumber==='5'||p.blockNumber==='5甲'){this.westDorm({...p,blockNumber:'勺园'+p.blockNumber},w,d);return;}
 let h=p.h,n=p.floors||4;this.block(0,0,w,d,h,n,'#c8c6b9',false,Math.max(3,Math.round(w/5.3)));
 this.box(0,.85,0,w+.15,.7,d+.15,'#9ea196',1,.5);
 for(let z of[-1,1]){for(let f=1;f<n;f++)this.box(0,f*(h/n)+.7,z*(d/2+.19),w+.25,.14,.36,cream,10,.85);
 for(let i=0;i<Math.floor(w/6);i++)if(i%2===0)this.airConditioner(-w*.4+i*6,6,z*(d/2+.4),z<0?Math.PI:0);}
 this.entry(Math.min(6,w*.28),d/2,3.4,'',.5);this.lettering('勺园'+p.blockNumber+'号楼',0,h-1.6,d/2+.31,Math.min(w*.65,20),1.0);
 if(['1','2','3','4'].includes(p.blockNumber)){this.plainGable(0,h+.8,0,w+1.2,d+1.4,Math.min(3,d*.14),'#6b6b60');}
 else this.parapet(0,h+.7,0,w,d,cream,.8);
 this.drainpipes(w,d,h);this.noPlant(0,d/2+1.5,12,5);
};
P.researchComplex=function(p,w,d){
 let h=p.h,n=p.floors||5;
 if(p.id===352){this.block(0,0,w,d,h,n,'#bbbdB3',false,Math.round(w/4.3));}
 else{const spine=w*.30,bar=d*.23;
  this.block(-w/2+spine/2,0,spine,d,h,n,'#b6bdb5',false,4);
  this.block(spine/2,-d/2+bar/2,w-spine,bar,h,n,'#c4c8bf',false,Math.round(w/5.4));
  this.block(spine/2,d/2-bar/2,w-spine,bar,h-3.1,n-1,'#c4c8bf',false,Math.round(w/5.4));
  this.box(w*.13,.15,0,w*.6,.18,d*.40,'#b5b9a7',7);this.noPlant(w*.13,0,w*.6,d*.42);
 }
 for(let side of[-1,1])for(let f=1;f<n;f++)this.box(0,1+f*(h/n),side*(d/2+.16),w,.16,.24,cream,10,.8);
 this.local(w/2,0,0,Math.PI/2,()=>{this.entry(7,0,3.8,'',.65);this.lettering(p.name,0,h-2,.32,Math.min(d*.8,23),1.25);});
 this.drainpipes(w,d,h);this.noPlant(w/2+2,0,6,11);
};
P.campusHospital=function(p,w,d){
 const wing=w*.29,bar=d*.25,h=p.h;
 this.block(w/2-wing/2,0,wing,d,h,4,'#d0d3cb',false,5);
 this.block(-wing/2,d/2-bar/2,w-wing,bar,h-1,4,'#d3d4cb',false,Math.round(w/5));
 this.block(w*.08,-d/2+bar/2,w*.24,bar,h-4,3,'#c4cec6',false,4);
 this.box(-w*.12,.18,-d*.08,w*.51,.2,d*.57,'#bdc3b4',7);this.noPlant(-w*.12,-d*.08,w*.5,d*.57);
 this.local(w/2,0,5,Math.PI/2,()=>{this.entry(9,0,4.0,'北京大学医院',.4);this.box(0,4.6,1.8,16,.2,4.1,'#8eaaa4',9,1.3);});
 for(let f=1;f<4;f++){this.box(0,1+f*4.2,d/2+.1,w,.19,.3,'#c7d4cf',10,.9);this.box(w*.23,1+f*4.2,-d/2-.1,w*.54,.19,.3,'#c7d4cf',10,.9);}
 this.local(w/2-wing/2,0,0,0,()=>this.drainpipes(wing,d,h));this.noPlant(w/2+1.6,5,6,18);
};
P.chengfuyuan=function(p,w,d){
 this.block(0,0,w,d,p.h,1,'#c1c3b7',false,5);this.entry(4.8,d/2,3.2,'',.35);
 this.box(0,3.7,d/2+.9,w-.2,.16,2.2,'#697e73',9,1.35);
 this.lettering('成府园食堂',0,4.65,d/2+.35,Math.min(17,w*.77),1.0,0,'#635447');
 for(let s of[-1,1])this.window(s*w*.29,2.05,d/2+.2,w*.24,2.45,0,'#73837a');
 this.parapet(0,p.h+.44,0,w,d,cream,.5);this.box(w*.30,p.h+1,-d*.1,3,1.25,3,'#87958b',9,1.8);this.noPlant(0,d/2+1.3,w,5);this.drainpipes(w,d,p.h);
};
P.yannanGarden=function(p,w,d){
 const bx=-w/2,bz=-d/2;
 const wall=(a,b)=>{let mid=[(a[0]+b[0])/2,(a[1]+b[1])/2],len=Math.hypot(b[0]-a[0],b[1]-a[1]),r=-Math.atan2(b[1]-a[1],b[0]-a[0]);this.local(mid[0],0,mid[1],r,()=>{this.box(0,.80,0,len,1.6,.5,'#8d9284',10,.1);this.box(0,1.65,0,len,.14,.65,'#797f72',2,.2);});};
 wall([bx,bz],[w/2,bz]);wall([bx,bz],[bx,30]);wall([bx,40],[bx,d/2]);
 wall([w/2,bz],[w/2,-45]);wall([w/2,-33],[w/2,d/2]);
 const southGate=(487-p.x)*Y.DATA.scale;wall([bx,d/2],[southGate-3.5,d/2]);wall([southGate+3.5,d/2],[w/2,d/2]);
 this.local(southGate,0,d/2,0,()=>{for(let s of[-1,1])this.box(s*3.5,1.1,0,.75,2.2,.9,'#969b8a',10);this.sign('燕南园',6.8,1.3,.35,4.2,1.05,0,true);});
 const green=Y.DATA.toWorld([508,484]),center=Y.DATA.toWorld([p.x,p.z]);this.box(green[0]-center[0],.04,green[1]-center[1],26,.035,25,'#8c9c77',0);
};
P.site=function(){ /* logical compound; constituent models carry pick geometry */ };
})(YY);
;
(function(Y){'use strict';const P=Y.Builder.prototype,G=Y.Geo,M=Y.M;
const H={brick:'#a4a49b',darkBrick:'#858b82',stone:'#b3b4a9',wood:'#683b32',trim:'#9b5848',roof:'#666c64',green:'#466554',glass:'#5f716e',door:'#303a40'};
P.heritageBox=Y._CK.mkBox(undefined,18,.6);
P.heritagePlaque=function(text,x,y,z,w=.36,h=.36,r=0,round=false){
 const key='historic-plaque-'+text+'-'+round;let uv=this.signs.get(key);
 if(!uv){let k=this.nSigns++,px=k%8*512,py=Math.floor(k/8)*128,ctx=this.ctx;ctx.clearRect(px,py,512,128);ctx.save();ctx.translate(px+256,py+64);ctx.fillStyle=round?'#8d3f3d':'#283c40';ctx.strokeStyle=round?'#bf8a7b':'#a1aaa4';ctx.lineWidth=2;
 if(round){ctx.beginPath();ctx.ellipse(0,0,58,59,0,0,Math.PI*2);ctx.fill();ctx.stroke()}else{ctx.fillRect(-90,-55,180,110);ctx.strokeRect(-88,-53,176,106)}
 ctx.fillStyle='#e2e3d6';ctx.font='600 72px serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(text,0,4);ctx.restore();uv=[px/4096,1-(py+128)/4096,512/4096,128/4096];this.signs.set(key,uv)}
 let use=round?[uv[0]+uv[2]*(192/512),uv[1],uv[2]*128/512,uv[3]]:[uv[0]+uv[2]*(160/512),uv[1],uv[2]*192/512,uv[3]];
 this.mesh('plane',this.geo('plane',G.plane),x,y,z,w,h,1,'#ffffff',8,.95,r,use);
};
P.heritageWindow=function(x,y,z,w,h,r=0,arched=false,wood=H.wood){const muntin=wood===H.wood?H.trim:wood;this.local(x,y,z,r,()=>{
 this.box(0,0,-.028,w+.15,h+.15,.11,'#454840',18,.7);
 this.box(0,0,.034,w-.12,h-.12,.035,H.glass,5,.75);
 for(let s of[-1,1]){this.box(s*(w/2-.05),0,.10,.10,h,.12,wood,20,.9);this.box(0,s*(h/2-.05),.10,w,.10,.12,wood,20,.9)}
 this.box(0,0,.12,.045,h-.15,.10,muntin,20,.95);
 this.box(0,h*.16,.13,w-.15,.047,.10,muntin,20,.95);
 for(let s of[-1,1])this.box(s*w*.247,-h*.19,.13,.031,h*.58,.09,muntin,20,.95);
 this.box(0,-h/2-.10,.045,w+.27,.13,.29,H.stone,10,.92);
 this.box(0,h/2+.10,-.06,w+.25,.14,.13,'#b0afa3',18,.7);
 if(arched){const k='heritage-window-lintel';let g=this.geo(k,()=>{let q=new G.Geometry();for(let i=0;i<16;i++){let a=Math.PI*i/16,b=Math.PI*(i+1)/16;const pt=(t,R)=>[Math.cos(t)*R,Math.sin(t)*R*.35,0];q.quad(pt(a,.50),pt(b,.50),pt(b,.61),pt(a,.61))}return q});this.mesh(k,g,0,h/2-.02,.09,w,1,1,'#b7b3a6',18,.82)}
 });};
P.heritageDoor=function(x,y,z,w=1.3,h=2.5,r=0,color=H.wood){this.local(x,y,z,r,()=>{
 this.box(0,h/2,0,w+.17,h+.18,.22,'#4a4e46',18,.7);
 const dark=color===H.door,panelColor=dark?'#253039':'#56352f',frameColor=dark?'#344149':H.trim;
 for(let s of[-1,1]){this.box(s*w*.252,h/2,.10,w*.485,h,.09,color,20,.9);
 for(let yy of[h*.20,h*.56,h*.83]){this.box(s*w*.25,yy,.16,w*.37,h*.22,.02,panelColor,20,.9);for(let side of[-1,1])this.box(s*w*.25+side*w*.19,yy,.181,.022,h*.24,.025,frameColor,20,.92)}
 this.mesh('torus',this.geo('torus',()=>G.torus(24,8)),s*w*.11,h*.51,.24,.067,.090,.025,'#a39c73',9,.98);}
 this.box(0,-.045,.1,w+.4,.16,.47,H.stone,10,.2);
 });};
P.heritageArch=function(x,spring,z,gap,rise,depth=.46,part=.7){
 const key='heritage-arch-spandrel',g=this.geo(key,()=>{let a=new G.Geometry();for(let i=0;i<32;i++){let t=i/32*Math.PI,u=(i+1)/32*Math.PI,A=[-.5*Math.cos(t),Math.sin(t)],B=[-.5*Math.cos(u),Math.sin(u)];
 for(let s of[-1,1]){let z=s*.5;a.quad([A[0],A[1],z],[B[0],B[1],z],[B[0],1.23,z],[A[0],1.23,z]);}
 a.quad([A[0],A[1],-.5],[A[0],A[1],.5],[B[0],B[1],.5],[B[0],B[1],-.5]);
 }a.quad([-.5,1.23,-.5],[.5,1.23,-.5],[.5,1.23,.5],[-.5,1.23,.5]);return a});
 this.mesh(key,g,x,spring,z,gap,rise,depth,H.brick,18,part);
 const key2='heritage-arch-voussoirs',ring=this.geo(key2,()=>{let a=new G.Geometry();for(let i=0;i<21;i++){let t=(i+.035)/21*Math.PI,u=(i+.965)/21*Math.PI;let f=(a,r,z)=>[-.5*Math.cos(a)*r,Math.sin(a)*r,z];a.quad(f(t,1,.5),f(u,1,.5),f(u,1.16,.5),f(t,1.16,.5));a.quad(f(t,1,-.5),f(u,1,-.5),f(u,1.16,-.5),f(t,1.16,-.5));}return a});
 this.mesh(key2,ring,x,spring,z,gap,rise,depth+.024,'#b7b7ac',18,part+.05);
};
P.heritageRoof=function(x,y,z,w,d,h,kind='gable',col=H.roof,detailed=false,part=2.0){this.local(x,y,z,0,()=>{
 const hip=kind==='hip',key='heritage-roof-'+kind;
 let g=this.geo(key,()=>{let q=new G.Geometry();if(!hip){q.quad([-.5,0,.5],[.5,0,.5],[.5,1,0],[-.5,1,0]);q.quad([.5,0,-.5],[-.5,0,-.5],[-.5,1,0],[.5,1,0]);}
 else{q.quad([-.5,0,.5],[.5,0,.5],[.26,1,0],[-.26,1,0]);q.quad([.5,0,-.5],[-.5,0,-.5],[-.26,1,0],[.26,1,0]);q.tri([-.5,0,-.5],[-.5,0,.5],[-.26,1,0]);q.tri([.5,0,.5],[.5,0,-.5],[.26,1,0]);}return q});
 this.mesh(key,g,0,0,0,w,h,d,col,19,part);
 this.box(0,-.08,0,w,.15,d,'#4e5148',20,part-.1);
 if(!hip){let ge=this.geo('heritage-gable-wall',()=>new G.Geometry().tri([0,0,-.5],[0,1,0],[0,0,.5]));for(let s of[-1,1])this.mesh('heritage-gable-wall',ge,s*(w/2-.53),-.09,0,1,h,d-1.0,H.brick,18,part-.15);}
 let rr=w*(hip?.52:1);this.beam([-rr/2,h+.03,0],[rr/2,h+.03,0],.105,col,19,part+.1);
 for(let s of[-1,1]){
 this.box(0,-.19,s*d/2,w,.18,.11,'#596253',20,part-.15);
 for(let a=-w/2+.2;a<w/2-.1;a+=.48)this.box(a,-.11,s*(d/2-.15),.085,.11,.64,'#81634f',20,part-.17);
 }
 if(detailed){const tile=this.geo('heritage-eave-tile',()=>{let q=new G.Geometry();for(let i=0;i<8;i++){let a=Math.PI*i/8,b=Math.PI*(i+1)/8;let A=[Math.cos(a)*.5,Math.sin(a)],B=[Math.cos(b)*.5,Math.sin(b)];q.quad([A[0],A[1],-.5],[B[0],B[1],-.5],[B[0],B[1],.5],[A[0],A[1],.5]);}return q});
 for(let s of[-1,1])for(let a=-w/2+.15;a<w/2-.10;a+=.245)for(let row=0;row<2;row++){let zz=s*(d/2-.15-row*.28),yy=(.15+row*.28)*h/(d/2);this.mesh('heritage-eave-tile',tile,a,yy,zz,.18,.055,.35,col,19,part+.06);}
 }
 });};
P.heritageDrain=function(x,y,z,h,r=0){this.local(x,y,z,r,()=>{this.cyl(0,0,0,.055,h,H.green,12,1,9,.8);for(let yy=.7;yy<h;yy+=1.5)this.box(0,yy,-.03,.17,.055,.18,H.green,9,.8);this.beam([0,.03,0],[.16,.03,.17],.055,H.green,9,.8);});};
P.heritageFloor=function(w,d){this.solid(0,0,w+.15,d+.15);this.box(0,.23,0,w+.35,.46,d+.35,'#8f9387',10,.12);};
P.heritageSmallHouse=function(x,z,w,d,h,n=1,options={}){this.local(x,0,z,options.r||0,()=>{
 this.heritageFloor(w,d);this.box(0,.46+h/2,0,w,h,d,H.brick,18,.6);
 let bays=options.bays||Math.max(2,Math.round(w/3.3));
 for(let side of[-1,1])for(let f=0;f<n;f++)for(let j=0;j<bays;j++){let xx=-w*.40+(j+.5)*w*.8/bays;
 this.heritageWindow(xx,2.0+f*(h/n),side*(d/2+.022),Math.min(1.37,w/bays*.53),n===1?1.80:1.95,side<0?Math.PI:0,!!options.arched)}
 for(let side of[-1,1])for(let f=0;f<n;f++)for(let j of[-.26,.26])this.heritageWindow(side*(w/2+.03),2.0+f*h/n,j*d,1.25,1.8,side*Math.PI/2,!!options.arched);
 if(options.door!==false)this.heritageDoor(options.doorX||0,.45,d/2+.03,1.32,2.5);
 if(n>1)this.box(0,h/n+.46,0,w+.18,.15,d+.18,'#a6a699',18,1.0);
 if(options.roofTurn)this.local(0,0,0,Math.PI/2,()=>this.heritageRoof(0,h+.46,0,d+1.05,w+1.05,options.rise||2.15,options.roof||'gable',options.roofColor||H.roof,!!options.detailed));
 else this.heritageRoof(0,h+.46,0,w+1.05,d+1.05,options.rise||2.15,options.roof||'gable',options.roofColor||H.roof,!!options.detailed);
 for(let s of[-1,1])this.heritageDrain(s*(w/2+.075),.5,d/2+.12,h);
 });};
P.heritageDormer=function(x,y,z,w=1.5,h=1.2,d=1.3){this.local(x,y,z,0,()=>{this.box(0,h/2,0,w,h,d,H.brick,18,2.3);this.heritageWindow(0,h*.47,d/2+.03,w*.64,h*.75,0,false);this.box(0,h+.04,0,w+.32,.14,d+.3,H.wood,20,2.5)});};
P.heritage66=function(p,w,d){const n=p.houseNumber,h=7.8,ground=3.75,porch=2.6,front=d/2;
 this.heritageFloor(w,d);
 this.box(0,.46+ground/2,-porch/2,w,ground,d-porch,H.brick,18,.6);
 this.box(0,.46+ground+(h-ground)/2,0,w,h-ground,d,H.brick,18,1.15);
 this.box(0,ground+.44,0,w+.16,.20,d+.16,'#92978c',18,1.10);
 const col=.49,span=(w-col)/3,gap=span-col;
 for(let k=0;k<4;k++)this.box(-w/2+col/2+k*span,.46+ground/2,front-.21,col,ground,.47,H.brick,18,.65);
 for(let k=0;k<3;k++)this.heritageArch(-w/2+col+gap/2+k*span,2.47,front-.21,gap,.88,.47,.65);
 this.heritageBox('heritage-arcade-header',0,3.88,front-.21,w,.70,.47,H.brick,18,.70);
 this.local(w/2-.21,0,front-porch/2,Math.PI/2,()=>{this.heritageArch(0,2.46,0,porch-.5,.78,.43,.65);this.heritageBox('heritage-arcade-header',0,3.80,0,porch-.4,.87,.43,H.brick,18,.7);});
 this.box(-w/2+.2,2.20,front-porch/2,.40,3.45,porch-.45,H.brick,18,.65);
 this.heritageDoor(w*.28,.47,front-porch+.055,1.42,2.55);
 for(let x of[-w*.30,0])this.heritageWindow(x,2.11,front-porch+.06,1.45,1.92);
 for(let side of[-1,1]){
 for(let xx of[-.34,-.12,.12,.34])this.heritageWindow(xx*w,6.22,side*(d/2+.035),1.00,2.07,side<0?Math.PI:0);
 for(let zz of[-.30,0,.28]){this.heritageWindow(side*(w/2+.035),6.22,zz*d,zz===.28?1.70:1.06,2.07,side*Math.PI/2);if(zz<.1)this.heritageWindow(side*(w/2+.035),2.12,zz*d,1.45,1.98,side*Math.PI/2)}
 this.heritageDrain(side*(w/2+.09),.30,front+.04,7.80);
 }
 this.box(0,7.98,0,w+.22,.18,d+.22,'#91988c',18,1.32);
 this.heritageRoof(0,8.14,0,w+1.35,d+1.35,2.05,'hip','#77756b',true);
 for(let side of[-1,1]){this.box(0,7.99,side*(d+1.35)/2,w+1.35,.14,.12,H.green,20,2);this.box(side*(w+1.35)/2,7.99,0,.12,.14,d+1.35,H.green,20,2);}
 this.heritageDormer(0,9.80,.28,2.18,1.3,1.65);
 this.heritagePlaque(String(n),-.9,6.30,front+.052,.47,.47,0,true);
 this.steps(w*.30,front+1.24,2.80,4,.46);
 this.noPlant(0,front+1,w+6,10);
};
P.heritage53=function(p,w,d){let h=7.5;this.heritageSmallHouse(0,0,w,d,h,2,{door:false,detailed:true,arched:true,rise:2.70});
 const ex=w*.24,ez=d/2+1.0,pw=3.5,pd=2.25;
 this.box(ex,.35,ez,pw+.4,.7,pd+.2,H.stone,10,.2);
 for(let s of[-1,1])this.box(ex+s*(pw/2-.23),1.91,ez,.46,3.10,pd,H.brick,18,.65);
 this.box(ex,3.58,ez,pw+.18,.20,pd+.15,H.stone,10,1.2);
 this.box(ex,4.06,ez+pd/2-.10,pw,.76,.28,H.brick,18,1.25);
 for(let s of[-1,1])this.box(ex+s*(pw/2-.11),4.06,ez,.24,.76,pd,H.brick,18,1.25);
 this.heritageDoor(ex,.70,d/2+.03,1.46,2.58);this.heritagePlaque('53',ex+pw/2+.16,2.55,ez+pd/2+.04,.38,.29);
 this.steps(ex,ez+pd/2+1.4,2.30,4,.66);
 for(let s of[-1,1])this.beam([ex+s*1.2,1.50,ez+pd/2],[ex+s*1.2,.88,ez+pd/2+1.8],.027,'#7b7c70',9,.45);
 for(let xx of[-.29,0,.29])this.heritageDormer(xx*w,8.92,d*.29,1.30,1.25,1.55);
 this.noPlant(ex,ez+3,pw+4,9);
};
P.heritageScreen=function(length,height=1.85){
 this.box(0,.20,0,length,.40,.29,H.darkBrick,18,.2);
 const cols=Math.floor(length/.08),rows=30,dx=length/cols,dy=(height-.47)/rows;
 for(let row=0;row<rows;row++)for(let col=0;col<cols;col++){
 const cx=col%6,cy=row%6,omit=((cx===2||cx===3)&&(cy>=1&&cy<=4))||((cy===2||cy===3)&&(cx>=1&&cx<=4));if(omit)continue;
 this.heritageBox('heritage-screen-brick',-length/2+(col+.5)*dx,.40+(row+.5)*dy,0,dx-.006,dy-.006,.27,(col+row)%5===0?'#9a9d91':H.brick,22,.25);
 }this.box(0,height+.03,0,length+.07,.15,.37,'#81897c',18,.35);
};
P.heritageGate=function(p,gateZ){let gap=1.64,outer=2.7;
 for(let s of[-1,1])this.box(s*(gap/2+.25),1.60,gateZ,.50,3.20,.72,H.brick,18,.6);
 this.box(0,3.12,gateZ,outer,.36,.72,H.brick,18,.8);
 this.heritageDoor(0,.13,gateZ+.02,gap,2.63,0,H.door);this.box(0,2.83,gateZ+.11,gap,.16,.15,H.door,20,.9);
 this.heritageRoof(0,3.46,gateZ,3.24,1.81,.65,'gable','#697265',true,2.10);
 this.box(0,2.95,gateZ+.45,2.18,.39,.07,'#a8793f',20,1);
 if(p.houseNumber===57)this.lettering('居故兰友冯',0,2.96,gateZ+.50,1.97,.26,0,'#222d26');
 else this.lettering('燕南园',0,2.96,gateZ+.50,1.18,.24,0,'#343b2d');
 this.heritagePlaque(String(p.houseNumber),1.08,2.05,gateZ+.40,.35,.28);
 for(let s of[-1,1]){this.box(s*.83,.22,gateZ+.30,.28,.42,.38,'#a4ac9e',10,.4);this.sphere(s*.83,.55,gateZ+.33,.125,.14,.12,'#a7ada0',10,.4,true)}
 this.box(0,.08,gateZ+.82,2.85,.15,.95,H.stone,10,.1);
};
P.heritageCourt=function(p,w,d){let f=p.heritageModel.form,hand=p.heritageModel.hand||1;
 const rearD=d*.36,rearZ=-d/2+rearD/2,hh=3.35,wingW=w*.29,wingD=d*.49;
 if(f==='screen-court'){
 this.heritageSmallHouse(0,rearZ,w*.84,rearD,hh,1,{doorX:-w*.12,bays:4,rise:1.7,detailed:true});
 this.heritageSmallHouse(-hand*(w*.5-wingW/2),d*.01,wingW,wingD,3.15,1,{door:false,rise:1.75,detailed:true,roofTurn:true,r:0});
 for(let s of[-1,1]){let len=(w-2.72)/2;this.local(s*(1.36+len/2),0,d/2,0,()=>this.heritageScreen(len));}
 this.heritageGate(p,d/2);
 for(let s of[-1,1])this.box(s*w/2,1.02,d*.06,.27,2.04,d*.87,H.brick,18,.25);
 this.box(hand*w*.16,.12,d*.09,w*.5,.13,d*.43,'#778a63',0,.1);
 this.box(0,.13,d*.25,1.4,.10,d*.51,'#aea997',21,.1);
 if(p.houseNumber===57){for(let [xx,zz,hh2]of[[-.29,-.02,8.1],[.29,-.05,9.0],[.23,.24,7.6]])this.heritagePine(xx*w,zz*d,hh2);}
 }else{
 this.heritageSmallHouse(0,rearZ,w,rearD,hh,1,{bays:f==='five-bay-hip'?5:4,rise:1.80,roof:f==='five-bay-hip'?'hip':'gable',detailed:p.houseNumber===55});
 if(f!=='five-bay-hip')this.heritageSmallHouse(hand*(w/2-wingW/2),d*.02,wingW,wingD,hh,1,{door:false,rise:1.74,detailed:p.houseNumber===55,roofTurn:true});
 if(f==='u-court')this.heritageSmallHouse(-hand*(w/2-wingW/2),d*.02,wingW,wingD,hh*.91,1,{door:false,rise:1.55,roofTurn:true});
 const vz=rearZ+rearD/2+.68;this.box(-hand*w*.07,.35,vz,w*.61,.21,1.43,H.stone,10,.25);
 for(let i=0;i<5;i++)this.box(-w*.33+i*w*.16,1.93,vz+.43,.11,3.12,.11,H.wood,20,1.05);
 this.box(0,3.46,vz+.43,w*.76,.12,.16,H.wood,20,1.05);
 this.box(-hand*w*.11,.08,d*.15,w*.45,.08,d*.42,'#869376',0,.1);
 this.box(0,.15,d*.29,1.45,.09,d*.45,'#b2ac9b',21,.1);
 if(f==='five-bay-hip'){this.box(w*.5+.35,.37,d*.13,.45,.72,d*.50,H.brick,18,.25);this.box(w*.5+.35,.76,d*.13,.65,.10,d*.50,H.stone,10,.3)}
 if(f==='l-court')this.heritagePlaque(String(p.houseNumber),hand*(w/2-wingW/2),3.46,d*.02+wingD/2+.053,.43,.43,0,true);else this.heritagePlaque(String(p.houseNumber),hand*(w/2+.04),2.5,0,.44,.44,hand*Math.PI/2,true);
 }
 this.noPlant(0,0,w+2,d+2);this.noPlant(0,d/2+2,6,5);
};
P.heritagePine=function(x,z,h){this.local(x,0,z,0,()=>{
 const rng=M.rng(Math.round((x+20)*233+(z+20)*53+h*31));
 this.cyl(0,0,0,.18,h*.95,'#646150',12,.52,20,.15);
 const needles=this.geo('heritage-pine-needles',()=>{let q=new G.Geometry();for(let j=0;j<24;j++){let a=j*2.39996,yy=.15+.7*((j*7)%23)/23,len=.3+.23*((j*11)%17)/17;let dir=[Math.cos(a)*.82,yy-.26,Math.sin(a)*.82],base=[0,(j%3)*.055,0],tip=M.add(base,M.mul(dir,len)),side=[-Math.sin(a)*.010,0,Math.cos(a)*.010];q.tri(M.add(base,side),M.sub(base,side),tip);}return q});
 for(let k=0;k<9;k++){let ang=k*2.39,yy=h*(.42+k*.062),reach=(9-k)*.16+1.0;let a=[Math.cos(ang)*reach,yy,Math.sin(ang)*reach];this.beam([0,yy-.65,0],a,.052,'#696652',20,.15);
  for(let branch=0;branch<4;branch++){let phi=ang+(branch-1.5)*.38,r=reach*(.42+branch*.19);this.beam([a[0]*.30,yy-.30,a[2]*.30],[Math.cos(phi)*r,yy+.18,Math.sin(phi)*r],.024,'#676750',20,.15);}
  for(let t=0;t<150;t++){let phi=rng()*Math.PI*2,rr=Math.sqrt(rng()),xx=a[0]+Math.cos(phi)*reach*.64*rr,zz=a[2]+Math.sin(phi)*reach*.64*rr,yyy=yy+(rng()-.5)*.72+.21*(1-rr);let scale=.72+rng()*.75;this.mesh('heritage-pine-needles',needles,xx,yyy,zz,scale,scale,scale,['#4a6046','#526a4e','#596d51','#65785b'][t%4],23,.15,rng()*Math.PI*2);}
 }
 for(let t=0;t<65;t++){let a=t*2.399,r=Math.sqrt(rng())*.56;this.mesh('heritage-pine-needles',needles,Math.cos(a)*r,h*(.94+rng()*.06),Math.sin(a)*r,.9,.9,.9,'#556b4c',23,.15,a);}
 });};
P.heritage61=function(p,w,d){
 const leftW=w*.67,leftX=-w*.165,rightW=w*.33,rightX=w*.335;
 this.heritageSmallHouse(leftX,0,leftW,d,7.4,2,{door:false,roof:'hip',roofColor:'#777063',rise:2.0,bays:2});
 this.local(rightX,0,d*.10,0,()=>{this.heritageFloor(rightW,d*.80);this.box(0,2.25,0,rightW,3.60,d*.80,H.brick,18,.6);this.box(0,4.13,0,rightW+.2,.20,d*.80+.2,H.stone,10,1.1);this.box(0,4.59,d*.4,rightW,.83,.27,H.brick,18,1.2);for(let side of[-1,1])this.box(side*rightW/2,4.59,0,.26,.83,d*.80,H.brick,18,1.2);this.heritageWindow(0,2.2,d*.4+.025,rightW*.60,1.80,0,false,'#afb6ab');});
 this.heritageDoor(-w*.26,.45,d/2+.08,1.23,2.45);
 this.heritagePlaque('61',-w*.34,2.70,d/2+.17,.38,.29);
 this.noPlant(0,0,w+2,d+2);
};
P.historicVilla=function(p,parcelW,parcelD){const cfg=p.heritageModel;if(!cfg)throw new Error('Missing heritageModel for '+p.id);const [sx,sz]=cfg.bodyScale||[1,1],w=parcelW*sx,d=parcelD*sz;
 if(cfg.form==='arcade66'||cfg.form==='arcade60')this.heritage66(p,w,d);
 else if(cfg.form==='western61')this.heritage61(p,w,d);
 else if(cfg.form==='dormer53')this.heritage53(p,w,d);
 else if(['l-court','screen-court','u-court','five-bay-hip'].includes(cfg.form))this.heritageCourt(p,w,d);
 else{
 const n=cfg.floors,h=n===2?7.3:3.55;
 this.heritageSmallHouse(0,0,w,d,h,n,{arched:cfg.form==='western54',roof:cfg.form==='western61'?'hip':'gable',bays:cfg.form==='row'?6:undefined,rise:n===2?2.10:1.65});
 this.heritagePlaque(String(p.houseNumber),w*.26,2.6,d/2+.14,.39,.30);
 if(cfg.form==='western61'){
 this.box(w*.24,3.90,d/2+1,4.1,.21,2.2,H.stone,10,1.1);for(let side of[-1,1])this.box(w*.24+side*1.95,5.38,d/2+1.8,.09,2.8,.09,H.wood,20,1.25);this.box(w*.24,4.25,d/2+2.0,4.1,.45,.13,H.wood,20,1.15);
 }
 this.noPlant(0,0,w+3,d+4);
 }
 const end=cfg.approachLocal?.[1]||parcelD/2+1.5,begin=d/2+.40;
 if(cfg.form==='dormer53'){this.box(w*.12,.15,end,w*.24+1.25,.085,1.15,'#b0aa99',21,.08);this.box(w*.24,.15,(end+d/2+3.25)/2,1.45,.085,Math.abs(end-d/2-3.25)+.8,'#b0aa99',21,.08);}else if(end>begin)this.box(0,.19,(begin+end)/2,1.25,.065,end-begin,'#b0aa99',21,.08);
};
const gardenV7=P.yannanGarden;
P.heritageBollard=function(x,z){this.local(x,0,z,0,()=>{const key='heritage-circular-lamp',g=this.geo(key,()=>{let g=new G.Geometry();for(let k=0;k<40;k++){let a=2*Math.PI*k/40,b=2*Math.PI*(k+1)/40;const pt=(t,inner,Z)=>{let x=Math.cos(t),y=Math.sin(t);let r=inner?.31:.5/Math.max(Math.abs(x),Math.abs(y));return[x*r,y*r,Z]};for(let Z of[-.06,.06])g.quad(pt(a,true,Z),pt(b,true,Z),pt(b,false,Z),pt(a,false,Z));g.quad(pt(a,true,-.06),pt(b,true,-.06),pt(b,true,.06),pt(a,true,.06));}return g});this.mesh(key,g,0,.48,0,.63,.63,.8,'#51584b',20,.1);this.box(0,.10,0,.16,.20,.08,'#595e50',20,.1);this.box(0,.255,.018,.29,.045,.038,'#baa77b',12,.1)});};
P.yannanGarden=function(p,w,d){gardenV7.call(this,p,w,d);
 for(let [a,b]of[[[-w/2,-d/2],[w/2,-d/2]],[[-w/2,-d/2],[-w/2,29]],[[w/2,-32],[w/2,d/2]]]){
 const len=Math.hypot(b[0]-a[0],b[1]-a[1]),ang=-Math.atan2(b[1]-a[1],b[0]-a[0]);this.local((a[0]+b[0])/2,0,(a[1]+b[1])/2,ang,()=>{
 for(let s of[-1,1])for(let row=0;row<4;row++)for(let xx=-len/2+.35;xx<len/2-.2;xx+=.64){this.sphere(xx+(row%2)*.14,.22+row*.36,s*.285,.34,.23,.065,row%2?'#9a9e8c':'#a9aa98',10,.12,false)}
 });}
 const center=Y.DATA.toWorld([p.x,p.z]);for(let [x,z]of[[487,524],[487,511],[500,485],[500,476],[496,465],[481,465],[526,465],[547,477],[547,499],[533,512]]){let q=Y.DATA.toWorld([x,z]);this.heritageBollard(q[0]-center[0]+1.45,q[1]-center[1]);}
 for(let i=0;i<22;i++){let x=-4+Math.sin(i*2.39)*15,z=3+Math.cos(i*2.39)*12;this.sphere(x,.10,z,.30,.09,.22,'#9e9475',10,.04,true)}
};
})(YY);

;
(function(Y){'use strict';const P=Y.Builder.prototype,G=Y.Geo,M=Y.M,TAU=Math.PI*2;
const C={stone:'#b0afa4',edge:'#c2c1b6',concrete:'#a49e8d',shadow:'#797c70',tile:'#646b68',red:'#7b4432',wood:'#72503b',green:'#486b59',bell:'#4d594e',dark:'#263f3b'};
function tube(g,pts,r,n=9){let rings=[],normals=[];for(let i=0;i<pts.length;i++){let d=M.norm(M.sub(pts[Math.min(pts.length-1,i+1)],pts[Math.max(0,i-1)])),s=M.norm(M.cross(d,Math.abs(d[1])>.95?[1,0,0]:[0,1,0])),v=M.cross(d,s);let nn=Array.from({length:n},(_,j)=>M.add(M.mul(s,Math.cos(j*TAU/n)),M.mul(v,Math.sin(j*TAU/n))));normals.push(nn);rings.push(nn.map(q=>M.add(pts[i],M.mul(q,r))));}for(let i=1;i<rings.length;i++)for(let j=0;j<n;j++){let k=(j+1)%n;g.tri(rings[i-1][j],rings[i-1][k],rings[i][k],undefined,[normals[i-1][j],normals[i-1][k],normals[i][k]]);g.tri(rings[i-1][j],rings[i][k],rings[i][j],undefined,[normals[i-1][j],normals[i][k],normals[i][j]]);}return g;}
function annular(n,profile,corner=0){const g=new G.Geometry();for(let k=0;k<profile.length-1;k++)for(let i=0;i<n;i++)for(let j=0;j<8;j++){const at=(ring,u)=>{let a=i*TAU/n,b=(i+1)*TAU/n,[r,y]=profile[ring],v=1-u;return[(Math.cos(a)*v+Math.cos(b)*u)*r,y+corner*Math.pow(Math.abs(u*2-1),8)*(1-ring/(profile.length-1)),(Math.sin(a)*v+Math.sin(b)*u)*r]};let u=j/8,v=(j+1)/8;g.quad(at(k,v),at(k,u),at(k+1,u),at(k+1,v));}return g;}
function radialPoint(a,r,y){return[Math.cos(a)*r,y,Math.sin(a)*r];}
P.lakeOctagonRoof=function(key,n,r,y,h,part=2){
 const prof=[[r,.09],[r*.98,0],[r*.93,.055],[r*.79,h*.16],[r*.60,h*.43],[r*.34,h*.76],[r*.065,h]],q=this.geo(key,()=>annular(n,prof,.19));this.mesh(key,q,0,y,0,1,1,1,C.tile,25,part);
 const ts=key+'-tile-ribs',geom=this.geo(ts,()=>{let g=new G.Geometry();for(let i=0;i<n;i++){const a=i*TAU/n,b=(i+1)*TAU/n,count=Math.max(8,Math.round(r*.765/.32));for(let j=0;j<=count;j++){let u=j/count,pts=[];for(let k=1;k<prof.length;k++){let R=prof[k][0],yy=prof[k][1]+.035+.19*Math.pow(Math.abs(u*2-1),8)*(1-k/(prof.length-1));pts.push([(Math.cos(a)*(1-u)+Math.cos(b)*u)*R,yy,(Math.sin(a)*(1-u)+Math.sin(b)*u)*R]);}tube(g,pts,.046,6);}}return g;});this.mesh(ts,geom,0,y,0,1,1,1,'#747a73',25,part+.015);
 this.cyl(0,y+h-.07,0,.20,.37,'#777b6f',12,.75,25,part+.08);this.sphere(0,y+h+.37,0,.22,.22,.22,'#9a9684',10,part+.09,true);
};
P.lakePagoda=function(p){
 this.noPlant(0,0,21,21);this.solid(0,0,10.9,10.9);
 for(let i=0;i<4;i++)this.cyl(0,i*.27,0,6.20-i*.24,.28,i%2?C.edge:C.stone,8,1,10,.09+i*.025);
 this.cyl(0,1.12,0,5.23,.40,C.concrete,8,1,24,.24);this.cyl(0,1.50,0,4.52,6.37,C.concrete,8,.985,24,.43);
 for(let i=0;i<8;i++){let a=(i+.5)*TAU/8,r=4.52*Math.cos(Math.PI/8)+.023;this.local(Math.cos(a)*r,0,Math.sin(a)*r,Math.PI/2-a,()=>{
 this.box(0,4.52,.055,2.41,4.92,.075,'#999787',24,.49);
 for(const s of[-1,1]){this.box(s*1.29,4.52,.135,.16,5.18,.17,'#bdb6a2',24,.56);this.box(0,4.52+s*2.58,.135,2.75,.15,.17,'#bcb39e',24,.56);}
 if(i%2===0){this.box(0,3.51,.172,1.48,3.22,.06,'#454d44',20,.64);this.box(0,3.51,.218,.052,3.2,.07,'#817964',20,.66);this.box(0,5.18,.135,1.72,.19,.15,C.edge,24,.57);}else{this.box(0,4.72,.145,1.85,2.66,.04,'#aaa390',24,.62);}
 this.box(0,1.66,.18,3.20,.28,.31,C.stone,10,.58);
 });}
 const levels=[8.10,10.32,12.48,14.57,16.61,18.61,20.57,22.49,24.37,26.21,28.01,29.77,31.49];
 for(let k=0;k<13;k++){
  const y=levels[k],r=6.02-.09*k-.0023*k*k,shaft=4.49-.09*k,dy=k<12?levels[k+1]-y:1.2,part=.85+k*.09;
  this.cyl(0,y-.77,0,shaft+.13,.26,'#b4ab96',8,1,24,part);
  if(k<12)this.cyl(0,y+.31,0,shaft-.07,dy-.03,C.concrete,8,.983,24,part+.045);
  const key='v10-eave-shell-'+k,roofH=k===12?3.16:.86,prof=k===12?[[r,.14],[r*.98,0],[r*.90,.13],[r*.72,.52],[r*.50,1.28],[r*.25,2.24],[.20,3.16]]:[[r,.16],[r*.985,.01],[r*.965,-.07],[r*.905,.01],[r*.825,.34],[r*.735,.73],[r*.69,.86]];
  this.mesh(key,this.geo(key,()=>annular(8,prof,.19)),0,y,0,1,1,1,'#838477',25,part+.23);
  const tk='v10-tower-cover-'+k,tg=this.geo(tk,()=>{let g=new G.Geometry();for(let i=0;i<8;i++){let a=i*TAU/8,b=(i+1)*TAU/8,n=Math.max(8,Math.floor(r*.765/.32));for(let j=0;j<=n;j++){let u=j/n,pts=[];for(let t=3;t<prof.length;t++){let [R,H]=prof[t];pts.push([(Math.cos(a)*(1-u)+Math.cos(b)*u)*R,H+.03+.19*Math.pow(Math.abs(2*u-1),8)*(1-t/(prof.length-1)),(Math.sin(a)*(1-u)+Math.sin(b)*u)*R]);}tube(g,pts,.041,6);}}return g;});this.mesh(tk,tg,0,y,0,1,1,1,'#b0aa95',25,part+.25);
  for(let i=0;i<8;i++){const a=(i+.5)*TAU/8,ap=shaft*Math.cos(Math.PI/8);this.local(Math.cos(a)*ap,0,Math.sin(a)*ap,Math.PI/2-a,()=>{
    if(k<12){let ww=k<3?.69:.52;this.box(0,y+1.08,.086,ww,.65,.06,'#3b4943',20,part+.16);for(let s of[-1,1])this.box(s*(ww/2+.053),y+1.08,.13,.065,.75,.16,'#b4ac98',24,part+.18);this.box(0,y+.68,.13,ww+.20,.13,.23,C.stone,10,part+.18);}
    for(let j=-1;j<=1;j++)this.local(j*(shaft*.23),y-.83,0,0,()=>{this.box(0,.12,.14,.34,.26,.52,'#b3aa95',24,part+.11);this.box(0,.32,.30,.72,.14,.43,'#999582',24,part+.13);this.box(0,.49,.48,.99,.14,.68,'#b2a993',24,part+.15);for(let s of[-1,1])this.box(s*.38,.55,.47,.15,.20,.57,'#979480',24,part+.17);this.box(0,.66,.69,.25,.12,1.09,'#b9b09b',24,part+.19);});
  });}
 }
 this.cyl(0,34.60,0,.38,.40,'#a7a18c',12,.84,24,2.30);this.sphere(0,35.06,0,.47,.40,.47,'#999480',10,2.33,true);this.cyl(0,35.29,0,.27,1.28,'#a29b87',12,.30,24,2.37);this.sphere(0,36.63,0,.20,.20,.20,'#a9a18b',10,2.4,true);this.cyl(0,36.76,0,.06,.24,'#6c7265',10,.05,9,2.42);
};
P.lakeLuce=function(p){this.noPlant(0,0,21,21);this.local(0,0,0,Math.PI/8,()=>{
 for(let i=0;i<4;i++)this.cyl(0,i*.28,0,8.20-.22*i,.28,i%2?C.edge:C.stone,8,1,10,.07+i*.03);
 this.cyl(0,1.12,0,7.68,.24,'#bebbad',8,1,10,.21);// One bounded recess behind the photographed entrance panel group. Other
 const enclosure297=this.geo('luce297-entry-recess',()=>{
  const g=G.cylinder(8),out=new G.Geometry();
  for(let i=0;i<8;i++)out.v.push(...g.v.slice(i*96+(i===1?48:0),(i+1)*96));
  const a=3*Math.PI/8,face=5.47*Math.cos(Math.PI/8),half=5.47*Math.sin(Math.PI/8),lo=1.4,hi=4.82,w=1.28,depth=.75;
  const at=(x,y,z=0)=>[(Math.cos(a)*(face+z)+Math.sin(a)*x)/5.47,(y-1.37)/3.88,(Math.sin(a)*(face+z)-Math.cos(a)*x)/5.47];
  const rect=(x0,x1,y0,y1)=>out.quad(at(x0,y0),at(x1,y0),at(x1,y1),at(x0,y1));
  rect(-half,-w,1.37,5.25);rect(w,half,1.37,5.25);rect(-w,w,1.37,lo);rect(-w,w,hi,5.25);
  out.quad(at(-w,lo,-depth),at(-w,hi,-depth),at(-w,hi),at(-w,lo));
  out.quad(at(w,hi,-depth),at(w,lo,-depth),at(w,lo),at(w,hi));
  out.quad(at(w,lo),at(w,lo,-depth),at(-w,lo,-depth),at(-w,lo));
  out.quad(at(w,hi,-depth),at(w,hi),at(-w,hi),at(-w,hi,-depth));
  out.quad(at(-w,lo,-depth),at(w,lo,-depth),at(w,hi,-depth),at(-w,hi,-depth));
  return out;
 });
 this.mesh('luce297-entry-recess',enclosure297,0,1.37,0,5.47,3.88,5.47,'#ddd7c6',24,.55);this.solid(0,0,10.7,10.7);
 for(let i=0;i<8;i++){let a=i*TAU/8,pt=radialPoint(a,7.10,1.38);this.cyl(pt[0],1.33,pt[2],.40,.23,C.stone,16,1,10,.4);this.cyl(pt[0],1.56,pt[2],.20,4.0,C.red,18,.92,20,.9);
 let mid=(i+.5)*TAU/8,face=5.47*Math.cos(Math.PI/8),bw=2*5.47*Math.sin(Math.PI/8);this.local(Math.cos(mid)*face,0,Math.sin(mid)*face,Math.PI/2-mid,()=>{
 if(i===1){
  const oldAdd=this.e.add;this.e.add=function(k,...args){return oldAdd.call(this,'luce297-entry-'+k,...args);};
  try{
   const W=2.38,H=3.32,bottom=1.4,green='#486b59',cuts=[-W/2,-W*.23,W*.23,W/2],bar=.065;
   for(let j=0;j<3;j++){
    const l=cuts[j],r=cuts[j+1],w=r-l,cx=(l+r)/2,split=bottom+H*.44,top=bottom+H,foot=1.36,latticeBottom=bottom+H*.67;
    this.box(cx,(foot+split)/2,.075,w-.025,split-foot,.085,green,20,.90);
    for(const x of[l+bar/2,r-bar/2])this.box(x,(foot+top)/2,.12,bar,top-foot,.12,green,20,.92);
    for(const y of[foot+bar/2,split,latticeBottom,top-bar/2])this.box(cx,y,.12,w,bar,.12,green,20,.92);
    const gy=(split+top)/2,gh=top-split-bar;
    this.box(cx,gy,-.07,w-2*bar+.008,gh+.008,.025,'#9faea1',5,.91);
    this.box(cx,split+H*.045,.13,w-2*bar,.028,.055,green,20,.94);
    const ly=(latticeBottom+top-bar)/2,lh=top-bar-latticeBottom,lw=w-2*bar;
    for(const t of[.12,.88])this.box(cx,latticeBottom+lh*t,.13,lw,.028,.055,green,20,.94);
    if(j===1){
     const pts=[[cx-lw*.40,ly,.14],[cx,ly+lh*.35,.14],[cx+lw*.40,ly,.14],[cx,ly-lh*.35,.14]];
     for(let k=0;k<4;k++)this.beam(pts[k],pts[(k+1)%4],.028,green,20,.95);
    }else this.box(cx,ly,.13,.028,lh,.055,green,20,.95);
   }
   const z=(7.10-5.47)*Math.cos(Math.PI/8),edge=7.10*Math.sin(Math.PI/8),gap=1.26,base=1.36,top=2.01;
   for(const sign of[-1,1]){
    const l=sign<0?-edge:gap,r=sign<0?-gap:edge,cx=(l+r)/2,w=r-l;
    for(const x of[l+.04,r-.04])this.box(x,(base+top)/2,z,.08,top-base,.10,C.red,20,.96);
    for(const y of[base+.04,top-.04])this.box(cx,y,z,w,.08,.10,C.red,20,.96);
    this.box(cx,(base+top)/2,z,.035,top-base-.16,.055,green,20,.97);
    for(const t of[-1,1])this.beam([l+.09,t<0?base+.10:top-.10,z],[r-.09,t<0?top-.10:base+.10,z],.035,green,20,.97);
   }
  }finally{this.e.add=oldAdd;}
 }else{this.v9Lattice(0,3.36,.045,bw-.25,2.85,0,true);this.box(0,1.76,.08,bw-.05,.65,.13,'#988979',18,.65);}this.v9PaintedBeam(0,5.21,(7.1-5.47)*Math.cos(Math.PI/8),5.2,.65);
 });
 this.local(pt[0],5.12,pt[2],Math.PI/2-a,()=>this.v9Bracket(0,0,0,.64));}
 this.lakeOctagonRoof('v10-luce-roof',8,9.01,5.73,3.34,2.1);
 });};
P.lakeStoneBoat=function(p,w=26,d=6.6){
 this.noPlant(0,0,w+4,d+8);
 const plan=[[-.5,-.30],[-.47,-.48],[-.36,-.5],[.37,-.5],[.47,-.43],[.5,-.20],[.5,.20],[.47,.43],[.37,.5],[-.36,.5],[-.47,.48],[-.5,.30]].map(q=>[q[0]*w,q[1]*d]);
 const hull=this.geo('v10-stone-hull',()=>{let g=new G.Geometry();const cy=x=>1.02+.49*Math.pow(Math.max(0,(Math.abs(x)/(w/2)-.68)/.32),1.3);for(let i=0;i<plan.length;i++){let a=plan[i],b=plan[(i+1)%plan.length];g.quad([b[0],.26,b[1]],[a[0],.26,a[1]],[a[0],cy(a[0]),a[1]],[b[0],cy(b[0]),b[1]]);}let top=G.polygon(plan,.99);g.v.push(...top.v);return g;});this.mesh('v10-stone-hull',hull,0,0,0,1,1,1,'#aeb2aa',10,.15);
 for(let x=-10.6;x<10.7;x+=1.34)for(let z=-2.32;z<2.4;z+=1.14)this.box(x,p.dock24?1.005:1.02,z,1.315,.10,1.112,(Math.round(x*10+z*10)%3)?'#b8baaf':'#a9afa4',10,.24);
 const curbKey='v10-stone-boat-curb'+(p.dock24?'-side-opening-v24':'');
 const curb=this.geo(curbKey,()=>{let g=new G.Geometry();for(const s of[-1,1]){let pts=[];const flush=()=>{if(pts.length>1)tube(g,pts,.13,12);pts=[]};for(let j=0;j<=120;j++){let x=-w/2+j*w/120,u=Math.abs(x)/(w/2),z=s*(d/2-.18)*(u>.88?1-(u-.88)*3.7:1),h=1.33+.64*Math.pow(Math.max(0,(u-.62)/.38),1.4);
 if(p.dock24&&s===p.dock24.side&&Math.abs(x)<p.dock24.gapHalf){flush();continue;}
 const q=[x,h,z];if(pts.length){const a=pts.at(-1);g.quad([a[0],1.0,a[2]],[x,1.0,z],q,a);}pts.push(q);}flush();}return g;});this.mesh(curbKey,curb,0,0,0,1,1,1,C.edge,10,1.0);
 for(let s of[-1,1]){let x=s*w*.491;this.beam([x,1.88,-d*.31],[x,1.88,d*.31],.14,C.edge,10,1.05);}
 for(let x=-11.8;x<12;x+=1.43)for(let s of[-1,1]){this.box(x,.57,s*(d/2+.012),.017,.48,.014,'#858f87',10,.18);this.box(x,.83,s*(d/2+.013),1.41,.018,.014,'#929b92',10,.19);}
 let points=plan.map(q=>{let a=this.world([q[0],0,q[1]]);return[a[0],a[2]]});this.mapBuildings.push({id:this.id,polygon:points,x:this.origin[0],z:this.origin[2],w,d,r:this.rotation,walkable:true});
};
P.lakeFlatBridge=function(p,w=4.4,d=7.15){this.noPlant(0,0,w+2,d+1.4);
 for(let i=0;i<5;i++){let z=-d/2+(i+.5)*d/5;this.box(0,.70,z,w,.29,d/5-.027,i%2?'#b7b9ae':'#a8afa4',10,.2);for(let s of[-1,1])this.box(s*(w/2-.19),.843,z,.35,.065,d/5-.03,C.edge,10,.42);}
 for(const z of[-d*.40,0,d*.40]){this.box(0,.36,z,w-.38,.43,.40,'#929d92',10,.1);this.box(0,.55,z,w-.17,.14,.57,'#a3aa9e',10,.15);}
};
P.lakeBellPavilion=function(p){this.noPlant(0,0,15.5,15.5);
 for(let i=0;i<3;i++)this.cyl(0,i*.19,0,4.58-i*.22,.19,C.stone,6,1,10,.07+i*.04);
 this.cyl(0,.57,0,4.01,.16,C.edge,6,1,10,.2);
 for(let i=0;i<6;i++){let a=i*TAU/6,q=radialPoint(a,3.39,0);this.cyl(q[0],.74,q[2],.37,.19,C.edge,16,1,10,.42);this.cyl(q[0],.90,q[2],.20,4.22,'#8a5c3b',18,.94,20,.95);let mid=(i+.5)*TAU/6;this.local(Math.cos(mid)*2.94,0,Math.sin(mid)*2.94,Math.PI/2-mid,()=>{this.v9PaintedBeam(0,5.11,0,3.65,.78);for(const s of[-1,1]){this.box(s*1.20,4.40,.06,.045,.60,.07,C.green,20,1.2);this.box(0,4.4+s*.25,.06,3.4,.047,.07,C.red,20,1.2);}this.box(0,4.4,.065,3.4,.035,.06,C.green,20,1.25);});this.local(q[0],4.80,q[2],Math.PI/2-a,()=>this.v9Bracket(0,0,0,.82));}
 this.box(0,5.27,0,.24,.35,5.95,'#55543f',20,1.28);
 const bell=this.geo('v10-hollow-bell',()=>{let g=new G.Geometry(),profile=[[1.01,0],[1.055,.10],[.995,.24],[.91,.44],[.855,.75],[.835,1.65],[.78,2.02],[.66,2.18],[.28,2.29],[.20,2.17],[.59,2.09],[.70,1.94],[.76,1.56],[.78,.75],[.84,.43],[.93,.23],[.95,.12],[.935,.055]];const at=(k,j)=>{let a=j*TAU/96,[r,y]=profile[k],wave=.105*(1-Math.cos(a*8));return[r*Math.cos(a),y+(k<3||k>15?wave:0),r*Math.sin(a)]};for(let k=0;k<profile.length;k++)for(let j=0;j<96;j++)g.quad(at(k,j+1),at(k,j),at((k+1)%profile.length,j),at((k+1)%profile.length,j+1));return g;});this.mesh('v10-hollow-bell',bell,0,2.06,0,1,1,1,C.bell,22,1.0);
 const relief=this.geo('v10-bell-relief',()=>{let g=new G.Geometry();for(const y of[.38,.65,1.53,1.73,1.89]){let r=y>1.65?.81:.863;let pts=[];for(let j=0;j<=128;j++)pts.push(radialPoint(j*TAU/128,r,y));tube(g,pts,.012,5);}for(let i=0;i<12;i++){let a=i*TAU/12;for(const s of[-1,1]){let pts=[];for(let j=0;j<20;j++){let t=j/19;pts.push(radialPoint(a+s*(.035+.09*Math.sin(t*8)),.844, .78+t*.68));}tube(g,pts,.010,5);}}return g;});this.mesh('v10-bell-relief',relief,0,2.06,0,1,1,1,'#76816a',22,1.04);
 for(let s of[-1,1]){let pts=[];for(let j=0;j<=24;j++){let a=j*Math.PI/24;pts.push([s*(.15+.25*Math.sin(a)),4.33+.56*Math.sin(a/2),.11*Math.cos(a)]);}let key='v10-bell-ear-'+s;this.mesh(key,this.geo(key,()=>tube(new G.Geometry(),pts,.068,10)),0,0,0,1,1,1,'#5d6854',22,1.14);}
 this.beam([0,4.8,0],[0,5.30,0],.077,'#464b3c',9,1.16);
 this.lakeOctagonRoof('v10-bell-hex-roof',6,5.12,5.82,1.72,2.05);
};
P.lakeStoneFish=function(p){this.noPlant(0,0,4,4);const tawny='#aea180',carve='#a49b7e';
 const rock=this.geo('v10-fish-shore-rock',()=>G.sphere(22,12,.23));this.mesh('v10-fish-shore-rock',rock,0,.11,0,1.02,.18,.62,'#919a8c',22,.05);this.mesh('v10-fish-shore-rock',rock,.73,.09,.37,.39,.20,.27,'#7e8b80',22,.06);
 const sections=[[-.60,.30,.30,.23],[-.42,.29,.41,.21],[-.18,.27,.45,.18],[.05,.27,.39,.16],[.26,.30,.28,.15],[.44,.37,.19,.16],[.59,.46,.14,.16]];
 function bodyAt(x,a){let i=0;while(i<sections.length-2&&x>sections[i+1][0])i++;let l=sections[i],u=sections[i+1],t=M.clamp((x-l[0])/(u[0]-l[0]),0,1),cy=l[1]*(1-t)+u[1]*t,rz=l[2]*(1-t)+u[2]*t,ry=l[3]*(1-t)+u[3]*t;return[x,cy+Math.cos(a)*ry,Math.sin(a)*rz];}
 const body=this.geo('v10-fish-sculpted-body',()=>{let g=new G.Geometry(),N=64,K=56;for(let i=0;i<N;i++)for(let j=0;j<K;j++){let a=j*TAU/K,b=(j+1)*TAU/K,x=-.60+i*1.19/N,y=-.60+(i+1)*1.19/N;g.quad(bodyAt(x,a),bodyAt(y,a),bodyAt(y,b),bodyAt(x,b));}return g;});this.mesh('v10-fish-sculpted-body',body,0,0,0,1,1,1,tawny,22,.5);
 const head=this.geo('v10-fish-open-mouth',()=>{let g=new G.Geometry(),profile=[[.29,.20,-.52],[.32,.33,-.56],[.27,.49,-.62],[.222,.63,-.675],[.228,.70,-.682],[.203,.739,-.678],[.166,.718,-.676],[.151,.615,-.66],[.13,.50,-.635]];const at=(i,j)=>{let [r,y,cx]=profile[i],a=j*TAU/72;return[cx+r*Math.cos(a)*.68,y,r*Math.sin(a)]};for(let i=0;i<profile.length-1;i++)for(let j=0;j<72;j++)g.quad(at(i,j+1),at(i,j),at(i+1,j),at(i+1,j+1));return g;});this.mesh('v10-fish-open-mouth',head,0,0,0,1,1,1,tawny,22,.66);
 for(const side of[-1,1]){this.sphere(-.648,.565,side*.215,.034,.037,.014,carve,22,.72,true);const key='v10-fish-gill-'+side,gill=this.geo(key,()=>{let g=new G.Geometry();for(let k=0;k<4;k++){let pts=[];for(let j=0;j<=20;j++){let t=j/20;pts.push([-.48+.055*k+.035*Math.sin(t*Math.PI),.20+t*.32,side*(.31-.07*t)+side*.01*Math.sin(t*Math.PI)]);}tube(g,pts,.0045,8);}return g;});this.mesh(key,gill,0,0,0,1,1,1,carve,22,.73);this.beam([-.20,.15,side*.33],[.19,.12,side*.25],.014,carve,22,.60);}
 const path=M.catmull([[.44,.32],[.61,.47],[.59,.68],[.40,.80],[.16,.72],[.065,.54]],9,false),frames=path.map((q,i)=>{let a=path[Math.max(0,i-1)],b=path[Math.min(path.length-1,i+1)],d=M.norm([b[0]-a[0],b[1]-a[1]]),t=i/(path.length-1),r=.17*(1-.61*Math.pow(t,3));return{q,n:[-d[1],d[0]],r,rz:r*1.25};});
 function tailAt(i,a){let f=frames[i];return[f.q[0]+f.n[0]*f.r*Math.cos(a),f.q[1]+f.n[1]*f.r*Math.cos(a),f.rz*Math.sin(a)];}
 const tail=this.geo('v10-fish-rolled-tail',()=>{let g=new G.Geometry(),N=48;for(let i=0;i<frames.length-1;i++)for(let j=0;j<N;j++){let a=j*TAU/N,b=(j+1)*TAU/N;g.quad(tailAt(i,a),tailAt(i+1,a),tailAt(i+1,b),tailAt(i,b));}return g;});this.mesh('v10-fish-rolled-tail',tail,0,0,0,1,1,1,tawny,22,.80);
 const scales=this.geo('v10-fish-scale-relief',()=>{let g=new G.Geometry();for(const side of[-1,1])for(let row=0;row<5;row++)for(let i=0;i<9;i++){let x=-.39+i*.078+(row%2)*.036,a=side*(.38+row*.25),pts=[];for(let j=0;j<=12;j++){let t=j*Math.PI/12,pp=bodyAt(x+.035*Math.cos(t),a+side*.105*Math.sin(t));pp[2]+=.0025*side;pts.push(pp);}tube(g,pts,.0029,7);}for(let i=3;i<frames.length-3;i+=3)for(let j=0;j<12;j++){let a=j*TAU/12+(i%2)*.07,pts=[];for(let k=0;k<=9;k++){let t=k*Math.PI/9,ii=Math.min(frames.length-1,i+Math.round(Math.sin(t)*1.6)),pp=tailAt(ii,a+.17*Math.cos(t));pts.push(pp);}tube(g,pts,.003,7);}return g;});this.mesh('v10-fish-scale-relief',scales,0,0,0,1,1,1,carve,22,.84);
 for(let i=0;i<5;i++){let z=(i-2)*.028;this.beam([.064,.55,z],[.02,.46,z*1.8],.006,carve,22,.87);}
};
P.lakeIsland=function(){/* polygon is rendered by the same inventory in scene.js */};
})(YY);
;
(function(Y){'use strict';const P=Y.Builder.prototype,G=Y.Geo,M=Y.M;
const C={stone:'#b3b2a8',pale:'#d2d0c2',belt:'#dedbcf',dark:'#313d3e',glass:'#526a70',bronze:'#484338',roof:'#666e6a',metal:'#535b59',paving:'#b9b7a9'};
P.libBeam=function(key,a,b,thick,depth,col=C.belt,part=1.4){let dx=b[0]-a[0],dy=b[1]-a[1],len=Math.hypot(dx,dy),vx=dx/len,vy=dy/len;const local=new Float32Array([vx*len,vy*len,0,0,-vy*thick,vx*thick,0,0,0,0,depth,0,(a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2,1]);this.e.add(key,this.geo(key,G.box),M.multiply(M.transform(this.origin,[1,1,1],this.rotation),local),col,[24,this.id,this.anim,part]);};
P.libWindow=function(x,y,z,w,h,r=0,grid=true){this.local(x,y,z,r,()=>{
 this.box(0,0,-.13,w+.40,h+.36,.22,'#8b8e84',10,.60);this.box(0,0,0,w,h,.13,C.dark,20,.64);this.box(0,0,.074,w-.27,h-.27,.026,C.glass,5,.65);
 for(const s of[-1,1]){this.box(s*(w/2+.09),0,.12,.25,h+.51,.40,C.belt,24,.70);this.box(0,s*(h/2+.07),.12,w+.39,.23,.41,C.belt,24,.70);}
 this.box(0,-h/2-.20,.20,w+.66,.17,.73,C.stone,10,.74);
 const n=Math.max(2,Math.round(w/1.30));for(let i=1;i<n;i++)this.box(-w/2+w*i/n,0,.139,.077,h-.22,.135,C.dark,20,.75);
 this.box(0,h*.22,.148,w-.20,.075,.15,C.dark,20,.75);this.box(0,-h*.24,.148,w-.20,.070,.15,C.dark,20,.75);
 if(grid){let strip=Math.min(.78,w*.20);for(const s of[-1,1]){for(let j=1;j<8;j++)this.box(s*(w/2-strip/2-.17),-h/2+h*j/8,.158,strip,.045,.08,C.dark,20,.77);this.box(s*(w/2-strip-.17),0,.154,.065,h-.19,.10,C.dark,20,.77);}}
 });};
P.libRoof=function(key,x,y,z,w,d,h,part=2){this.local(x,y,z,0,()=>{
 const half=t=>.5-.17*t,height=(t,u)=>h*Math.pow(t,1.58)+.78*Math.pow(Math.abs(u),10)*Math.pow(1-t,3),roof=this.geo(key,()=>{let g=new G.Geometry();for(const s of[-1,1])for(let j=0;j<24;j++)for(let i=0;i<36;i++){let t=j/24,tt=(j+1)/24,u=-1+2*i/36,v=-1+2*(i+1)/36,f=(t,u)=>[w*half(t)*u,height(t,u),s*d*.5*(1-t)];if(s===1)g.quad(f(t,u),f(t,v),f(tt,v),f(tt,u));else g.quad(f(t,v),f(t,u),f(tt,u),f(tt,v));}for(const s of[-1,1])for(let j=0;j<24;j++)for(let i=0;i<16;i++){let t=j/24,tt=(j+1)/24,u=-1+2*i/16,v=-1+2*(i+1)/16,f=(t,u)=>[s*w*half(t),height(t,1),d*.5*(1-t)*u];if(s===1)g.quad(f(t,v),f(t,u),f(tt,u),f(tt,v));else g.quad(f(t,u),f(t,v),f(tt,v),f(tt,u));}return g;});
 this.mesh(key,roof,0,0,0,1,1,1,C.roof,25,part);this.box(0,-.20,0,w-.8,.27,d-.8,'#726f60',20,part-.08);
 const ribkey=key+'-tiles',ribs=this.geo(ribkey,()=>{let g=new G.Geometry();g.detailWidth=.114;for(const s of[-1,1])for(let xx=-w/2+.20;xx<w/2;xx+=.42){let prev;for(let j=0;j<=28;j++){let t=j/28;if(Math.abs(xx)>w*half(t)-.015)break;let yy=height(t,xx/(w*half(t)))+.115,zz=s*d*.5*(1-t),ring=[];for(let k=0;k<=4;k++){let a=k*Math.PI/4;ring.push([xx+.057*Math.cos(a),yy+.057*Math.sin(a),zz]);}if(prev)for(let k=0;k<4;k++)s===1?g.quad(prev[k],prev[k+1],ring[k+1],ring[k]):g.quad(prev[k+1],prev[k],ring[k],ring[k+1]);prev=ring;}}return g;});this.mesh(ribkey,ribs,0,0,0,1,1,1,'#838982',25,part+.02);
 this.box(0,h+.04,0,w*.66,.34,.59,'#707970',25,part+.04);
 for(const s of[-1,1]){this.libBeam(key+'-ridge-finial',[s*w*.33,h+.06,0],[s*(w*.33+.65),h+.86,0],.32,.64,'#737c73',part+.08);this.sphere(s*(w*.33+.62),h+.92,0,.22,.26,.31,'#747c73',25,part+.08,true);for(let xx=-w/2+.3;xx<w/2;xx+=.80){let up=.78*Math.pow(Math.abs(xx/(w/2)),10);this.box(xx,-.36+up,s*(d*.5-1.8),.17,.24,3.9,C.belt,24,part-.12);}}
 });};
P.libDoor=function(x,z,w=12){this.local(x,0,z,0,()=>{this.box(0,3.45,0,w,5.85,.22,C.dark,20,.64);this.box(0,3.45,.125,w-.32,5.52,.032,'#455653',5,.66);for(let i=-3;i<=3;i++)this.box(i*w/7,3.45,.22,.15,5.68,.18,C.metal,20,.7);this.box(0,4.3,.24,w-.12,.18,.2,C.metal,20,.71);for(let i=-2;i<=2;i++)this.box(i*w/6+.15,2.8,.36,.065,.85,.13,'#b5b6a7',9,.73);});};
P.libEastDoor=function(){this.local(0,0,15.18,0,()=>{
 const frame='#675344',panel='#79624e',glass='#455653',w=12.8,bottom=.6,top=6.375,head=4.9;
 const edges=[-w/2,...Array.from({length:7},(_,i)=>(i-3)*w/7),w/2];
 for(let i=0;i<edges.length-1;i++){
  const a=edges[i],c=edges[i+1],x=(a+c)/2,bw=c-a;
  this.box(x,(bottom+head)/2,0,bw-.045,head-bottom,.18,frame,20,.64);
  this.box(x,1.12,.105,bw-.25,.78,.075,panel,9,.65);
  this.box(x,3.13,.115,bw-.27,3.06,.032,glass,5,.66);
  this.box(x,(head+top)/2,0,bw-.045,top-head,.18,frame,20,.67);
  this.box(x,(head+top)/2,.115,bw-.28,top-head-.28,.032,glass,5,.68);
  for(const sx of[-1,1])this.box(x+sx*(bw/2-.09),3.13,.145,.14,3.32,.12,frame,9,.69);
  for(const y of[1.53,4.72])this.box(x,y,.145,bw-.16,.14,.12,frame,9,.69);
  this.box(x,.67,.14,bw-.08,.13,.13,'#a49c8c',9,.70);
 }
 for(const x of edges)this.box(x,(bottom+top)/2,.08,.12,top-bottom,.30,frame,9,.71);
 this.box(0,head,.08,w,.16,.30,frame,9,.72);
 this.box(0,top,.08,w+.12,.16,.30,frame,9,.72);
});};
P.libraryEast=function(p,w=110,d=50){
 this.noPlant(0,12,135,101);this.box(0,.30,0,w+1.5,.60,d+1.5,C.stone,10,.15);
 const blocks=[[-40,0,30,50],[40,0,30,50],[0,-5,50,40]];
 for(const [x,z,bw,bd]of blocks){this.solid(x,z,bw,bd);this.box(x,13.0,z,bw,25.0,bd,C.stone,10,.5);for(const yy of[6.95,13.35,19.75,26.15]){this.box(x,yy,z,bw+.66,.42,bd+.66,C.belt,24,1.0);this.box(x,yy+.33,z,bw+.28,.19,bd+.30,'#c6c6b9',24,1.03);}this.box(x,26.58,z,bw+.52,.43,bd+.52,C.belt,24,1.10);}
 const ys=[3.73,10.18,16.58,22.98];for(let f=0;f<4;f++){
  for(const s of[-1,1])for(const a of[30,40,50])this.libWindow(s*a,ys[f],25.08,8.05,f===0?4.45:4.63,0,true);
  for(const a of[-20,-10,0,10,20])if(f||a!==0)this.libWindow(a,ys[f],15.10,8.05,f===0?4.45:4.63,0,true);
  for(const s of[-1,1])this.local(s*25.1,0,20.0,-s*Math.PI/2,()=>this.libWindow(0,ys[f],.04,8.2,4.57,0,true));
  for(const s of[-1,1])for(let zz=-18;zz<=18;zz+=9)this.libWindow(s*55.08,ys[f],zz,7.15,4.45,s*Math.PI/2,false);
  for(let xx=-49;xx<51;xx+=9.8)this.libWindow(xx,ys[f],-25.09,7.8,4.4,Math.PI,false);
 }
 for(const s of[-1,1]){for(let j=0;j<=3;j++)this.box(s*(25+j*10),13.4,25.50,.82,25.9,.7,C.pale,10,1.10);for(let x=s*26;x*s<55;x+=s*2)this.box(x,27.12,25.1,.042,.87,.027,'#9c9f93',10,1.13);}
 this.libEastDoor();
 this.box(0,29.55,-1.8,78,6.0,31.5,C.stone,10,1.20);
 for(let i=0;i<7;i++){let xx=-31.5+i*10.5;this.libWindow(xx,28.40,14.07,8.85,3.70,0,true);this.box(xx,31.10,14.05,8.95,.90,.14,C.dark,20,1.32);for(let j=-3;j<=3;j++)this.box(xx+j*1.13,31.08,14.21,.07,.80,.16,'#a8aa9d',24,1.35);
  this.libBeam('v11-east-truss',[xx-4.22,31.90,15.82],[xx,33.42,15.82],.27,.44,C.belt,1.48);this.libBeam('v11-east-truss',[xx,33.42,15.82],[xx+4.22,31.90,15.82],.27,.44,C.belt,1.48);this.box(xx,31.77,15.81,8.93,.26,.49,C.belt,24,1.47);this.box(xx,32.35,15.82,.24,1.21,.48,C.belt,24,1.5);
 }
 for(let i=0;i<=7;i++){let xx=-36.75+i*10.5;this.box(xx,29.76,15.28,.95,7.07,1.28,C.pale,10,1.30);for(let k=0;k<3;k++){this.box(xx,32.45+k*.43,16.15+k*.31,1.22+k*.51,.34,.86+k*.41,C.belt,24,1.55+k*.035);}this.box(xx,33.61,17.08,.38,.54,3.4,C.belt,24,1.66);}
 this.box(0,33.53,15.84,81.2,.37,.74,C.belt,24,1.71);this.sign('北京大学图书馆',0,31.64,16.49,17.8,2.2,0,false);
 this.libRoof('v11-east-roof',0,33.82,-1.8,103.0,50.0,8.5,2.25);
 const canopy=this.geo('v11-curved-canopy',()=>{let g=new G.Geometry(),N=28,yy=u=>10.12-2.35*Math.pow(Math.abs(u),1.75),canopyDepth=u=>1.45+.45*Math.abs(u),pos=(u,v,under)=>[u*(v?.88:1)*15,yy(u)+v*.52-(under?canopyDepth(u):0),19+v*15];for(let i=0;i<N;i++){let u=-1+2*i/N,v=-1+2*(i+1)/N;g.quad(pos(u,0,0),pos(v,0,0),pos(v,1,0),pos(u,1,0));g.quad(pos(u,1,1),pos(v,1,1),pos(v,0,1),pos(u,0,1));g.quad(pos(u,1,0),pos(v,1,0),pos(v,1,1),pos(u,1,1));}for(let s of[-1,1])g.quad(pos(s,0,1),pos(s,1,1),pos(s,1,0),pos(s,0,0));return g;});this.mesh('v11-curved-canopy',canopy,0,0,0,1,1,1,C.bronze,9,1.8);
 const canopyTopY=u=>10.12-2.35*Math.pow(Math.abs(u),1.75);
 const canopyPos=(u,v,lift=0)=>[u*(1-.12*v)*15,canopyTopY(u)+v*.52+lift,19+v*15];
 const skylight=this.geo('v11-canopy-skylight',()=>{let g=new G.Geometry(),N=24;for(let i=0;i<N;i++){let u=-.84+1.68*i/N,uu=-.84+1.68*(i+1)/N;g.quad(canopyPos(u,.03,.025),canopyPos(uu,.03,.025),canopyPos(uu,.97,.025),canopyPos(u,.97,.025));}return g;});this.mesh('v11-canopy-skylight',skylight,0,0,0,1,1,1,'#4c5e64',29,1.815);
 const ribs=this.geo('v11-canopy-skylight-ribs',()=>{let g=new G.Geometry(),N=24,hv=.006,hy=.11;
  for(let k=0;k<10;k++){const v=.05+k*.10,va=v-hv,vb=v+hv;
   for(let i=0;i<N;i++){let u=-.94+1.88*i/N,uu=-.94+1.88*(i+1)/N;
    let a0=canopyPos(u,va,.02),b0=canopyPos(uu,va,.02),c0=canopyPos(uu,vb,.02),d0=canopyPos(u,vb,.02);
    let a1=canopyPos(u,va,.02+hy),b1=canopyPos(uu,va,.02+hy),c1=canopyPos(uu,vb,.02+hy),d1=canopyPos(u,vb,.02+hy);
    g.quad(a1,b1,c1,d1);g.quad(a0,b0,b1,a1);g.quad(c0,d0,d1,c1);
   }
  }
  for(const s of[-1,1])for(let i=0;i<2;i++){const v0=i*.48+.02,v1=v0+.48,u0=s*.84-.012,u1=s*.84+.012;
   let a0=canopyPos(u0,v0,.02),b0=canopyPos(u1,v0,.02),c0=canopyPos(u1,v1,.02),d0=canopyPos(u0,v1,.02);
   let a1=canopyPos(u0,v0,.02+hy),b1=canopyPos(u1,v0,.02+hy),c1=canopyPos(u1,v1,.02+hy),d1=canopyPos(u0,v1,.02+hy);
   g.quad(a1,b1,c1,d1);g.quad(d0,a0,a1,d1);g.quad(b0,c0,c1,b1);
  }
  return g;
 });this.mesh('v11-canopy-skylight-ribs',ribs,0,0,0,1,1,1,'#dfe4df',29,1.82);
 const trim=this.geo('v11-canopy-trim',()=>{let g=new G.Geometry();for(const level of[.10,1.30])for(let i=0;i<56;i++){let u=-1+2*i/56,v=-1+2*(i+1)/56,f=(u,off)=>[u*13.2,10.64-2.35*Math.pow(Math.abs(u),1.75)-level-.25*Math.abs(u)+off,34.025];g.quad(f(u,-.025),f(v,-.025),f(v,.025),f(u,.025));}return g;});this.mesh('v11-canopy-trim',trim,0,0,0,1,1,1,'#837d69',9,1.81);
 for(let x=-12;x<=12;x+=3){const y=8.60-2.35*Math.pow(Math.abs(x/15),1.75)-.45*Math.abs(x/15);this.beam([x,y,19],[x*.88,y+.52,34],.10,'#292f2c',9,1.77);}for(const s of[-1,1]){this.box(s*6.3,3.53,22.7,.24,6.25,.24,'#464c43',9,1.4);this.beam([s*6.3,5.55,22.7],[s*10,7.32,30.7],.075,'#6b7168',9,1.76);}
 this.box(0,.16,40.7,119,.28,31.0,C.paving,26,.05);for(const s of[-1,1]){this.box(s*39,.33,47,36,.13,13,'#7b8b66',13,.05);for(let x=21;x<57;x+=4){this.box(s*x,.55,37.2,.32,1.12,.42,C.belt,24,.2);this.box(s*x,1.18,37.2,.45,.12,.51,C.stone,10,.22);}this.box(s*39,1.12,37.2,36,.21,.31,C.belt,24,.23);this.box(s*39,.26,37.2,36,.22,.51,C.stone,10,.20);}
 for(let i=0;i<3;i++)this.box(0,.14+i*.17,17.7-i*.64,14.7,.28,1.33,C.pale,10,.20);
 for(const x of[-54,-32,32,54]){this.box(x,.36,32.8,.63,.65,.63,C.stone,10,.18);this.box(x,2.15,32.8,.16,3.7,.16,'#748074',9,.35);this.box(x,4.10,32.8,.56,.67,.56,'#bac0ad',24,.40);for(const s of[-1,1])this.box(x+s*.24,4.10,32.8,.05,.74,.63,'#576557',9,.42);}
};
P.libraryWest=function(p,w=70,d=100){
 this.noPlant(8,0,109,105);this.box(0,.19,0,w+1,.34,d+1,'#b5b7aa',21,.08);
 const blocks=[[0,-44,70,12,18.5],[0,44,70,12,18.5],[0,0,70,12,21.9],[29,0,12,76,18.5]];
 for(const [x,z,bw,bd,h] of blocks){this.solid(x,z,bw,bd);this.box(x,h/2+.42,z,bw,h,bd,'#bbbcb1',24,.48);this.box(x,h+.51,z,bw+.55,.31,bd+.55,C.belt,24,1.1);this.box(x,h+.75,z,bw-.6,.22,bd-.6,'#8e958b',21,1.85);
  for(const yy of[4.9,9.4,13.9,18.4])this.box(x,yy,z,bw+.18,.20,bd+.24,'#d0d1c5',24,.9);
  for(const side of[-1,1])for(let f=0;f<4;f++)for(let i=0;i<Math.floor(bw/5.7);i++){let n=Math.floor(bw/5.7),xx=x-bw/2+(i+.5)*bw/n;this.libWindow(xx,2.84+f*4.49,z+side*(bd/2+.05),bw/n*.69,2.9,side===1?0:Math.PI,false);}
  for(const side of[-1,1])for(let f=0;f<4;f++)for(let j=0;j<Math.floor(bd/6);j++){let n=Math.floor(bd/6),zz=z-bd/2+(j+.5)*bd/n;this.libWindow(x+side*(bw/2+.05),2.84+f*4.49,zz,bd/n*.65,2.9,side*Math.PI/2,false);}
 }
 for(const s of[-1,1]){this.box(-7,.39,s*24,40,.20,24,'#869474',13,.04);this.box(-7,.45,s*24,18,.16,2.1,C.paving,21,.10);for(const zz of[-31,-18])this.local(-19,0,s*Math.abs(zz),Math.PI/2,()=>this.bench(0,0));}
 for(const s of[-1,1]){this.solid(52.5,s*37,35,6);this.box(52.5,9.50,s*37,35,18,6,C.stone,24,.5);for(let f=0;f<4;f++)for(let j=0;j<5;j++)for(const side of[-1,1])this.libWindow(39+j*6.7,2.8+f*4.45,s*37+side*3.08,5.0,3.05,side===1?0:Math.PI,false);this.box(52.5,18.80,s*37,35.3,.28,6.3,'#8d968a',21,1.85);}
 this.local(0,0,-50.15,Math.PI,()=>{this.libDoor(0,.01,7.2);this.box(0,6.40,1.7,11.0,.36,3.9,'#a3aba0',9,1.7);this.sign('图书馆西楼',0,7.91,.38,10.6,1.18,0,true);for(let i=0;i<3;i++)this.box(0,.12+i*.15,2.90-i*.58,8.3,.25,1.16,C.stone,10,.15);});
};
P.libraryAnnex=function(p,w=20,d=20){
 this.noPlant(0,0,w+12,d+13);this.solid(0,0,w,d);this.box(0,.42,0,w+.8,.84,d+.8,C.stone,10,.15);this.box(0,6.8,0,w,12.1,d,C.stone,10,.5);
 for(const s of[-1,1])for(let f=0;f<2;f++){for(const x of[-6.5,0,6.5])this.libWindow(x,4.0+f*5.55,s*(d/2+.04),4.7,4.05,s===1?0:Math.PI,true);for(const z of[-6.5,0,6.5])this.libWindow(s*(w/2+.04),4.0+f*5.55,z,4.7,4.05,s*Math.PI/2,true);}
 for(const y of[6.46,12.75])this.box(0,y,0,w+.48,.35,d+.48,C.belt,24,1.15);
 for(let x=-9;x<10;x+=3)this.box(x,13.05,d/2+.47,.41,1.3,1.33,C.belt,24,1.43);
 this.libRoof('v11-annex-roof',0,13.54,0,w+4.5,d+4.5,2.6,2.0);
 this.libDoor(0,d/2+.1,6.2);this.box(0,6.7,d/2+1.0,8.5,.25,2.4,C.belt,24,1.32);
 const toward=p.libraryModel.side;this.local(toward*(w/2+.25),0,-d/2+3,toward*Math.PI/2,()=>{
  const L=14.0,N=28,W=3.6;for(let j=0;j<N;j++){let z=j*L/N,y=1.02+j*.36;this.box(0,y,z,W,.18,L/N+.025,C.pale,10,.70+j*.006);}
  for(const s of[-1,1]){this.beam([s*W/2,.89,-.1],[s*W/2,10.90,L-.15],.085,C.metal,9,1.10);this.beam([s*W/2,2.22,-.1],[s*W/2,12.20,L-.15],.060,C.metal,9,1.20);for(let j=0;j<=14;j++){let z=j*(L-.25)/14,y=1.02+z*.72;this.box(s*W/2,y+.58,z,.07,1.15,.07,C.metal,9,1.23);}for(let j=0;j<=3;j++){let z=j*4.5,y=3.48+z*.72;this.box(s*2.17,y/2,z,.24,y,.24,C.pale,24,1.36);}this.beam([s*2.17,3.68,0],[s*2.17,13.50,13.7],.13,C.belt,24,1.40);}
  const key='v11-open-rising-gallery',g=this.geo(key,()=>new G.Geometry().quad([-2.45,3.88,-.38],[2.45,3.88,-.38],[2.45,14.02,14.1],[-2.45,14.02,14.1]));this.mesh(key,g,0,0,0,1,1,1,'#6e7871',25,1.8);
 });
};
})(YY);
;
(function(Y){'use strict';
 const P=Y.Builder.prototype,G=Y.Geo;
 const L={stone:'#b6b7b1',light:'#c9cac3',darkStone:'#989d97',joint:'#626c69',metal:'#475653',glass:'#657c83',paving:'#babdb3',wood:'#583e35',brick:'#9c9f96',roof:'#606b66'};
 P.lawPart=Y._CK.mkBox(L.stone,24,.7);
 P.lawGlazing=function(x,y,z,w,h,r=0,part=.8,spacing=2.05){this.local(x,y,z,r,()=>{
  this.box(0,0,-.11,w,h,.11,'#273c3e',20,part);
  this.box(0,0,0,w-.10,h-.10,.035,L.glass,5,part+.01);
  for(const s of[-1,1]){this.box(s*(w/2-.05),0,.07,.10,h,.17,L.metal,9,part+.02);this.box(0,s*(h/2-.045),.07,w,.09,.17,L.metal,9,part+.02);}
  const n=Math.max(1,Math.round(w/spacing));for(let i=1;i<n;i++)this.box(-w/2+i*w/n,0,.08,.075,h,.15,L.metal,9,part+.02);
  this.box(0,h*.16,.09,w,.065,.17,L.metal,9,part+.025);
 });};
 P.lawStonePanels=function(x,y,z,w,h,r=0,c=L.stone,part=.8){this.local(x,y,z,r,()=>{
  this.box(0,0,-.16,w,h,.28,L.joint,24,part);
  const nx=Math.max(1,Math.round(w/1.25)),ny=Math.max(1,Math.round(h/.73));
  for(let i=0;i<nx;i++)for(let j=0;j<ny;j++){
   const col=(i*5+j*3)%11===0?L.light:c;this.lawPart('v12-stone-panel',-w/2+(i+.5)*w/nx,-h/2+(j+.5)*h/ny,.02,w/nx-.018,h/ny-.018,.07,col,24,part+.005);
  }
 });};
 P.lawRail=function(x,y,z,w,r=0,part=1.05){this.local(x,y,z,r,()=>{
  const n=Math.max(1,Math.round(w/1.55));for(let i=0;i<n;i++){
   let xx=-w/2+(i+.5)*w/n;this.box(xx,.56,0,w/n-.05,.88,.035,'#839c9c',5,part);
   this.box(-w/2+i*w/n,.58,.06,.055,1.17,.072,L.metal,9,part+.02);
  }
  this.box(w/2,.58,.06,.055,1.17,.072,L.metal,9,part+.02);
  this.box(0,1.15,.055,w+.10,.067,.085,L.metal,9,part+.04);this.box(0,.12,0,w,.095,.13,L.light,24,part-.03);
 });};
 P.lawFlatRoof=function(x,y,z,w,d,part=2.4){this.local(x,y,z,0,()=>{
  this.box(0,0,0,w,.25,d,'#b4b9b2',21,part);
  for(let s of[-1,1]){this.box(0,.29,s*(d/2-.13),w,.65,.28,L.light,24,part+.06);this.box(s*(w/2-.13),.29,0,.28,.65,d,L.light,24,part+.06);this.box(0,.65,s*(d/2-.13),w+.06,.07,.34,L.darkStone,9,part+.09);this.box(s*(w/2-.13),.65,0,.34,.07,d,L.darkStone,9,part+.09);}
  for(let zz=-d/2+5;zz<d/2;zz+=6)this.box(0,.14,zz,w-.7,.012,.025,'#838e85',21,part+.01);
 });};
 P.lawKaiyuan=function(p,w=82,d=58){
  this.noPlant(0,4,w+10,d+19);
  this.solid(0,-4,w,50); // occupied ground-floor footprint, excluding open front terrace
  this.box(0,.23,0,w+1,.46,d+1,L.darkStone,24,.10);
  this.box(-33,7.45,-.1,16,14.0,57.8,L.stone,24,.45);
  this.box(3,7.45,-10.0,56,14.0,29,L.stone,24,.45);
  this.box(37,7.45,-2,8,14.0,54,L.stone,24,.45);
  this.lawStonePanels(-33,7.45,29.04,16,14,0,L.stone,.49);
  for(let f=0;f<3;f++){
   const base=.48+f*4.62;
   this.box(6,base,4.8,62,.27,47.9,L.light,24,.72+f*.10);
   this.lawGlazing(4.7,base+2.2,23.8,59.4,4.07,0,.77+f*.10,2.12);
   if(f===0){for(let x=-7;x<11;x+=3.0){this.box(x,1.9,24.03,.085,2.75,.11,L.metal,9,.86);this.box(x+.19,1.72,24.17,.065,.77,.12,'#c2c6bd',9,.87);}}
   else{this.box(5.4,base+.37,28.77,60.6,.73,.40,L.stone,24,.81+f*.10);this.lawRail(5.4,base+.55,28.88,60.6,0,.90+f*.10);}
   this.box(5.4,base+4.47,27.10,61.8,.27,4.14,'#87938b',24,.90+f*.10);
   for(let x=-21;x<36;x+=4.15)this.lawPart('v12-kai-soffit',x,base+4.29,26.62,.115,.13,5.10,'#6f7b74',9,.95+f*.10);
  }
  for(const x of[-24.2,35.6])this.box(x,7.43,27.0,.64,14,.76,'#adb5aa',24,.75);
  for(let f=0;f<3;f++)for(let j=0;j<3;j++)this.lawGlazing(-38.5+j*3.1,2.6+f*4.62,29.10,.8,2.8,0,.82,1);
  for(const yy of[14.55,20.00,25.48])this.box(0,yy,0,w+.35,.43,d+.35,L.light,24,1.35+(yy-14)*.018);
  this.box(0,19.97,-20.7,w,10.7,16.6,L.stone,24,1.45);
  this.box(-39.5,19.97,0,3.0,10.7,d,L.stone,24,1.45);
  const screen=(width,front,returnRotation=0)=>this.local(0,0,front,returnRotation,()=>{
   this.lawGlazing(0,19.96,-.56,width,10.34,0,1.48,2.37);
   const cells=Math.round(width/2.42),cell=width/cells;
   for(let i=0;i<cells;i++)for(let j=0;j<6;j++){
    const xx=-width/2+(i+.5)*cell,yy=15.54+j*1.77;
    if((i+Math.floor(j/2))%3===0||j===2&&(i%3===2)||j===3&&(i%3===1))
     this.lawPart('v12-kai-screen',xx,yy,0,cell-.035,1.71,.40,(i+j)%7===0?L.light:L.stone,24,1.62+j*.025);
    this.box(xx-cell/2,yy,.025,.055,1.76,.51,L.darkStone,24,1.60+j*.025);
   }
   for(let j=0;j<7;j++)this.box(0,14.65+j*1.77,.02,width+.1,j===3?.27:.08,.48,L.light,24,1.61+j*.025);
  });
  screen(79.0,29.15);
  for(const s of[-1,1])this.local(s*41.1,0,0,s*Math.PI/2,()=>{
   this.lawGlazing(0,19.97,-.16,57.8,10.4,0,1.50,2.5);
   for(let x=-27;x<=27;x+=3.0)for(let j=0;j<3;j++)if((Math.round(x/3)+j)%3!==1)this.lawPart('v12-kai-screen',x,16.47+j*3.47,.20,1.55,3.25,.39,L.stone,24,1.61+j*.05);
   for(const yy of[14.6,20.0,25.4])this.box(0,yy,.16,58.0,.40,.50,L.light,24,1.75);
   for(let f=0;f<3;f++)for(let z=-23;z<=18;z+=5.2)this.lawGlazing(z,2.7+f*4.62,.075,2.5,2.82,0,.9);
  });
  this.local(0,0,-29.08,Math.PI,()=>{for(let f=0;f<5;f++)for(let x=-35;x<39;x+=7.8)this.lawGlazing(x,2.65+f*4.56,.02,4.7,2.7,0,1.2);});
  this.lawFlatRoof(0,25.83,0,81.9,57.9,2.4);
  for(const x of[-15,5,25]){this.box(x,26.85,-15,8.0,1.4,6.0,'#939e99',9,2.57);for(let k=-3;k<=3;k++)this.box(x+k*.95,27.61,-15,.14,.045,5.75,'#5e6c67',9,2.60);this.cyl(x,27.64,-15,1.42,.08,'#566860',24,1,9,2.61);}
  this.lettering('凯原楼',-33,11.24,29.38,9.9,1.94,0,'#626c65');
  this.lettering('LEO KOGUAN BUILDING',-33,9.72,29.38,13.1,.65,0,'#626c65');
  this.lettering('北京大学法学院',5.5,4.90,24.04,18.0,.80,0,'#c2c8be');
  this.box(0,.13,33.50,83,.22,8.0,L.paving,26,.08);
  for(let j=0;j<3;j++)this.box(6,.13+j*.14,30.8-j*.56,19,.23,1.16,L.light,24,.14);
  this.box(6,.26,34.7,19,.027,.39,'#b8aa80',26,.10);this.box(6,.253,36.4,25,.025,.16,'#66756b',9,.10);
  for(const s of[-1,1]){this.box(s*31,.57,33.45,13,1.1,2.85,L.darkStone,24,.17);this.box(s*31,1.16,33.45,12.5,.23,2.30,'#51634c',13,.20);}
 };
 P.lawChenming=function(p,w=60,d=62){
  this.noPlant(0,0,w+6,d+10);
  const pieces=[[-23,-1,14,58],[23,-1,14,58],[0,-24,32,14],[-18.5,24,23,14],[18.5,24,23,14]];
  for(const [x,z,bw,bd] of pieces){
   this.solid(x,z,bw,bd);this.box(x,.23,z,bw+.25,.46,bd+.25,L.darkStone,24,.12);
   this.box(x,8.8,z,bw,17.1,bd,'#a9b1aa',24,.65);
   for(const yy of[4.6,8.9,13.2,17.55])this.box(x,yy,z,bw+.28,.23,bd+.28,'#c4c9be',24,1.0);
   for(let f=0;f<4;f++)for(const s of[-1,1]){
    let n=Math.max(1,Math.floor(bw/4.6));for(let i=0;i<n;i++)this.lawGlazing(x-bw/2+(i+.5)*bw/n,2.64+f*4.3,z+s*(bd/2+.035),bw/n*.74,2.8,s<0?Math.PI:0,.78+f*.07,1.5);
    n=Math.max(1,Math.floor(bd/5.2));for(let i=0;i<n;i++)this.lawGlazing(x+s*(bw/2+.035),2.64+f*4.3,z-bd/2+(i+.5)*bd/n,bd/n*.71,2.8,s*Math.PI/2,.78+f*.07,1.5);
   }
   const key='v12-chen-eave',geo=this.geo(key,()=>{const q=new G.Geometry();q.quad([-.5,0,.5],[.5,0,.5],[.5,.32,-.5],[-.5,.32,-.5]);q.quad([-.5,-.13,.5],[.5,-.13,.5],[.5,0,.5],[-.5,0,.5]);q.quad([-.5,.32,-.5],[.5,.32,-.5],[.5,.17,-.5],[-.5,.17,-.5]);return q;});
   this.mesh(key,geo,x,18.00,z,bw+3.0,1,bd+2.5,'#5d6d64',9,1.95);
   this.box(x,18.48,z,bw-.8,.24,bd-.8,'#939e92',21,2.10);
  }
  this.local(-23.15,0,27.28,0,()=>{this.lawGlazing(0,8.65,3.88,13.66,16.66,0,.95,1.54);this.lawGlazing(-6.98,8.65,-2.35,12.4,16.66,-Math.PI/2,.95,1.54);for(const yy of[4.5,8.8,13.1,17.4]){this.box(0,yy,4.07,14.0,.105,.17,'#849a94',9,1.18);this.box(-7.1,yy,-2.18,.17,.105,12.6,'#849a94',9,1.18);}});
  this.box(0,15.90,24,14.1,3.5,14,L.stone,24,1.32); // open entrance below
  for(const x of[-6.7,6.7])this.box(x,7.35,29.5,.46,13.5,.60,L.darkStone,24,.88);
  this.box(0,5.37,31.0,13.4,.25,4.2,'#748078',9,1.5);
  this.lettering('陈明楼',0,16.0,31.20,9.4,1.66,0,'#5f6960');
  this.lettering('北京大学法学院',0,14.57,31.20,10.8,.69,0,'#5f6960');
  this.box(0,.12,0,31,.20,34,L.paving,26,.08);this.box(0,.12,23.5,13.1,.20,22,L.paving,26,.08);
  this.box(0,.26,-3.5,16,.28,16,'#738368',13,.12);this.box(0,.22,33.0,17,.36,3.0,L.paving,26,.15);
  for(const s of[-1,1]){this.local(s*11,0,-3.5,s*Math.PI/2,()=>this.bench(0,0));this.box(s*11,.36,12,3,.65,3,L.darkStone,24,.12);this.box(s*11,.76,12,2.65,.32,2.65,'#66785d',13,.14);}
 };
 P.lawCourtyard=function(p,w=26,d=63){
  this.noPlant(0,0,w+1,d+2);this.box(0,.075,0,w,.12,d,'#babdb0',26,.04);
  const h=4.45;
  const hall=(x,z,bw,bd,gate=false)=>this.local(x,0,z,0,()=>{
   if(!gate){this.solid(0,0,bw,bd);this.box(0,h/2+.25,0,bw,h,bd,L.brick,18,.60);}
   else{const a=(bw-2.8)/2;for(const s of[-1,1]){this.solid(s*(a/2+1.4),0,a,bd);this.box(s*(a/2+1.4),h/2+.25,0,a,h,bd,L.brick,18,.60);}this.box(0,4.14,0,2.8,1.10,bd,L.brick,18,.62);}
   this.box(0,.19,0,bw+.3,.26,bd+.2,L.darkStone,24,.12);
   const n=Math.max(2,Math.round(bw/3.4));for(const s of[-1,1])for(let i=0;i<n;i++){
    let xx=-bw/2+(i+.5)*bw/n;if(gate&&Math.abs(xx)<1.6)continue;
    this.heritageWindow(xx,2.35,s*(bd/2+.035),Math.min(1.70,bw/n*.68),2.44,s<0?Math.PI:0,false,L.wood);
   }
   this.heritageRoof(0,h+.32,0,bw+.8,bd+1.0,1.56,'gable',L.roof,true,2.1);
   if(gate){for(const s of[-1,1]){this.box(s*1.42,1.95,bd/2+.09,.16,3.55,.25,L.wood,20,.86);this.local(s*1.32,0,bd/2-.6,s*Math.PI*.32,()=>{this.box(-s*.60,1.87,0,1.22,3.30,.08,'#523f36',20,.9);for(let z of[.85,1.88,2.90])this.box(-s*.60,z,.055,.90,.68,.04,'#634b3c',20,.93);});}this.box(0,3.73,bd/2+.10,3.12,.17,.33,L.wood,20,.87);}
  });
  hall(0,-28.4,25.6,6.2,false);hall(0,-10.5,25.6,5.4,true);hall(0,10.5,25.6,5.4,true);hall(0,28.3,25.6,6.3,true);
  for(const z of[-20.4,0,20.4])for(const s of[-1,1])this.local(s*10.5,0,z,Math.PI/2,()=>hall(0,0,z===0?14.2:9.7,4.4,false));
  for(const x of[-12.85,12.85]){this.box(x,1.28,0,.22,2.5,62.8,L.brick,18,.52);this.box(x,2.56,0,.36,.13,62.9,L.roof,19,.58);}
  for(const z of[-20.9,0,20.9]){
   this.box(0,.16,z,3.0,.11,13.0,'#b9b9aa',26,.12);
   for(const x of[-5.4,5.4]){this.box(x,.25,z,4.8,.22,7.2,'#878d76',13,.10);for(const dx of[-2.44,2.44])this.box(x+dx,.29,z,.12,.3,7.48,'#a6ad9c',24,.13);for(const dz of[-3.64,3.64])this.box(x,.29,z+dz,4.95,.3,.13,'#a6ad9c',24,.13);}
  }
  this.sign('国双庭院',0,4.07,31.53,3.48,.70,0,false);
  this.heritagePlaque('3',2.04,2.33,31.58,.36,.28,0,false);
  this.box(0,.09,33,3.9,.15,3.0,L.paving,26,.1);
  for(const x of[-1.72,1.72]){this.box(x,.28,31.45,.46,.49,.65,L.darkStone,24,.16);this.cyl(x,.55,31.45,.16,.23,'#989e94',16,1,24,.2);}
 };
})(YY);
;
(function(Y){'use strict';const P=Y.Builder.prototype,G=Y.Geo,M=Y.M;
const C={brick:'#565761',edge:'#555b61',glass:'#355f87',dark:'#263940',frame:'#a6afb4',silver:'#bfc7ca',stone:'#a1a49e',paving:'#bbbdb7',roof:'#878e8d'};
P.gsmMesh=Y._CK.mkBox(undefined,24,.7);
P.gsmCurtain=function(x,y,z,w,h,cols,rows,r=0,part=.9){this.local(x,y,z,r,()=>{
 const cw=w/cols,rh=h/rows;for(let i=0;i<cols;i++)for(let j=0;j<rows;j++){
  const xx=-w/2+(i+.5)*cw,yy=-h/2+(j+.5)*rh;
  this.gsmMesh('v13-curtain-pane',xx,yy,-.15,cw-.085,rh-.09,.045,(i+j*2)%9===0?'#557b9c':C.glass,28,part);
  if(j%2===0&&i%4===1){this.gsmMesh('v13-spandrel',xx,yy-rh*.28,-.18,cw-.10,rh*.41,.035,'#6487a8',28,part+.012);}
 }
 for(let i=0;i<=cols;i++)this.gsmMesh('v13-aluminium-mullion',-w/2+i*cw,0,.01,.075,h+.05,.16,C.frame,29,part+.02);
 for(let j=0;j<=rows;j++)this.gsmMesh('v13-aluminium-mullion',0,-h/2+j*rh,.012,w+.075,.065,.16,C.frame,29,part+.024);
 for(const s of[-1,1]){this.gsmMesh('v13-window-reveal',s*(w/2+.055),0,-.24,.09,h+.1,.57,C.edge,29,part+.03);this.gsmMesh('v13-window-reveal',0,s*(h/2+.05),-.24,w+.11,.10,.57,C.edge,29,part+.03);}
 });};
P.gsmWindow=function(x,y,z,w,h,r=0){this.local(x,y,z,r,()=>{
 this.box(0,0,-.11,w+.12,h+.14,.26,'#28383b',20,.70);this.gsmCurtain(0,0,.13,w-.20,h-.20,2,2,0,.80);
 for(const s of[-1,1]){this.gsmMesh('v13-projecting-frame',s*w/2,0,.30,.13,h+.28,.62,C.silver,29,.88);this.gsmMesh('v13-projecting-frame',0,s*h/2,.30,w+.13,.13,.62,C.silver,29,.88);}
 this.box(0,-h/2-.17,.40,w+.36,.15,.91,'#888d8d',24,.89);
 });};
P.gsmRoof=function(x,y,z,w,d){this.local(x,y,z,0,()=>{
 this.box(0,0,0,w,.22,d,C.roof,21,2.3);
 for(const s of[-1,1]){this.box(s*(w/2-.15),.34,0,.30,.79,d,C.brick,27,2.4);this.box(0,.34,s*(d/2-.15),w,.79,.30,C.brick,27,2.4);this.box(s*(w/2-.15),.78,0,.45,.08,d+.12,C.edge,29,2.43);this.box(0,.78,s*(d/2-.15),w+.12,.08,.45,C.edge,29,2.43);}
 for(let zz=-d/2+2;zz<d/2-1;zz+=3.4)this.box(0,.125,zz,w-.7,.012,.023,'#6d7776',21,2.32);
 });};
P.gsmVerticalTitle=function(text,x,y,z,size=1.16){for(let i=0;i<text.length;i++){
 const glyph=text[i],key='v13-glyph-'+glyph;let uv=this.signs.get(key);if(!uv){let k=this.nSigns++,px=(k%8)*512,py=Math.floor(k/8)*128;this.ctx.clearRect(px,py,512,128);this.ctx.font='500 88px "Noto Serif CJK SC","Songti SC",serif';this.ctx.textAlign='center';this.ctx.textBaseline='middle';this.ctx.fillStyle='#dde1de';this.ctx.fillText(glyph,px+256,py+64);uv=[(px+196)/4096,1-(py+124)/4096,120/4096,120/4096];this.signs.set(key,uv);}
 const hh=size*120/88;this.mesh('v13-vertical-character',this.geo('v13-vertical-character',G.plane),x,y-i*size*1.30,z,hh,hh,1,'#ffffff',8,1.5,0,uv);
 }};
P.gsmSapling=function(x,z,h,seed){this.local(x,.5,z,0,()=>{const R=M.rng(seed),ends=[];
 this.cyl(0,0,0,.15,h*.71,'#7a705b',9,.46,20,.10);
 for(let k=0;k<13;k++){let a=k*2.399,yy=h*(.33+k*.034),rad=h*(.22+R()*.06),end=[Math.cos(a)*rad,yy+h*.16,Math.sin(a)*rad];this.beam([0,yy,0],end,.045,'#70634d',20,.10);ends.push(end);}
 const key='v13-broad-leaf-'+seed,geo=this.geo(key,()=>{const g=new G.Geometry(),rr=M.rng(seed*31);for(let k=0;k<330;k++){let c=ends[k%13],a=rr()*Math.PI*2,r=.1+rr()*1.20,p=[c[0]+Math.cos(a)*r,c[1]+(rr()-.3)*1.55,c[2]+Math.sin(a)*r],n=M.norm([rr()-.5,.10+rr()*.75,rr()-.5]),side=M.norm(M.cross(n,[0,1,0])),up=M.cross(n,side),sz=.23+rr()*.15,pt=(x,y)=>M.add(p,M.add(M.mul(side,x*sz),M.mul(up,y*sz)));g.quad(pt(-1,-1),pt(1,-1),pt(1,1),pt(-1,1),n);}return g;});
 const anim=this.anim;this.anim=1;this.mesh(key,geo,0,0,0,1,1,1,'#637b46',16,.1);this.anim=anim;
 });};
P.guanghuaTwo=function(p,w=80,d=75){
 this.noPlant(0,5,86,106);
 const blocks=[[-39,-3,2,62,22.6],[-20,-30,40,12,22.6],[0,-27,80,18,22.6],[8.5,7.5,19,54,30.5],[37,-1,6,61,23.6]];
 for(const [x,z,bw,bd,h]of blocks){this.solid(x,z,bw,bd);this.box(x,h/2+.40,z,bw,h,bd,C.brick,27,.60);this.box(x,.29,z,bw+.25,.58,bd+.25,'#757e7a',24,.2);}
 this.solid(-20,-2,38,42);this.box(-20,1.05,-2,38,1.3,42,'#8d9490',24,.24);
 for(let f=0;f<5;f++){let y=1.73+f*4.31;this.box(-20,y,-3.0,38,.22,42,'#8a9192',24,.75+f*.035);}
 this.gsmCurtain(-20,11.9,21.1,38,20.65,16,10,0,.95);
 this.gsmRoof(-20,22.75,-3,40,54);
 for(const x of[-31.85,-17.6])this.local(x,17.89,21.20,.14,()=>{this.box(0,0,0,2.15,1.95,.04,'#7b9eaa',28,1.02);for(const s of[-1,1])this.box(s*1.08,0,.06,.065,1.98,.09,C.frame,29,1.04);});
 for(let i=0;i<6;i++){const x=-37.4+i*6.08;this.gsmMesh('v13-entry-pier',x,5.6,29.2,1.15,10.9,1.36,C.stone,24,.9);this.box(x,.28,29.2,1.38,.50,1.65,'#8c9390',24,.25);this.box(x,11.20,28.7,1.15,.25,3.6,C.edge,29,1.0);}
 this.box(-22.2,11.48,28.1,33.9,.28,4.3,'#707a7f',29,1.25);
 this.box(-20,.24,28.2,41,.38,12.8,C.paving,26,.12);
 this.box(1.0,16.2,34.85,9.1,31.55,.42,C.brick,27,1.18);
 this.gsmCurtain(8.02,15.1,35.16,4.72,29.40,2,13,0,1.24);
 this.box(14.30,16.4,35.25,7.52,32.1,1.04,C.brick,27,1.21);
 this.gsmVerticalTitle('光华管理学院',-.65,24.9,35.13,1.19);
 this.gsmRoof(8.5,31.13,7.5,19.3,54.0);
 this.box(14.35,31.72,8.8,7.58,1.4,53.30,C.brick,27,2.5);
 this.box(14.35,32.45,8.8,7.75,.10,53.42,C.edge,29,2.54);
 this.local(18.04,0,5.0,Math.PI/2,()=>{for(let f=0;f<5;f++)for(let i=0;i<6;i++)this.gsmWindow(-20+i*7.1,3.0+f*5.0,.03,2.25,3.05);});
 for(let f=0;f<4;f++)for(let i=0;i<4;i++)this.gsmWindow(21+i*5.0,3.20+f*4.65,-17.86,3.0,2.68);
 this.gsmCurtain(28.0,21.6,-17.85,22.0,2.05,9,1,0,1.3);this.box(28,23.31,-16.7,24.4,.32,3.7,C.edge,29,2.0);
 const x0=18.05,x1=39.9,N=18,front=x=>21.7+2.9*Math.sin((x-x0)/(x1-x0)*Math.PI);
 const fascia=this.geo('v13-curved-lobby-fascia',()=>{let g=new G.Geometry();for(let i=0;i<N;i++){let a=x0+(x1-x0)*i/N,b=x0+(x1-x0)*(i+1)/N,za=front(a),zb=front(b);g.quad([a,8.35,za],[b,8.35,zb],[b,9.45,zb],[a,9.45,za]);g.quad([a,9.45,za],[b,9.45,zb],[b,9.45,zb-1.45],[a,9.45,za-1.45]);g.quad([a,8.33,za],[a,8.33,za-1.45],[b,8.33,zb-1.45],[b,8.33,zb]);}return g;});
 this.mesh('v13-curved-lobby-fascia',fascia,0,0,0,1,1,1,'#abbcc3',29,1.55);
 for(let i=0;i<N;i++){let a=x0+(x1-x0)*i/N,b=x0+(x1-x0)*(i+1)/N,za=front(a),zb=front(b),xx=(a+b)/2,zz=(za+zb)/2,angle=-Math.atan2(zb-za,b-a),ww=Math.hypot(b-a,zb-za);this.gsmCurtain(xx,4.36,zz,ww,7.71,1,3,angle,1.02);}
 this.solid(28.1,17.0,20.0,8.5);this.box(28.1,9.2,17.0,20,.32,8.8,'#909d9e',21,2.04);
 for(let i=-1;i<=1;i++){const x=28.5+i*1.7,z=front(x)+.07;this.box(x,1.90,z,.06,3.05,.09,C.frame,29,1.13);this.box(x+.24,1.74,z+.16,.055,.74,.105,'#c5c9c7',29,1.14);}
 for(let j=0;j<3;j++)this.box(28.5,.14+j*.12,25.95-j*.52,14.3,.23,1.15,C.stone,26,.16);
 this.gsmRoof(0,23.10,-27,80,18);this.gsmRoof(37,24.07,-1,6,61);
 for(const [xx,r]of[[-40.09,-Math.PI/2],[40.09,Math.PI/2]])for(let f=0;f<4;f++)for(let i=0;i<8;i++)this.gsmWindow(xx,3.5+f*4.65,-30+i*7.4,3.20,2.75,r);
 for(let f=0;f<4;f++)for(let i=0;i<13;i++)this.gsmWindow(-36.7+i*6.1,3.5+f*4.65,-36.10,3.45,2.75,Math.PI);
 this.box(26,.22,0,15.5,.22,25.2,'#afb5ac',26,.08);this.box(26,.35,-1,8.4,.12,12.0,'#78896a',23,.08);this.local(21,0,0,Math.PI/2,()=>this.bench(0,0));
 this.box(0,.17,43.0,79,.24,13.0,C.paving,26,.08);
 for(let x=-36;x<39;x+=1.1)this.box(x,.311,37.50,.55,.015,.13,'#586260',29,.09);
 for(const x of[-32,-17,18,35]){this.box(x,.37,44.6,3.7,.18,3.7,'#777e76',24,.11);this.box(x,.48,44.6,3.3,.06,3.3,'#66765c',23,.11);}
 for(const [i,x]of[-32,-17,18,35].entries())this.gsmSapling(x,44.6,[9.3,8.9,8.3,10.0][i],i+451);
 for(const x of[-26,28])this.local(x,0,48.0,0,()=>this.bench(0,0));
 for(const x of[-38,39]){this.box(x,2.65,44.8,.15,5.2,.15,'#5c6c6e',29,.6);this.box(x,5.31,44.8,.52,.24,.36,'#c0c9c1',24,.65);}
};
P.gsmMottoInscription=function(){
 const text='团结  博采  实践  创新',key='v13-motto-atlas',fontSize=Math.min(76,470/text.length);let uv=this.signs.get(key);
 if(!uv){let k=this.nSigns++,px=(k%8)*512,py=Math.floor(k/8)*128;this.ctx.clearRect(px,py,512,128);this.ctx.textAlign='center';this.ctx.textBaseline='middle';this.ctx.font=`500 ${fontSize}px "Noto Sans CJK SC","Microsoft YaHei",sans-serif`;this.ctx.fillStyle='#414c44';this.ctx.fillText(text,px+256,py+64);uv=[px/4096,1-(py+128)/4096,.125,.03125];this.signs.set(key,uv);}
 const h=Math.min(.49*128/fontSize,6.7*128/(fontSize*text.length)),w=h*4;
 const g=this.geo('v13-motto-conformal-lettering',()=>{let q=new G.Geometry(),pt=(x,y)=>[x,y,1.199-.18*y+.0015];return q.quad(pt(-w/2,.98-h/2),pt(w/2,.98-h/2),pt(w/2,.98+h/2),pt(-w/2,.98+h/2));});
 this.mesh('v13-motto-conformal-lettering',g,0,0,0,1,1,1,'#ffffff',8,.65,0,uv);
};
P.guanghuaMotto=function(p,w=9.25,d=3.25){
 this.noPlant(0,0,w+3,d+3);this.solid(0,0,w,d);
 this.box(0,.16,0,w,.3,d,'#979c91',26,.10);
 const key='v13-long-motto-stone',shape=this.geo(key,()=>{let g=new G.Geometry(),a=[[-4.3,.2,-1.16],[3.97,.2,-1.2],[4.18,.2,1.163],[-4.33,.2,1.163]],b=[[-3.91,1.61,-.94],[3.81,1.70,-.83],[3.88,1.53,.9236],[-3.87,1.47,.9344]];g.quad(a[0],a[1],a[2],a[3]);g.quad(b[3],b[2],b[1],b[0]);for(let i=0;i<4;i++)g.quad(a[i],b[i],b[(i+1)%4],a[(i+1)%4]);return g;});
 this.mesh(key,shape,0,0,0,1,1,1,'#a2a69a',24,.65);
 this.gsmMottoInscription();
};
})(YY);
;
(function(Y){'use strict';const P=Y.Builder.prototype,G=Y.Geo,M=Y.M,TAU=Math.PI*2;
const C={brick:'#a6a69b',edge:'#cccfc7',base:'#919891',glass:'#3e647d',frame:'#4f5c60',metal:'#8e999a',paving:'#babeb2'};
P.econMesh=Y._CK.mkBox(undefined,24,.6);
P.econRoundSolid=function(x,z,r){const points=Array.from({length:72},(_,i)=>{const a=i/72*TAU,w=this.world([x+Math.sin(a)*r,0,z+Math.cos(a)*r]);return[w[0],w[2]]}),w=this.world([x,0,z]);this.noPlant(x,z,r*2,r*2);this.mapBuildings.push({x:w[0],z:w[2],w:r*2,d:r*2,id:this.id,polygon:points,r:this.rotation});};
P.econArcBand=function(x,z,r,y,h,a0,a1,depth=.45,col=C.brick,mat=31,part=.65){
 const key=['v14-arc-band',r,y,h,a0,a1,depth].join('_'),N=Math.max(2,Math.ceil((a1-a0)*r/1.0));
 const geo=this.geo(key,()=>{const g=new G.Geometry(),pt=(a,rr,yy)=>[Math.sin(a)*rr,yy,Math.cos(a)*rr],normal=a=>[Math.sin(a),0,Math.cos(a)];
 for(let i=0;i<N;i++){let a=a0+(a1-a0)*i/N,b=a0+(a1-a0)*(i+1)/N,A=pt(a,r,y),B=pt(b,r,y),C1=pt(b,r,y+h),E=pt(a,r,y+h),uv=[[a*r,y],[b*r,y],[b*r,y+h],[a*r,y+h]],n=normal(a),m=normal(b);g.tri(A,B,C1,[uv[0],uv[1],uv[2]],[n,m,m]);g.tri(A,C1,E,[uv[0],uv[2],uv[3]],[n,m,n]);g.quad(E,C1,pt(b,r-depth,y+h),pt(a,r-depth,y+h),[0,1,0]);g.quad(pt(a,r-depth,y),pt(b,r-depth,y),B,A,[0,-1,0]);}
 for(const a of[a0,a1])g.quad(pt(a,r,y),pt(a,r-depth,y),pt(a,r-depth,y+h),pt(a,r,y+h));return g;});
 this.mesh(key,geo,x,0,z,1,1,1,col,mat,part);
};
P.econWindow=function(x,y,z,w,h,r=0,key='v14-drum-window'){
 this.local(x,y,z,r,()=>{this.econMesh(key,0,0,-.22,w-.16,h-.14,.055,C.glass,28,.9);
 for(const s of[-1,1]){this.econMesh('v14-window-reveal',s*w/2,0,-.12,.10,h+.14,.66,C.edge,24,.93);this.econMesh('v14-window-reveal',0,s*h/2,-.12,w+.12,.10,.66,C.edge,24,.93);}
 this.econMesh('v14-black-sash',0,0,.0,.065,h,.10,C.frame,29,.96);this.econMesh('v14-black-sash',0,-h*.12,0,w,.055,.10,C.frame,29,.96);
 for(const s of[-1,1])this.econMesh('v14-black-sash',s*(w/2-.10),0,.015,.055,h-.1,.10,C.frame,29,.96);
 this.econMesh('v14-projecting-sill',0,-h/2-.12,.12,w+.25,.16,.90,'#bbbbb0',24,.97);
 });
};
P.econDome=function(x,z,r=17.65,y=20.55,rise=4.8){const R=(r*r+rise*rise)/(2*rise),cy=y+rise-R,N=96,rings=24;
 const height=rho=>cy+Math.sqrt(Math.max(0,R*R-rho*rho)),point=(a,rho)=>[Math.sin(a)*rho,height(rho),Math.cos(a)*rho];
 const cap=this.geo('v14-dome-cap',()=>{const g=new G.Geometry(),norm=p=>M.norm([p[0],p[1]-cy,p[2]]);for(let j=0;j<rings;j++)for(let i=0;i<N;i++){
 const a=i/N*TAU,b=(i+1)/N*TAU,lo=r*j/rings,hi=r*(j+1)/rings,A=point(a,lo),B=point(b,lo),C1=point(b,hi),D=point(a,hi),uv=p=>[p[0],p[2]];
 if(j>0)g.tri(A,C1,B,[uv(A),uv(C1),uv(B)],[norm(A),norm(C1),norm(B)]);g.tri(A,D,C1,[uv(A),uv(D),uv(C1)],[norm(A),norm(D),norm(C1)]);
 }return g;});this.mesh('v14-dome-cap',cap,x,0,z,1,1,1,'#909a9c',32,2.8);
 const ring=this.geo('v14-dome-seam',()=>{const g=new G.Geometry();for(let i=0;i<N;i++){let a=i/N*TAU,b=(i+1)/N*TAU;g.quad([Math.sin(a),0,Math.cos(a)],[Math.sin(b),0,Math.cos(b)],[Math.sin(b),1,Math.cos(b)],[Math.sin(a),1,Math.cos(a)]);}return g;});
 for(let k=1;k<=10;k++){const rho=r*k/10;this.mesh('v14-dome-seam',ring,x,height(rho)+.018,z,rho,.055,rho,'#697779',29,2.81);}
 this.econArcBand(x,z,r+.15,y-.26,.40,0,TAU,.7,'#9eaaa8',29,2.82);
 for(let i=0;i<16;i++){const a=i/16*TAU;for(let j=1;j<20;j++){const A=point(a,r*j/20),B=point(a,r*(j+1)/20);this.beam([x+A[0],A[1]+.070,z+A[2]],[x+B[0],B[1]+.070,z+B[2]],.018,'#748083',29,2.83);}}
};
P.econCaption=function(text,x,y,z,w,h,key='v14-lettering',color='#dad3b7',part=.94){
 const atlasKey=key+text;let uv=this.signs.get(atlasKey);if(!uv){const k=this.nSigns++,px=k%8*512,py=Math.floor(k/8)*128;this.ctx.clearRect(px,py,512,128);this.ctx.fillStyle=color;this.ctx.textAlign='center';this.ctx.textBaseline='middle';const family=' \"Noto Serif CJK SC\",\"Songti SC\",serif';let size=84;this.ctx.font='600 '+size+'px'+family;size=Math.min(size,size*470/Math.max(1,this.ctx.measureText(text).width));this.ctx.font='600 '+size+'px'+family;this.ctx.fillText(text,px+256,py+66);uv=text.length===1?[(px+196)/4096,1-(py+124)/4096,120/4096,120/4096]:[px/4096,1-(py+128)/4096,512/4096,128/4096];if(/^[A-Za-z ]+$/.test(text)){const tm=this.ctx.measureText(text),cw=Math.min(502,Math.ceil(tm.width)+8),ch=Math.min(112,Math.ceil(size)+10);uv=[(px+256-cw/2)/4096,1-(py+66+ch/2)/4096,cw/4096,ch/4096];}this.signs.set(atlasKey,uv);}if(/^[A-Za-z ]+$/.test(text))h=w*uv[3]/uv[2];this.mesh(key,this.geo(key,G.plane),x,y,z,w,h,1,'#ffffff',8,part,0,uv);
};
P.economicsHall=function(p,w=75,d=70){
 this.noPlant(0,1,81,96);
 const blocks=[[-29,-1,15,65,25.6],[0,-27,70,14,25.6],[-13,-6,15,29,27.8]];
 for(const[x,z,bw,bd,h]of blocks){this.solid(x,z,bw,bd);this.econMesh('v14-brick-wing',x,h/2+.45,z,bw,h,bd,C.brick,30,.55);this.box(x,.38,z,bw+.8,.7,bd+.8,C.base,24,.2);this.box(x,h+.58,z,bw+.65,.20,bd+.7,'#c0c4bc',24,2.25);this.box(x,h+.76,z,bw-.3,.14,bd-.3,'#aeb8b1',21,2.3);}
 const cx=18.8,cz=1.5,r=17.2,H=19.5,n=30,step=TAU/n;
 this.econRoundSolid(cx,cz,r);this.cyl(cx,.20,cz,r+.65,.62,C.base,96,1,24,.18);
 this.econArcBand(cx,cz,r,.82,1.22,0,TAU,.75,C.brick,31,.6);
 for(let f=0;f<4;f++){const y=2.04+f*4.26;
  this.econArcBand(cx,cz,r,y,1.45,0,TAU,.60,C.brick,31,.66+f*.01);
  for(let i=0;i<n;i++){const a=i*step,b=(i+1)*step,mid=(a+b)/2;
   this.econArcBand(cx,cz,r,y+1.45,2.8,a,a+step*.16,.64,C.brick,31,.7);
   this.econArcBand(cx,cz,r,y+1.45,2.8,b-step*.16,b,.64,C.brick,31,.7);
   this.econWindow(cx+Math.sin(mid)*(r-.03),y+2.85,cz+Math.cos(mid)*(r-.03),2*Math.sin(step*.34)*r,2.70,mid);
  }
 }
 this.econArcBand(cx,cz,r,19.1,1.25,0,TAU,.8,C.brick,31,1.1);this.econArcBand(cx,cz,r+.13,20.33,.2,0,TAU,.85,C.edge,24,2.35);this.econDome(cx,cz,r+.4,20.55,4.8);
 const xa=-21.2,xb=9.2,segments=20,front=x=>23.8-2.2*Math.cos((x-xa)/(xb-xa)*Math.PI/2);
 for(let i=0;i<segments;i++){let a=xa+(xb-xa)*i/segments,b=xa+(xb-xa)*(i+1)/segments,za=front(a),zb=front(b),ang=-Math.atan2(zb-za,b-a),xx=(a+b)/2,zz=(za+zb)/2,ww=Math.hypot(b-a,zb-za);
  this.local(xx,0,zz,ang,()=>{for(let j=0;j<9;j++){const yy=3.15+j*2.48;this.econMesh('v14-arc-glass',0,yy,0,ww-.075,2.38,.045,(i+j)%7===0?'#608395':C.glass,28,.84);this.econMesh('v14-atrium-transom',0,yy-1.21,.04,ww,.065,.12,'#9aa9ac',29,.9);}this.econMesh('v14-atrium-mullion',-ww/2,13.1,.025,.072,22.62,.14,'#a9b5b4',29,.95);});
 }
 this.solid(-5.5,6.0,29.5,30.0);this.box(-5.5,2.02,8,29.5,.24,32.0,'#b7bcb7',26,.28);this.box(-5.5,24.48,9,31.7,.36,32.0,'#a2afae',29,2.40);
 this.solid(-24.5,32.25,5.8,2.2);this.solid(-17.9,32.05,1.3,1.6);
 this.econMesh('v14-name-pier',-24.5,14.2,32.25,5.8,28.0,2.2,C.brick,30,1.0);
 this.econMesh('v14-name-pier',-17.9,14.45,32.05,1.3,28.5,1.6,C.brick,30,1.0);
 for(let j=0;j<9;j++)this.econMesh('v14-narrow-slit',-20.62,3.3+j*2.80,32.5,1.08,2.57,.08,C.glass,28,.92);
 for(let j=0;j<4;j++)this.econCaption('经济学院'[j],-24.6,22.45-j*1.75,33.365,1.35,1.35,'v14-facade-character','#555e5a',1.1);
 for(const x of[-10.3,5.3]){this.solid(x,28.6,1.15,1.62);this.econMesh('v14-entry-portal',x,5.55,28.6,1.15,7.1,1.62,'#b4b6aa',24,1.04);}
 this.econMesh('v14-entry-portal',-2.5,9.12,28.6,16.75,1.1,1.72,'#b4b6aa',24,1.04);
 this.econMesh('v14-entry-door',-2.5,4.0,24.00,12.95,4.0,.065,'#335265',28,.88);
 for(const x of[-8.8,-5.65,-2.5,.65,3.8])this.econMesh('v14-entry-handle-frame',x,4.0,24.08,.08,4.05,.16,'#aab4b2',29,.96);
 for(const x of[-6.9,-.9,2.3])this.econMesh('v14-door-pull',x,3.65,24.29,.048,.65,.15,'#b4beb8',29,.97);
 this.box(-2.5,1.98,26.7,19.8,.35,7.4,C.paving,26,.26);
 for(let k=0;k<10;k++)this.econMesh('v14-entry-tread',-2.5,.20+k*.176,35.3-k*.52,23.1,.35,1.15,'#bec1b8',26,.19);
 for(const s of[-1,1]){let x=-2.5+s*12.05;this.beam([x,1.2,35.6],[x,2.98,30.3],.055,'#879897',29,.32);for(let k=0;k<5;k++)this.cyl(x,.39+k*.35,35.4-k*1.06,.044,.92,'#83918e',8,1,29,.3);}
 for(let f=0;f<5;f++)this.econWindow(-32.0,3.0+f*4.56,31.57,3.45,2.72,0,'v14-front-return-window');
 for(let f=0;f<5;f++)for(let i=0;i<9;i++)this.econWindow(-31.4+i*7.72,3.0+f*4.56,-34.08,3.45,2.72,Math.PI,'v14-back-window');
 for(let f=0;f<5;f++)for(let i=0;i<8;i++)this.econWindow(-36.55,3+f*4.56,-29+i*7.4,3.50,2.72,-Math.PI/2,'v14-side-window');
 this.box(3,.18,34.6,40,.24,7.6,C.paving,26,.08);
 for(const x of[-32,28]){this.box(x,.31,32.2,5.3,.23,4.6,'#8d9787',24,.11);this.box(x,.46,32.2,4.7,.10,4.0,'#5e7653',23,.11);this.gsmSapling(x,32.2,7.1,x+450);}
 for(const x of[-15,18]){this.local(x,0,38.0,0,()=>this.bench(0,0));for(let k=0;k<8;k++)this.econMesh('v14-drain-grille',x-2+k*.56,.321,33.8,.30,.014,.14,'#536761',29,.08);}
};
P.economicsMarker=function(){
 this.noPlant(0,0,7.6,3.6);this.solid(0,0,6.35,1.8);this.box(0,.20,0,7.0,.38,2.55,'#97978b',24,.18);this.econMesh('v14-name-stone',0,1.38,0,6.32,2.02,1.25,'#c6bfb0',24,.60);this.box(0,2.43,0,6.38,.11,1.28,'#cbc6b9',24,.62);
 this.econCaption('经济学院',0,1.73,.6265,5.0,1.0,'v14-stone-name-glyph','#a28b53',.60);
 this.econCaption('School of Economics',0,.92,.6265,5.45,.48,'v14-stone-english','#a28b53',.60);
};
})(YY);

;
(function(Y){'use strict';const P=Y.Builder.prototype,G=Y.Geo,M=Y.M,PI=Math.PI;
const C={wall:'#d9d7c9',base:'#a3a599',red:'#883f31',wood:'#854434',roof:'#65716f',ridge:'#929b8c',blue:'#456d72',gold:'#c4aa73',glass:'#496164',floor:'#b5b4a6'};
P.n17Box=Y._CK.mkBox(C.wall,24,.7);
P.n17Column=function(x,z,h,y=.8){this.mesh('v17-red-column',this.geo('v17-red-column',()=>G.cylinder(12)),x,y,z,.27,h,.27,C.red,6,1);this.cyl(x,y-.20,z,.42,.24,C.base,12,1,10,.15);};
P.n17Lattice=function(x,y,z,w,h,rotation=0){this.local(x,y,z,rotation,()=>{
 this.n17Box('v17-glass',0,0,0,w,h,.10,C.glass,5,.75);
 for(const s of[-1,1]){this.n17Box('v17-window-frame',s*w/2,0,.10,.13,h+.2,.16,C.wood,6,.85);this.n17Box('v17-window-frame',0,s*h/2,.10,w+.16,.13,.16,C.wood,6,.85);}
 this.n17Box('v17-lattice',0,0,.14,.075,h,.085,C.wood,6,.88);
 for(const sy of[-.28,.28]){this.n17Box('v17-lattice',0,sy*h,.14,w,.065,.09,C.wood,6,.88);for(const sx of[-.26,.26]){this.n17Box('v17-lattice',sx*w,sy*h,.16,w*.23,.06,.08,C.wood,6,.89);this.n17Box('v17-lattice',sx*w,sy*h,.16,.06,h*.24,.08,C.wood,6,.89);}}
 });};
P.n17Roof=function(x,y,z,w,d,h,rotation=0){this.local(x,y,z,rotation,()=>{
 const roof=this.geo('v17-hip-gable',()=>{const g=new G.Geometry(),N=12,U=20;
 const half=t=>.5-.14*Math.min(1,t/.54),ht=(t,u)=>Math.pow(t,1.48)+.09*Math.pow(Math.abs(u),8)*(1-t)*(1-t);
 for(const side of[-1,1])for(let j=0;j<N;j++)for(let i=0;i<U;i++){const f=(t,u)=>[u*half(t),ht(t,u),side*.5*(1-t)],t=j/N,s=(j+1)/N,u=-1+2*i/U,v=-1+2*(i+1)/U;g.quad(f(t,u),f(t,v),f(s,v),f(s,u));}
 for(const side of[-1,1])for(let j=0;j<7;j++)for(let i=0;i<8;i++){const f=(t,u)=>[side*half(t),ht(t,1),u*.5*(1-t)],t=j/7*.54,s=(j+1)/7*.54,u=-1+2*i/8,v=-1+2*(i+1)/8;g.quad(f(t,u),f(t,v),f(s,v),f(s,u));}return g;});
 this.mesh('v17-hip-gable',roof,0,0,0,w,h,d,C.roof,2,2.1);
 const panel=this.geo('v17-gable-panel',()=>{const q=new G.Geometry();q.tri([0,.407,-.23],[0,1,0],[0,.407,.23]);return q;});
 for(const s of[-1,1]){this.mesh('v17-gable-panel',panel,s*w*.359,0,0,1,h,d,C.red,6,2.06);for(const zz of[-.09,.09])this.n17Box('v17-gable-trim',s*w*.361,h*.56,d*zz,.08,h*.23,.09,C.gold,29,2.07);this.n17Box('v17-gable-trim',s*w*.361,h*.44,0,.08,.10,d*.37,C.gold,29,2.07);}
 this.n17Box('v17-roof-ridge',0,h+.04,0,w*.72,.21,.30,C.ridge,2,2.2);
 for(const s of[-1,1]){this.beam([s*w*.36,h,0],[s*w*.39,h+.47,0],.13,C.ridge,2,2.2);this.n17Box('v17-eave-fascia',0,-.16,s*d*.50,w,.26,.28,C.blue,6,1.9);}
 const nr=Math.max(6,Math.round(w/1.75));for(const s of[-1,1])for(let i=0;i<=nr;i++){let xx=-w*.48+i*w*.96/nr;this.cyl(xx,-.13,s*d*.501,.13,.23,C.ridge,8,1,2,2.05);}
 });};
P.n17Gallery=function(w,d,h=10.0,bays=9,upper=true){
 const z=d/2+1.05,span=w-2.6,bay=span/bays;
 this.n17Box('v17-gallery-slab',0,.88,z,w,.26,2.6,C.base,10,.15);
 if(upper)this.n17Box('v17-gallery-slab',0,h*.51,z,w,.28,2.45,C.floor,10,1.1);
 for(let i=0;i<=bays;i++)this.n17Column(-span/2+i*bay,z,h-.35);
 for(const y of upper?[h*.51+1.04,h-.12]:[h-.12])this.n17Box('v17-gallery-rail',0,y,z,w,.14,.22,C.red,6,1.25);
 if(upper)for(let i=0;i<=bays*3;i++){const xx=-span/2+i*span/(bays*3);this.n17Box('v17-gallery-rail',xx,h*.51+.6,z,.09,.9,.11,C.red,6,1.25);}
 this.n17Box('v17-painted-frieze',0,h-.19,z,w,.46,.28,C.blue,6,1.5);
 for(let i=0;i<bays;i++){let xx=-span/2+(i+.5)*bay;this.n17Box('v17-painted-gold',xx,h-.16,z+.16,bay*.61,.045,.07,C.gold,29,1.51);for(const s of[-1,1])this.beam([xx+s*bay*.43,h-.42,z],[xx+s*bay*.27,h-1.02,z],.075,C.wood,6,1.45);}
};
P.n17Hall=function(w,d,h=10,opts={}){
 this.solid(0,0,w,d);this.n17Box('v17-stone-plinth',0,.37,0,w+.6,.72,d+.6,C.base,10,.1);
 this.n17Box('v17-plaster-wall',0,(h+.8)/2,0,w,h-.8,d,C.wall,24,.55);
 const bays=Math.max(3,Math.round(w/4.6)),levels=opts.one?[3.0]:[3.0,7.4],faceZ=d/2+.085;
 for(const s of[-1,1])for(const yy of levels)for(let i=0;i<bays;i++){let xx=-w/2+(i+.5)*w/bays;this.n17Lattice(xx,yy,s*faceZ,Math.min(2.9,w/bays*.59),opts.one?2.35:2.6,s<0?PI:0);}
 for(const s of[-1,1])for(const yy of levels){const baysD=Math.max(2,Math.round(d/4.8));for(let i=0;i<baysD;i++)this.n17Lattice(s*(w/2+.06),yy,-d/2+(i+.5)*d/baysD,Math.min(2.4,d/baysD*.6),2.4,s*PI/2);}
 if(!opts.one)this.n17Box('v17-floor-belt',0,5.1,0,w+.15,.27,d+.15,'#c5c5b9',24,.65);
 if(opts.gallery)this.n17Gallery(w,d,h,bays,!opts.one);
 this.n17Box('v17-painted-frieze',0,h-.04,0,w+.2,.43,d+.2,C.blue,6,1.5);
 this.n17Roof(0,h+.35,0,w+2.4,d+(opts.gallery?4.4:2.5),opts.one?2.7:4.05);
};
P.northZhai=function(p,w,d){
 this.noPlant(0,0,w+3,d+5);this.n17Box('v17-court-ground',0,.13,0,w+.5,.18,d+.5,'#bebdab',7,.02);
 const depth=d>30?12:Math.min(10.2,d*.47),side=d>30?10.0:7.5,back=-d/2+depth/2;
 this.local(0,0,back,0,()=>this.n17Hall(w,depth,10,{gallery:true}));
 const wingD=d-depth,wingZ=depth/2;
 for(const s of[-1,1])this.local(s*(w/2-side/2),0,wingZ,PI/2,()=>this.n17Hall(wingD,side,9.65,{gallery:false}));
 if(d>30){this.n17Box('v17-court-lawn',0,.26,3.5,w-side*2-6,.10,d-depth-9,'#83946c',0,.01);this.n17Box('v17-court-axis',0,.32,d/2-4,4,.13,8,'#c7c6b7',7,.04);}
 this.sign(p.name,0,8.8,back+depth/2+1.26,4.2,1.12,0,false);
 for(let k=0;k<4;k++)this.n17Box('v17-entry-step',0,.16+k*.16,back+depth/2+3.4-k*.44,5.6,.24,1.0,C.base,10,.09);
};
P.northJian=function(p,w,d){
 this.noPlant(0,0,w+4,d+8);this.n17Hall(w,d,10.1,{gallery:true});
 this.sign('健斋',0,8.6,d/2+1.31,4.0,1.15,0,false);
 this.n17Roof(0,5.18,d/2+2.0,w-2,4.6,1.5);
};
P.northOctagon=function(p,w,d){
 const r=6.0;this.noPlant(0,0,w+3,d+3);const poly=Array.from({length:8},(_,i)=>{const a=i/8*2*PI,q=this.world([r*Math.cos(a),0,r*Math.sin(a)]);return[q[0],q[2]];});
 const c=this.world([0,0,0]);this.mapBuildings.push({id:this.id,x:c[0],z:c[2],w:r*2,d:r*2,polygon:poly,r:this.rotation});this.solidAreas.push([c[0],c[2],r*2,r*2]);
 this.cyl(0,.1,0,r+.75,.6,C.base,8,1,10,.1);
 this.mesh('v17-octagon-wall',this.geo('v17-octagon-wall',()=>G.cylinder(8)),0,.7,0,r,9.7,r,C.wall,24,.6);
 for(let i=0;i<8;i++){const a=(i+.5)/8*2*PI,rr=r*Math.cos(PI/8)+.06,xx=Math.cos(a)*rr,zz=Math.sin(a)*rr;
 for(const y of[3.0,7.6])this.n17Lattice(xx,y,zz,3.45,2.75,PI/2-a);
 const t=i/8*2*PI;this.n17Column(Math.cos(t)*(r+.32),Math.sin(t)*(r+.32),9.5,.75);}
 for(const[y,rad,hh]of[[5.1,r+1.8,1.2],[10.75,r+2.0,3.9]]){this.mesh('v17-octagon-roof',this.geo('v17-octagon-roof',()=>{const g=G.pagoda(8);for(let i=0;i<8;i++){const a=(i/8+.0625)*2*PI,b=((i+1)/8+.0625)*2*PI;g.tri([.43*Math.cos(a),.95,.43*Math.sin(a)],[0,1.12,0],[.43*Math.cos(b),.95,.43*Math.sin(b)]);}return g;}),0,y,0,rad,hh,rad,C.roof,2,2.1);for(let i=0;i<8;i++){let a=(i/8+.0625)*2*PI;this.beam([Math.cos(a)*rad,y+.10,Math.sin(a)*rad],[Math.cos(a)*rad*.43,y+hh*.95,Math.sin(a)*rad*.43],.11,C.ridge,2,2.18);}}
 this.sphere(0,15.30,0,.24,.35,.24,C.gold,29,2.3,true);
 this.sign('体斋',0,9.45,r+.35,2.7,.88,0,false);
};
P.northQuan=function(p,w,d){
 this.noPlant(0,0,w+2,d+2);this.n17Box('v17-quan-court',0,.10,0,w,.12,d,C.floor,7,.02);
 const deep=5.7,side=6.0;this.local(0,0,-d/2+deep/2,0,()=>this.n17Hall(w,deep,5.4,{one:true}));
 for(const s of[-1,1])this.local(s*(w/2-side/2),0,deep/2,PI/2,()=>this.n17Hall(d-deep,side,5.2,{one:true}));
 for(const s of[-1,1]){const ww=(w-6)/2;this.local(s*(3+ww/2),0,d/2-deep/2,0,()=>this.n17Hall(ww,deep,5.0,{one:true}));}
 this.n17Box('v17-quan-gateway',0,4.7,d/2-2.8,6,.55,5,C.red,6,1.1);this.n17Roof(0,5.0,d/2-2.8,7.6,7,2.0);this.sign('全斋',0,4.0,d/2-.15,2.7,.87,0,false);
};
P.sacklerMuseum=function(p,w,d){
 this.noPlant(0,0,w+3,d+5);this.n17Box('v17-museum-court',0,.12,0,w,.16,d,'#c3c4b4',7,.02);
 const depth=9.7,side=10.2;
 for(const s of[-1,1])this.local(0,0,s*(d/2-depth/2),s<0?PI:0,()=>this.n17Hall(w,depth,10.8,{gallery:true}));
 for(const s of[-1,1])this.local(s*(w/2-side/2),0,0,PI/2,()=>this.n17Hall(d-2*depth,side,10.3,{gallery:false}));
 this.n17Box('v17-museum-garden',0,.26,0,w*.46,.16,(d-2*depth)*.50,'#7f9366',0,.03);
 this.n17Box('v17-museum-entry',0,2.8,d/2+.15,5.8,4.4,.14,C.wood,6,.9);
 for(const x of[-1.43,1.43])this.n17Lattice(x,3.1,d/2+.27,2.4,3.4);
 this.n17Box('v17-museum-signboard',0,6.12,d/2+1.21,21,.90,.14,'#263f45',29,1.2);
 this.sign('北京大学赛克勒考古与艺术博物馆',0,6.13,d/2+1.33,20.8,.84,0,false);
 for(let i=0;i<4;i++)this.n17Box('v17-museum-step',0,.13+i*.17,d/2+3.5-i*.5,10,.24,1.1,C.base,10,.12);
};
})(YY);
;
(function(Y){'use strict';const P=Y.Builder.prototype,G=Y.Geo,PI=Math.PI;
const C={stone:'#9ca19b',joint:'#828d86',wall:'#e1ddd0',red:'#923e30',wood:'#914435',glass:'#46575a',blue:'#426778',green:'#43635c',gold:'#cbb991',line:'#e8e8da',turf:'#709650',track:'#b4705b',fence:'#496153'};
P.s18box=Y._CK.mkBox(undefined,10,.4);
P.s18Window=function(x,y,z,w,h,r=0,tall=false,tag=null){this.local(x,y,z,r,()=>{
 this.s18box(tag||(tall?'v18-tall-window':'v18-gym-window'),0,0,-.005,w,h,.10,C.glass,5,.76);
 for(const xx of[-w/2,w/2])this.s18box('v18-window-frame',xx,0,.095,.13,h+.16,.20,C.wood,20,.80);
 for(const yy of[-h/2,h/2])this.s18box('v18-window-frame',0,yy,.095,w+.15,.14,.20,C.wood,20,.80);
 for(let i=1;i<4;i++)this.s18box('v18-window-mullion',-w/2+w*i/4,0,.10,.055,h,.14,C.red,20,.81);
 const rows=tall?6:3;for(let j=1;j<rows;j++)this.s18box('v18-window-mullion',0,-h/2+j*h/rows,.10,w,.055,.14,C.red,20,.81);
 this.s18box('v18-window-sill',0,-h/2-.18,.12,w+.42,.22,.62,'#b6b6a9',10,.72);
 });};
P.s18Base=function(w,d,h){this.s18box('v18-stone-base',0,h/2,0,w,h,d,C.stone,10,.16);
 for(const s of[-1,1])for(let y=.65;y<h-.15;y+=.65){this.s18box('v18-stone-course',0,y,s*(d/2+.012),w,.023,.022,C.joint,10,.17);let row=Math.round(y/.65);for(let x=-w/2+(row%2)*1.45;x<w/2;x+=2.9)this.s18box('v18-stone-joint',x,y-.31,s*(d/2+.015),.022,.61,.021,C.joint,10,.17);}
 this.s18box('v18-base-coping',0,h+.08,0,w+.30,.26,d+.30,'#b7b8aa',10,.22);
};
P.s18Arch=function(x,z,w,h,base=0){this.local(x,base,z,0,()=>{
 const k='v18-arch-reveal',arch=this.geo(k,()=>{const g=new G.Geometry(),rad=.5,spring=.56;let prev=[-.5,spring,0];g.quad([-.5,0,0],[.5,0,0],[.5,spring,0],[-.5,spring,0]);for(let i=1;i<=24;i++){let a=PI-i*PI/24,cur=[rad*Math.cos(a),spring+.44*Math.sin(a),0];g.tri([0,spring,0],cur,prev);prev=cur;}return g;});
 this.mesh(k,arch,0,0,0,w,h,1,'#313c39',10,.50);
 for(let i=0;i<19;i++){const a=(i+.5)*PI/19,xx=(w/2+.15)*Math.cos(a),yy=h*.56+(h*.44+.1)*Math.sin(a);this.local(xx,yy,.07,-0,()=>{this.s18box('v18-arch-stone',0,0,0,.25,.32,.24,'#bcbcaf',10,.53);});}
 for(const s of[-1,1])this.s18box('v18-arch-jamb',s*(w/2+.14),h*.28,.1,.28,h*.56,.30,'#b6b9ac',10,.53);
 this.s18box('v18-arch-door',0,h*.26,.025,w*.86,h*.49,.07,'#343e35',20,.51);
 this.s18box('v18-arch-door-bar',0,h*.26,.08,.055,h*.49,.09,C.red,20,.52);
 });};
P.firstGymHistoric=function(p,w,d){this.noPlant(0,0,w+3,d+5);const wing=w*.20,main=w-2*wing;
 const hall=(x,ww,depth,eave,base,roof,wingMode=false)=>this.local(x,0,0,0,()=>{
 this.solid(0,0,ww,depth);this.s18Base(ww,depth,base);
 this.s18box('v18-gym-plaster',0,(eave+base)/2,0,ww,eave-base,depth,C.wall,24,.60);
 const bays=Math.max(3,Math.round(ww/4.45));
 for(const s of[-1,1]){for(let i=0;i<bays;i++){const xx=-ww/2+(i+.5)*ww/bays;
 if(!wingMode){if(s>0)this.s18Window(xx,base*.38,s*(depth/2+.06),Math.min(1.8,ww/bays*.40),base*.30,s<0?PI:0);this.s18Window(xx,base+(eave-base)*.46,s*(depth/2+.07),ww/bays*.68,(eave-base)*.78,s<0?PI:0,true);}else{this.s18Window(xx,1.35,s*(depth/2+.06),ww/bays*.30,1.30,s<0?PI:0,false,'v18-wing-window');this.s18Window(xx,base+.78,s*(depth/2+.06),ww/bays*.26,1.16,s<0?PI:0,false,'v18-wing-window');this.s18Window(xx,eave-1.42,s*(depth/2+.07),ww/bays*.72,1.9,s<0?PI:0,false,'v18-wing-upper-window');}}
 for(let i=0;i<=bays;i++){const xx=-ww/2+i*ww/bays;this.mesh('v18-engaged-column',this.geo('v18-engaged-column',()=>G.cylinder(12)),xx,base+.22,s*(depth/2+.03),.22,eave-base-.4,.22,C.red,20,1.12);this.local(xx,eave-.40,s*(depth/2+.12),s<0?PI:0,()=>this.v9Bracket(0,0,0,.92));}
 this.s18box('v18-painted-band',0,eave-.18,s*(depth/2+.13),ww,.75,.48,C.blue,20,1.32);
 for(let i=0;i<bays;i++)this.local(-ww/2+(i+.5)*ww/bays,eave-.32,s*(depth/2+.40),s<0?PI:0,()=>this.v9PaintedBeam(0,0,0,ww/bays-.40,.48));}
 for(const s of[-1,1])for(let i=0;i<3;i++)this.s18Window(s*(ww/2+.04),base+(eave-base)*.45,-depth/2+(i+.5)*depth/3,depth/3*.58,(eave-base)*.69,s*PI/2,true);
 this.v9Roof(0,eave+.48,0,ww+1.9,depth+2.8,roof,'hip',2.2);
 });
 hall(0,main,d,12.2,5.45,4.15);for(const s of[-1,1])hall(s*(main+wing)/2,wing,d*.94,10.1,5.05,3.35,true);
 this.s18Arch(main/2+2.4,d*.47+.07,2.25,2.65,2.25);
 for(let i=0;i<10;i++)this.s18box('v18-gym-step',main/2+2.4,.12+i*.225,d/2+3.6-i*.33,3.25,.24,.68,'#b8bcaf',10,.04);
};
P.secondGymHistoric=function(p,w,d){this.noPlant(0,0,w+3,d+5);this.solid(0,0,w,d);const base=3.8,eave=9.1;
 this.s18Base(w,d,base);this.s18box('v18-gym-plaster',0,(base+eave)/2,0,w,eave-base,d,C.wall,24,.60);
 const bays=9;for(const s of[-1,1]){for(let i=0;i<bays;i++){const x=-w/2+(i+.5)*w/bays;
 for(const dx of[-1.65,0,1.65])this.s18Window(x+dx,7.57,s*(d/2+.08),1.35,1.72,s<0?PI:0,false,'v18-upper-band-window');
 if(i!==4||s<0)this.s18Window(x,2.40,s*(d/2+.07),w/bays*.27,1.18,s<0?PI:0);}
 for(let i=0;i<=bays;i++){const x=-w/2+i*w/bays;this.mesh('v18-engaged-column',this.geo('v18-engaged-column',()=>G.cylinder(12)),x,base+.1,s*(d/2+.04),.18,eave-base-.15,.18,C.red,20,1.12);this.local(x,eave-.24,s*(d/2+.16),s<0?PI:0,()=>this.v9Bracket(0,0,0,.63));}
 this.s18box('v18-painted-band',0,eave-.08,s*(d/2+.14),w,.48,.36,C.green,20,1.3);
 for(let i=0;i<bays;i++)this.local(-w/2+(i+.5)*w/bays,eave-.13,s*(d/2+.36),s<0?PI:0,()=>this.v9PaintedBeam(0,0,0,w/bays-.6,.30));}
 for(const s of[-1,1])for(let i=0;i<6;i++)this.s18Window(s*(w/2+.06),7.5,-d/2+(i+.5)*d/6,2.7,1.72,s*PI/2,false,'v18-upper-band-window');
 this.s18Arch(0,d/2+.11,3.2,3.18,.18);
 for(let i=0;i<3;i++)this.s18box('v18-gym-step',0,.10+i*.1,d/2+.86-i*.27,4.2,.16,.9,'#b8bcaf',10,.04);
 this.v9Roof(0,eave+.4,0,w+2.7,d+2.8,4.2,'hip',2.2);
 this.s18box('v18-chimney',w*.33,12.5,d*.17,1.25,3.3,1.25,'#a3a698',10,2.35);
 this.s18box('v18-chimney-cap',w*.33,14.18,d*.17,1.6,.25,1.6,'#797f72',10,2.36);
};
P.s18Line=function(key,pts,width=.18,y=.39,closed=false){const k=key+'-'+pts.flat().map(v=>v.toFixed(3)).join('_')+'-'+width;this.mesh(k,this.geo(k,()=>G.ribbon(pts,width,y,closed)),0,0,0,1,1,1,C.line,35,.03);};
P.s18Goal=function(x,z,w=7.3,r=0){this.local(x,0,z,r,()=>{const h=2.45,dep=2.25;
 for(const s of[-1,1])this.s18box('v18-net-post',s*w/2,h/2+.37,0,.13,h,.13,'#e6e8dd',9,.08);
 this.s18box('v18-net-post',0,h+.37,0,w+.13,.13,.13,'#e6e8dd',9,.08);
 const key='v18-goal-net-'+w,g=this.geo(key,()=>{let q=new G.Geometry();const bar=(x,y,z,sx,sy,sz)=>{const box=G.box(),t=Y.M.transform([x,y,z],[sx,sy,sz],0);for(let i=0;i<box.v.length;i+=8)q.vertex(Y.M.apply(t,[...box.v.slice(i,i+3),1]).slice(0,3),box.v.slice(i+3,i+6),box.v.slice(i+6,i+8));};
 for(let xx=-w/2;xx<=w/2+.02;xx+=.30){bar(xx,h/2,dep,.023,h,.023);bar(xx,h,dep/2,.023,.023,dep);}
 for(let yy=0;yy<=h;yy+=.30){bar(0,yy,dep,w,.023,.023);for(const s of[-1,1])bar(s*w/2,yy,dep/2,.023,.023,dep);}
 for(let zz=0;zz<=dep;zz+=.3)for(const s of[-1,1])bar(s*w/2,h/2,zz,.023,h,.023);return q;});this.mesh('v18-goal-net',g,0,.37,0,1,1,1,'#cdd5bb',9,.08);
 });};
P.s18Pitch=function(w,d){this.s18box('v18-pitch-grass',0,.26,0,w,.12,d,C.turf,0,.01);
 for(let i=0;i<12;i++)this.s18box('v18-pitch-stripe',0,.331,-d/2+(i+.5)*d/12,w,.012,d/12,i%2?'#789b57':'#6d9052',0,.01);
 const edge=[[-w/2,-d/2],[w/2,-d/2],[w/2,d/2],[-w/2,d/2]];this.s18Line('v18-pitch-line',edge,.20,.39,true);this.s18Line('v18-pitch-line',[[-w/2,0],[w/2,0]],.19);
 const circle=r=>Array.from({length:64},(_,i)=>[r*Math.cos(i/64*PI*2),r*Math.sin(i/64*PI*2)]);this.s18Line('v18-pitch-line',circle(Math.min(9.15,w*.17)),.19,.39,true);
 this.cyl(0,.375,0,.18,.025,C.line,12,1,10,.04);
 for(const s of[-1,1]){const pw=w*.62,pd=d*.15,gw=w*.31,gd=d*.053;
 this.s18Line('v18-pitch-line',[[-pw/2,s*d/2],[-pw/2,s*(d/2-pd)],[pw/2,s*(d/2-pd)],[pw/2,s*d/2]],.19);
 this.s18Line('v18-pitch-line',[[-gw/2,s*d/2],[-gw/2,s*(d/2-gd)],[gw/2,s*(d/2-gd)],[gw/2,s*d/2]],.19);
 this.cyl(0,.375,s*(d/2-d*.103),.18,.025,C.line,12,1,10,.04);this.s18Goal(0,s*d/2,Math.min(7.3,w*.15),s<0?PI:0);
 for(const ss of[-1,1]){this.s18box('v18-corner-flag',ss*w/2,1.08,s*d/2,.045,1.42,.045,'#e2dcd0',9,.09);this.s18box('v18-corner-cloth',ss*w/2+.16,1.64,s*d/2,.35,.29,.025,'#c3ac6a',20,.09);}
 }
};
P.s18Fence=function(w,d,h=4.1){for(const s of[-1,1]){const n=Math.ceil(d/6);for(let i=0;i<=n;i++)this.s18box('v18-net-post',s*w/2,h/2,-d/2+i*d/n,.11,h,.11,C.fence,9,.08);
 for(const y of[.4,h*.5,h])this.s18box('v18-fence-rail',s*w/2,y,0,.07,.07,d,C.fence,9,.08);
 for(let z=-d/2;z<d/2;z+=.65)this.s18box('v18-fence-wire',s*w/2,h/2,z,.021,h,.021,C.fence,9,.08);
 for(const y of[1,2,3])this.s18box('v18-fence-wire',s*w/2,y,0,.025,.025,d,C.fence,9,.08);
 const nx=Math.ceil(w/6);for(let i=0;i<=nx;i++)this.s18box('v18-net-post',-w/2+i*w/nx,h/2,s*d/2,.11,h,.11,C.fence,9,.08);
 for(const y of[.4,2,3,h])this.s18box('v18-fence-rail',0,y,s*d/2,w,.045,.045,C.fence,9,.08);
 for(let x=-w/2;x<w/2;x+=.65)this.s18box('v18-fence-wire',x,h/2,s*d/2,.021,h,.021,C.fence,9,.08);
 }};
P.s18Floodlight=function(x,z,h=16,r=0){this.local(x,0,z,r,()=>{this.cyl(0,.15,0,.24,h,'#8d9b94',12,1,9,.1);this.s18box('v18-light-crossbar',0,h-.3,0,3.6,.15,.14,'#839188',9,.12);for(const xx of[-1.4,-.47,.47,1.4]){this.s18box('v18-light-fixture',xx,h-.3,.2,.75,.64,.40,'#6e7b77',9,.13);this.s18box('v18-light-lens',xx,h-.3,.42,.58,.46,.045,'#e7e4c8',12,.13);}});};
P.field=function(w,d){this.solid(0,0,w,d);this.noPlant(0,0,w+3,d+3);this.s18box('v18-field-base',0,.14,0,w,.22,d,'#80946e',7,.01);
 const pw=w-9,pd=Math.min(112,d-15);this.s18Pitch(pw,pd);this.s18Fence(w-1,d-1);
 for(const s of[-1,1]){this.s18Floodlight(s*(w/2-1.8),-d*.32,14,s<0?PI/2:-PI/2);this.s18Floodlight(s*(w/2-1.8),d*.32,14,s<0?PI/2:-PI/2);}
};
P.stadium=function(w,d){this.solid(0,0,w,d);this.noPlant(0,0,w+6,d+6);const rad=w/2-1,straight=d/2-rad;
 const capsule=r=>{const a=[];for(let i=0;i<=64;i++){let t=i/64*PI;a.push([r*Math.cos(t),straight+r*Math.sin(t)]);}for(let i=0;i<=64;i++){let t=PI+i/64*PI;a.push([r*Math.cos(t),-straight+r*Math.sin(t)]);}return a;};
 const surface=(key,r,y,col)=>this.mesh(key,this.geo(key+'-'+r,()=>G.polygon(capsule(r),y)),0,0,0,1,1,1,col,11,.01);
 surface('v18-stadium-perimeter',rad,.14,'#a1a99b');surface('v18-track-surface',rad-.7,.22,C.track);
 const inner=rad-13;surface('v18-track-infield',inner,.29,'#7c995d');
 for(let i=0;i<=7;i++)this.s18Line('v18-track-lane',capsule(inner+i*1.68),.18,.34,true);
 this.s18Line('v18-track-curb',capsule(inner-.30),.32,.325,true);
 const fw=Math.min(63,inner*1.72),fd=Math.min(105,2*straight+inner*.64);this.s18Pitch(fw,fd);
 const startZ=straight*.62;this.s18Line('v18-track-start',[[inner,startZ],[rad-1.0,startZ]],.22,.335);
 for(let i=0;i<7;i++)this.local(inner+(i+.5)*1.68,.35,startZ+1.5,PI/2,()=>{this.mesh('v18-track-number-'+i,this.geo('v18-track-number-'+i,()=>G.ribbon([[0,0],[0,.55],[.30,.55]],.10,.015,false)),0,0,0,1,1,1,C.line,35,.03);});
 for(const x of[-1,1])for(const z of[-1,1])this.s18Floodlight(x*(w/2-.5),z*d*.27,20,x<0?PI/2:-PI/2);
 for(let i=0;i<3;i++){const x=w/2-1.5-i*.6;this.s18box('v18-bleacher-step',x,.3+i*.25,0,.58,.22,straight*1.50,'#c2c6b7',10,.03);}
};
P.sportsCentre=function(p,w,d){
 this.noPlant(0,0,w+3,d+3);
 const n=9,depth=w*.42/n;
 for(let i=0;i<n;i++){const x=w*.08+(i+.5)*depth,h=5.8-i*.56;
  this.box(x,h/2,0,depth+.02,h,d*.83,'#bcbfb4',10,.2);
  this.box(x,h+.075,0,depth*.72,.15,d*.81,i%2?'#a7b5b1':'#c4cac3',24,.3);
 }
 this.solid(w*.29,0,w*.42,d*.83);
 for(const z of[-d*.30,0,d*.30])this.box(w*.29,3.2,z,w*.42,.16,1.4,'#969f94',10,.25);
};
P.badmintonHall=function(p,w,d){this.noPlant(0,0,w+3,d+3);this.local(0,0,0,Math.PI/2,()=>{this.s19Wall(d,w,p.h,3,30);this.box(0,p.h+.35,0,d+.4,.45,w+.4,'#aab1a5',24,1.5);});this.local(-w/2,0,0,-Math.PI/2,()=>this.econCaption('五四羽毛球馆',0,9,.3,21,1.25,'wusi26-badminton-sign','#4d574c',1.2));};
})(YY);
;
(function(Y){'use strict';const P=Y.Builder.prototype,G=Y.Geo,PI=Math.PI;
const C={wall:'#e5e5dc',joint:'#c6cdc8',roof:'#696168',glass:'#415f67',frame:'#b2c3bf',metal:'#788a87',stone:'#b7bdb1'};
P.s19box=Y._CK.mkBox(undefined,24,.55);
P.s19Window=function(x,y,z,w,h,r=0){this.local(x,y,z,r,()=>{
 this.s19box('v19-facade-glass',0,0,.015,w,h,.09,C.glass,28,.73);
 for(const xx of[-w/2,0,w/2])this.s19box('v19-facade-frame',xx,0,.085,.075,h+.14,.14,C.frame,29,.76);
 for(const yy of[-h/2,h*.08,h/2])this.s19box('v19-facade-frame',0,yy,.085,w+.14,.075,.14,C.frame,29,.76);
 this.s19box('v19-window-sill',0,-h/2-.12,.16,w+.32,.16,.49,'#cbd2c9',24,.70);
});};
P.s19Wall=function(w,d,h,levels=4,bays=8){this.solid(0,0,w,d);
 this.s19box('v19-pale-tile-body',0,h/2,0,w,h,d,C.wall,24,.50);
 this.s19box('v19-ground-plinth',0,.32,0,w+.25,.64,d+.25,C.stone,10,.15);
 const storey=(h-.9)/levels;
 for(const s of[-1,1]){
  for(let j=0;j<levels;j++)for(let i=0;i<bays;i++)this.s19Window(-w/2+(i+.5)*w/bays,1.0+storey*(j+.45),s*(d/2+.04),Math.min(3.9,w/bays*.75),Math.min(2.22,storey*.60),s<0?PI:0);
  for(let j=0;j<levels-1;j++)for(let i=0;i<bays;i++){if((i+j)%3===1)continue;const x=-w/2+(i+.5)*w/bays,y=.7+storey*(j+.45)-Math.min(2.22,storey*.60)/2;
   this.local(x,y,s*(d/2+.42),s<0?PI:0,()=>{this.s19box('v19-ac-body',0,0,0,1.02,.66,.48,'#d9d7c9',24,.87);this.s19box('v19-ac-grille',.09,0,.26,.64,.46,.035,'#97a5a0',29,.89);for(let j=0;j<5;j++)this.s19box('v19-ac-slat',.09,-.18+j*.09,.29,.63,.027,.027,'#bbc5b8',29,.90);});
  }
  for(let y=1;y<h-.1;y+=.70)this.s19box('v19-tile-course',0,y,s*(d/2+.012),w,.018,.017,C.joint,24,.55);
  for(let x=-w/2+.70;x<w/2;x+=1.4)this.s19box('v19-tile-joint',x,h/2,s*(d/2+.013),.013,h,.016,'#d0d5cc',24,.55);
  this.s19box('v19-rainpipe',s*(w/2-.28),h/2,d/2+.28,.16,h,.16,C.metal,29,.81);
 }
 for(const s of[-1,1]){let n=Math.max(2,Math.floor(d/4.7));for(let j=0;j<levels;j++)for(let i=0;i<n;i++)this.s19Window(s*(w/2+.04),1+storey*(j+.45),-d/2+(i+.5)*d/n,Math.min(2.3,d/n*.56),Math.min(2.22,storey*.60),s*PI/2);}
};
P.s19Roof=function(w,d,eave,rise,bays,overhang=1.65){const ww=w+2*overhang,dd=d+2*overhang,run=Math.min(dd*.27,rise*.72),shape=[ww,dd,run,rise].join('_');
 this.s19box('v19-roof-soffit',0,eave-.30,0,ww,.55,dd,'#c2cbc3',24,1.7);
 const roofKey='v19-roof-shell-'+shape;
 const roof=this.geo(roofKey,()=>{const g=new G.Geometry(),a=ww/2,b=dd/2,t=b-run;
 g.quad([-a,0,b],[a,0,b],[a,rise,t],[-a,rise,t]);
 g.quad([a,0,-b],[-a,0,-b],[-a,rise,-t],[a,rise,-t]);
 g.quad([-a,rise,t],[a,rise,t],[a,rise,-t],[-a,rise,-t]);return g;});
 this.mesh(roofKey,roof,0,eave,0,1,1,1,C.roof,2,2.2);
 const cheekKey='v19-roof-cheek-'+shape;
 const cheek=this.geo(cheekKey,()=>{let g=new G.Geometry();for(const s of[-1,1]){const pts=[[s*ww/2,0,-dd/2],[s*ww/2,0,dd/2],[s*ww/2,rise,dd/2-run],[s*ww/2,rise,-dd/2+run]];if(s>0)pts.reverse();g.quad(...pts);}return g;});
 this.mesh(cheekKey,cheek,0,eave,0,1,1,1,C.wall,24,2.25);
 for(const s of[-1,1])this.local(0,eave,0,s<0?PI:0,()=>{
  this.s19box('v19-white-eave-fascia',0,-.12,dd/2+.08,ww+.25,.50,.30,'#e8e9df',24,1.85);
  for(let i=0;i<=bays;i++){const x=-w/2+i*w/bays;this.s19box('v19-soffit-support',x,-.73,d/2+overhang*.43,.26,.42,overhang+1.1,'#cbd0c7',24,1.5);}
  for(let i=0;i<bays;i++){const x=-w/2+(i+.5)*w/bays,pw=Math.min(2.65,w/bays*.44),t0=.16,t1=.87,y0=rise*t0+.035,z0=dd/2-run*t0+.035;
   this.mesh('v19-slope-glass',this.geo('v19-slope-glass',()=>new G.Geometry().quad([-.5,0,0],[.5,0,0],[.5,1,-1],[-.5,1,-1])),x,y0,z0,pw,rise*(t1-t0),run*(t1-t0),C.glass,28,2.30);
   const p=(u,t)=>[x+u,rise*t+.10,dd/2-run*t+.10];
   for(const u of[-pw/2,pw/2])this.beam(p(u,t0),p(u,t1),.065,C.frame,29,2.34);
   for(let j=0;j<=4;j++){let t=t0+(t1-t0)*j/4;this.beam(p(-pw/2,t),p(pw/2,t),.055,C.frame,29,2.34);}
  }
  for(let i=0;i<=bays;i++){let x=-w/2+i*w/bays;this.beam([x,.035,dd/2+.018],[x,rise+.035,dd/2-run+.018],.025,'#8b8287',29,2.27);}
 });
};
P.s19Terrace=function(x,z,w,d,h,levels){this.local(x,0,z,0,()=>{
 this.s19Wall(w,d,h,levels,Math.max(3,Math.round(w/4.5)));
 this.mesh('v19-terrace-slope',this.geo('v19-terrace-slope',()=>new G.Geometry().quad([-.5,0,0],[.5,0,0],[.5,1,-1],[-.5,1,-1])),0,h+.55,d/2+.45,w+.7,1.20,3.2,C.roof,2,1.7);
 this.s19box('v19-terrace-deck',0,h+.12,0,w+.35,.25,d+.35,'#aeb6b0',10,1.4);
 for(const s of[-1,1]){this.s19box('v19-terrace-parapet',0,h+.70,s*(d/2-.10),w,1.1,.32,C.wall,24,1.5);this.s19box('v19-terrace-parapet',s*(w/2-.1),h+.7,0,.32,1.1,d,C.wall,24,1.5);this.s19box('v19-terrace-coping',0,h+1.3,s*(d/2-.1),w+.20,.14,.49,'#a3b1aa',29,1.55);}
});};
P.scienceTwo=function(p,w,d){this.noPlant(0,0,w+2,d+3);
 const bar=d*.245,west=w*.27,base=22.2;
 this.local(0,0,-d/2+bar/2,0,()=>{this.s19Wall(w,bar,base,5,13);this.s19Roof(w,bar,base+.55,7.6,13,3.6);});
 const long=d-bar;
 this.local(-w/2+west/2,0,bar/2,PI/2,()=>{this.s19Wall(long,west,base,5,12);this.s19Roof(long,west,base+.55,7.6,12,3.6);});
 const southW=w-west;
 this.local(west/2,0,d/2-bar*.48,0,()=>{this.s19Wall(southW,bar*.96,18.0,4,9);this.s19Roof(southW,bar*.96,18.55,6.1,9,2.8);});
 const tw=w*.255,td=d*.16,x=w/2-tw/2;
 this.s19Terrace(x,-d*.175,tw,td,22.2,5);
 this.s19Terrace(x,-d*.015,tw,td,18.0,4);
 this.s19Terrace(x,d*.145,tw,td,13.8,3);
 this.s19Terrace(x,d*.305,tw,td,9.6,2);
 this.s19box('v19-entry-reveal',0,2.0,d/2+.10,6.2,3.9,.16,'#3f5554',28,.66);
 this.s19box('v19-entry-canopy',0,4.25,d/2+1.0,8.2,.30,2.2,'#acbab3',29,1.1);
 this.sign('理科二号楼',0,5.15,d/2+.17,9,1.0,0,true);
 for(let i=0;i<3;i++)this.s19box('v19-entry-step',0,.10+i*.1,d/2+1.3-i*.35,7.4,.19,.78,C.stone,10,.08);
};
P.yingjieConference=function(p,w,d){this.noPlant(0,0,w+2,d+4);const depth=d*.40,cz=-d*.09,eave=6.8;
 this.local(0,0,cz,0,()=>{
 this.solid(0,0,w,depth);this.s19box('v19-entrance-body',0,eave/2,0,w,eave,depth,C.wall,24,.50);
 this.s19box('v19-lobby-glass',0,3.42,depth/2+.10,w*.39,6.3,.16,'#385a59',28,.85);
 for(let i=-4;i<=4;i++)this.s19box('v19-lobby-mullion',i*w*.39/8,3.42,depth/2+.21,.105,6.3,.12,'#bdcdc3',29,.91);
 for(const y of[1.65,3.25,4.85,6.55])this.s19box('v19-lobby-mullion',0,y,depth/2+.21,w*.39,.105,.12,'#bdcdc3',29,.91);
 for(const s of[-1,1]){
  this.s19box('v19-entrance-pier',s*w*.235,eave/2,depth/2+.37,1.05,eave,.70,C.wall,24,1.10);
  this.s19Window(s*w*.367,2.0,depth/2+.12,w*.208,3.2);
  this.s19Window(s*w*.367,5.3,depth/2+.12,w*.208,1.65);
  this.s19box('v19-entrance-pier',s*(w/2-.38),eave/2,depth/2+.30,.76,eave,.6,C.wall,24,1.10);
 }
 for(let i=0;i<7;i++)this.s19Window(-w/2+(i+.5)*w/7,3.4,-depth/2-.06,w/7*.58,4.3,PI);
 for(const s of[-1,1])for(let i=0;i<4;i++)this.s19Window(s*(w/2+.05),3.4,-depth/2+(i+.5)*depth/4,2.65,4.3,s*PI/2);
 this.s19box('v19-entry-transom',0,6.6,depth/2+.36,w,.55,.78,'#e5e8de',24,1.18);
 this.s19Roof(w,depth,eave+.4,3.3,11,1.4);
 this.sign('英杰交流中心',0,5.96,depth/2+.31,10.2,.70,0,true);
 });
 const front=cz+depth/2;
 this.s19box('v19-forecourt',0,.09,(front+d/2)/2,w,.15,d/2-front,'#c8cabe',7,.05);
 for(let i=0;i<4;i++)this.s19box('v19-entry-step',0,.10+i*.10,front+1.4-i*.31,w*.60,.18,.65,'#b8c0b5',10,.08);
 for(const s of[-1,1]){this.s19box('v19-planter-edge',s*w*.42,.27,front+4.8,w*.14,.42,5.2,'#a2b3a0',10,.07);this.s19box('v19-low-hedge',s*w*.42,.72,front+4.8,w*.13,.62,5.0,'#5b7a58',19,.1);}
};
})(YY);
;
(function(Y){'use strict';const P=Y.Builder.prototype,PI=Math.PI;
P.n21Zhai=function(p,w,d){
 const side=p.northModel.side,sw=12,depth=11.5;
 this.noPlant(0,0,w+3,d+5);
 this.n17Box('v21-court-lawn',0,.13,1,w,.16,d,'#82936f',0,.02);
 this.local(side*(w/2-sw/2),0,0,-side*PI/2,()=>this.n17Hall(d,sw,10,{gallery:true}));
 this.local(-side*sw/2,0,-d/2+depth/2,0,()=>this.n17Hall(w-sw,depth,10,{gallery:true}));
 this.n17Box('v21-court-walk',-side*(w*.14),.26,3,3.1,.12,d-7,'#c0bcad',7,.03);
 this.sign(p.name,-side*sw/2,8.6,-d/2+depth+1.22,4.2,1.05,0,false);
 for(let k=0;k<4;k++)this.n17Box('v21-gallery-step',-side*sw/2,.16+k*.16,-d/2+depth+3.9-k*.43,5.4,.24,1.0,'#aaaea0',10,.12);
};
const old=P.northZhai;P.northZhai=function(p,w,d){if(p.northModel?.plan==='paired-L-wing')return this.n21Zhai(p,w,d);return old.call(this,p,w,d)};
Y.addReferencePrecinct21=function(b){
 for(const p of Y.DATA.referenceV21?.auxiliaryVolumes||[])b.group(p,()=>{
  const w=p.w*Y.DATA.scale,d=p.d*Y.DATA.scale;b.noPlant(0,0,w+3,d+3);
  if(p.kind==='court'){
   const t=6;b.local(0,0,-d/2+t/2,0,()=>b.n17Hall(w,t,5.6,{one:true}));
   for(const s of[-1,1])b.local(s*(w/2-t/2),0,t/2,PI/2,()=>b.n17Hall(d-t,t,5.6,{one:true}));
  }else b.n17Hall(w,d,5.6,{one:true});
 });
};
})(YY);
;
(function(Y){'use strict';const P=Y.Builder.prototype,G=Y.Geo,PI=Math.PI;
const C={wall:'#d8d8cc',red:'#8d4032',roof:'#717a72',stone:'#a5a89b',glass:'#45646b',trim:'#c7ccbd'};
P.yuanpeiRussian=function(p,w,d){
 this.noPlant(0,0,w+3,d+5);this.solid(0,0,w,d);
 const h=10.7,bay=(w-2.2)/9,front=d/2+.09;
 this.n17Box('v22-ru-plinth',0,.35,0,w+.9,.7,d+.8,C.stone,10,.1);
 this.n17Box('v22-ru-wall',0,5.55,0,w,10.1,d,C.wall,24,.5);
 for(let i=0;i<9;i++){const x=(i-4)*bay;
  for(const y of[3.03,7.83])this.n17Lattice(x,y,front,bay-.65,3.7);
  this.n17Box('v22-ru-spandrel',x,5.3,front+.06,bay-.16,.65,.21,'#dedfcd',24,.9);
 }
 for(let i=0;i<=9;i++)this.n17Column((i-4.5)*bay,front+.31,10.02,.7);
 this.n17Box('v22-ru-front-frieze',0,10.48,front+.31,w,.52,.4,'#3c676c',6,1.5);
 this.n17Box('v22-ru-gold-line',0,10.5,front+.54,w-.7,.08,.08,'#bba977',29,1.6);
 this.n17Box('v22-ru-entry-shadow',0,2.42,front+.23,bay-.3,3.7,.1,'#233d3d',5,.86);
 for(const x of[-.58,.58])this.n17Lattice(x,2.6,front+.39,1.02,3.2);
 for(let i=0;i<4;i++)this.n17Box('v22-ru-steps',0,.10+i*.15,front+2.35-i*.42,5.6,.25,1.06,C.stone,10,.12);
 for(const s of[-1,1])for(const y of[3,7.8])for(let i=0;i<3;i++)this.n17Lattice(s*(w/2+.07),y,(i-1)*d*.29,2.5,3.2,s*PI/2);
 for(let i=0;i<7;i++)for(const y of[3,7.8])this.n17Lattice((i-3)*w/8,y,-d/2-.08,2.6,3.15,PI);
 this.n17Roof(0,h+.2,0,w+3.4,d+3.5,3.2);
 this.sign('元培学院',0,9.59,front+.58,5.6,1.1,0,false);
 this.sign('俄文楼',w/2-1.45,1.75,front+.28,1.55,.48,0,true);
};
P.bicmrCourtyard=function(p,w,d){
 if(p.parcelPlan25){
  this.n17Box('math-mapped-court-base',0,.10,0,w,.12,d,'#adad9c',21,.01);
  for(const [x,z,ww,dd,h]of p.parcelPlan25.wings){const W=ww*w,L=dd*d;this.local(x*w,0,z*d,W<L?PI/2:0,()=>this.n17Hall(Math.max(W,L),Math.min(W,L),h,{one:true,gallery:false}));}
  for(const [x,z,ww,dd]of[[-.04,-.22,.34,.11],[.24,.12,.15,.12],[-.26,.12,.10,.10]])this.n17Box('math-mapped-court-bed',x*w,.19,z*d,ww*w,.15,dd*d,'#7b8d68',0,.02);
  for(const x of[-.11*w,-.03*w]){this.n17Column(x,d*.46,3.5,.3);this.solid(x,d*.46,.6,.6);}
  this.n17Roof(-.07*w,3.95,d*.46,w*.12,3.7,1.3);
  this.sign('怀新园',-.07*w,3.4,d*.46+1.9,5.2,.8,0,false);
  return;
 }
 this.noPlant(0,0,w+2,d+2);this.n17Box('v22-math-court-ground',0,.11,0,w,.12,d,'#bbbba8',7,.02);
 const two=p.courts===2||p.parcelNumber==='78',wing=Math.min(8.0,w*.18),deep=Math.min(8.7,d*.19),h=two?5.7:5.2;
 const hall=(x,z,ww,dd,rot=0)=>this.local(x,0,z,rot,()=>this.n17Hall(ww,dd,h,{one:true}));
 hall(0,-d/2+deep/2,w,deep);
 for(const s of[-1,1])hall(s*(w/2-wing/2),0,d-2*deep,wing,PI/2);
 const gap=Math.min(5.2,w*.25),ww=(w-gap)/2;
 for(const s of[-1,1])hall(s*(gap/2+ww/2),d/2-deep/2,ww,deep);
 if(two)hall(0,-2.0,w-2*wing,deep);
 this.n17Roof(0,4.3,d/2-deep/2,gap+1.6,deep+1,1.8);
 this.n17Box('v22-math-gate-lintel',0,4.1,d/2-deep/2,gap,.35,deep,'#805243',6,1.4);
 for(const zz of two?[-d*.27,d*.23]:[0]){
  const cw=Math.max(3,w-2*wing-9),cd=two?d*.19:Math.max(2,d-2*deep-7);
  this.n17Box('v22-math-garden-bed',0,.19,zz,cw,.12,cd,'#81916d',0,.03);
  this.n17Box('v22-math-court-path',-cw/2-1.3,.27,zz,1.4,.1,cd+3,'#c9c9b5',7,.03);
 }
 const title=p.parcelNumber==='78'?'怀新园':('镜春园'+p.parcelNumber+'号');
 this.sign(title,0,3.45,d/2+.13,Math.min(6,w*.35),.86,0,false);
 if(p.parcelNumber==='78')this.sign('北京国际数学研究中心',-w*.24,2.15,d/2+.13,Math.min(11,w*.46),.58,0,true);
};
P.bicmrHall=function(p,w,d){
 this.noPlant(0,0,w+3,d+5);this.n17Box('v22-jyb-court',0,.14,0,w,.15,d,'#bdbbaa',7,.01);
 const side=Math.min(12,w*.18),backDepth=d*.4;
 this.local(0,0,-d/2+backDepth/2,0,()=>this.n17Hall(w,backDepth,7.2,{one:true,gallery:false}));
 for(const s of[-1,1])this.local(s*(w/2-side/2),0,backDepth/2,PI/2,()=>this.n17Hall(d-backDepth,side,6.4,{one:true}));
 this.n17Roof(0,4.9,d/2-1.4,11,5.8,1.8);
 for(const s of[-1,1])this.n17Column(s*4.2,d/2-.6,4.0,.75);
 this.sign('甲乙丙楼',0,4.25,d/2+1.0,6.6,.95,0,false);
 this.sign('北京国际数学研究中心',0,2.9,-d/2+backDepth+.13,20,1.15,0,true);
 for(let i=0;i<3;i++)this.n17Box('v22-jyb-steps',0,.10+i*.17,d/2+1.7-i*.5,8,.24,1,C.stone,10,.1);
};
const oldCanteen=P.canteen;
P.canteen=function(p,w,d){
 if(p.id!==205)return oldCanteen.call(this,p,w,d);
 this.noPlant(0,0,w+3,d+5);this.solid(0,0,w,d);const h=7.15;
 this.n17Box('v22-yn-stone-base',0,.3,0,w+.5,.6,d+.5,C.stone,10,.1);
 this.n17Box('v22-yn-wall',0,3.7,0,w,6.8,d,'#d6d9cd',24,.55);
 for(const s of[-1,1])for(const y of[2.1,5.48])for(let i=0;i<10;i++){
  let x=(i-4.5)*w/10;this.n17Box('v22-yn-glass',x,y,s*(d/2+.08),w/10-.72,2.15,.12,C.glass,5,.75);
  for(const a of[-1,0,1])this.n17Box('v22-yn-mullion',x+a*(w/10-.72)/2,y,s*(d/2+.17),.085,2.18,.09,C.trim,24,.86);
 }
 this.n17Box('v22-yn-belt',0,3.55,0,w+.18,.22,d+.18,'#a9b8ad',24,.85);
 this.n17Box('v22-yn-roof',0,h+.13,0,w+1.2,.30,d+1.2,'#a9b2aa',12,2.1);
 for(const z of[-d*.23,d*.23])for(let i=0;i<6;i++){
  let x=(i-2.5)*w/6.6;
  this.n17Box('v22-yn-skylight-curb',x,h+.35,z,4.4,.3,3.1,'#788d87',12,2.12);
  this.n17Box('v22-yn-skylight-glass',x,h+.54,z,4.10,.12,2.81,'#6f9a9e',5,2.14);
  this.n17Box('v22-yn-skylight-bar',x,h+.62,z,.07,.05,2.85,C.trim,24,2.15);
 }
 for(const s of[-1,1])this.n17Box('v22-yn-parapet',0,h+.48,s*d/2,w,.5,.25,'#bdc4b9',24,2.17);
 this.n17Box('v22-yn-entry-glass',0,2,d/2+.25,7.0,3.1,.16,'#355b60',5,.9);
 for(const x of[-3.5,0,3.5])this.n17Box('v22-yn-entry-frame',x,2,d/2+.35,.11,3.1,.12,C.trim,24,.95);
 this.n17Box('v22-yn-canopy',0,3.9,d/2+1.55,11,.22,3.3,'#b2bab1',12,1.5);
 this.sign('燕南美食',0,4.65,d/2+.35,8.5,1.0,0,true);
 for(let i=0;i<3;i++)this.n17Box('v22-yn-steps',0,.09+i*.15,d/2+2.5-i*.5,10,.23,1.05,C.stone,10,.12);
};
P.yannanGarden=function(p,w,d){
 const low=(x,z,ww,dd)=>this.n17Box('v22-yn-boundary',x,.65,z,ww,1.3,dd,'#8b9380',10,.08);
 low(0,-d/2,w,.5);low(-w/2,-d*.18,.5,d*.63);low(w/2,d*.2,.5,d*.59);
 low(-w*.30,d/2,w*.37,.5);low(w*.23,d/2,w*.46,.5);
 this.sign('燕南园',-w*.1,1.1,d/2+.35,5.0,1.2,0,true);
 const q=Y.DATA.toWorld([503,486]),o=Y.DATA.toWorld([p.x,p.z]);
 this.n17Box('v22-yn-central-lawn',q[0]-o[0],.12,q[1]-o[1],22,.035,23,'#8c9c77',0,.01);
};
P.humanitiesPrecinct=function(p,w,d){
 const span=w*.67,depth=d*.145,side=w*.135;
 const hall=(x,z,ww,dd,h,rot=0,gallery=true)=>this.local(x,0,z,rot,()=>this.n17Hall(ww,dd,h,{one:h<7,gallery}));
 for(const [z,h] of [[-d*.35,10.2],[0,12.4],[d*.35,10.4]])hall(w*.08,z,span,depth,h);
 for(const [x,z,len,h] of [[-w*.29,-d*.175,d*.205,6.0],[w*.34,-d*.175,d*.205,6.0],[-w*.29,d*.175,d*.205,6.2],[w*.34,d*.175,d*.205,6.0]])hall(x,z,len,side,h,PI/2,false);
 for(const [x,z]of[[-w*.39,-d*.40],[-w*.39,d*.30]])hall(x,z,w*.16,d*.12,6.2,PI/2,false);
 for(const z of[-d*.175,d*.175]){
  this.n17Box('humanities-court-paving',w*.05,.10,z,w*.44,.14,d*.17,'#b3b1a2',7,.02);
  this.n17Box('humanities-court-bed',-w*.12,.18,z,w*.10,.16,d*.075,'#7d8a62',0,.02);
 }
 this.n17Box('humanities-entry-paving',-w*.32,.15,0,w*.29,.18,d*.15,'#b6b5a5',10,.04);
 for(let k=0;k<3;k++)this.n17Box('humanities-entry-step',-w*.19,.15+k*.16,depth/2+1.8-k*.42,w*.24,.22,1.1,'#bcbcaf',10,.1);
};
P.langrunPrecinct=function(p){
 const scale=Y.DATA.scale,hall=(x,z,w,d,h)=>this.local((x-p.x)*scale,0,(z-p.z)*scale,w<d?PI/2:0,()=>this.n17Hall(Math.max(w,d)*scale,Math.min(w,d)*scale,h,{one:h<7,gallery:h>9}));
 for(const [x,z,w,d,h]of[[520,61,16,5,6],[542,60,17,6,9.7],[566,60,18,7,11],[520,80,16,5,5.8],[542,80,17,5,6],[565,80,17,5,6.2],[511,70,3,14,5.5],[529,70,3,14,5.4],[553,70,3,14,5.5],[576,71,3,13,5.6]])hall(x,z,w,d,h);
 for(const x of[520,542,565]){const X=(x-p.x)*scale,Z=(70-p.z)*scale;this.n17Box('langrun-court',X,.11,Z,14*scale,.14,12*scale,'#aeb09f',21,.01);this.n17Box('langrun-court-bed',X-3,.20,Z+3,5,.15,6,'#7b8b62',0,.02);}
};
})(YY);
;
(function(Y){'use strict';const P=Y.Builder.prototype,G=Y.Geo;
const oldBoat=P.lakeStoneBoat;
P.lakeStoneBoat=function(p,w,d){oldBoat.call(this,p,w,d);const a=Y.Lake24.dock(p);if(!a)return;
 const g=new G.Geometry(),top=q=>{let t=(q[1]-a.a[1])/(a.b[1]-a.a[1]);return[q[0],a.startY+(a.endY-a.startY)*t-.014,q[1]]};
 let q=a.polygon.map(top);g.quad(q[0],q[3],q[2],q[1]);for(let i=0;i<4;i++){let u=q[i],v=q[(i+1)%4];g.quad([u[0],.34,u[2]],[v[0],.34,v[2]],v,u)}
 this.mesh('v24-boat-side-apron',g,0,0,0,1,1,1,'#abae9f',10,.20);
 for(const s of[-1,1]){let x=s*(p.dock24.width/2-.06);this.beam([x,a.startY-.005,a.a[1]],[x,a.endY-.005,a.b[1]],.047,'#c4c5b5',10,.24)}
 const polygon=a.polygon.map(q=>Y.Lake24.world(p,q));this.mapBuildings.push({id:p.id,polygon,walkable:true,role:'boat-landing',x:this.origin[0],z:this.origin[2],w:p.dock24.width,d:a.b[1]-a.a[1],r:this.rotation});
};
const oldBridge=P.lakeFlatBridge;
P.lakeFlatBridge=function(p,w,d){oldBridge.call(this,p,w,d);for(const sign of[-1,1]){
 const z=sign*(d/2+.5),len=1.10;this.box(0,.57,z,w+.18,.55,len,'#a6ad9e',10,.16);
 const pts=[[-(w+.18)/2,z-len/2],[(w+.18)/2,z-len/2],[(w+.18)/2,z+len/2],[-(w+.18)/2,z+len/2]].map(q=>{let v=this.world([q[0],0,q[1]]);return[v[0],v[2]]});
 this.mapBuildings.push({id:p.id,polygon:pts,walkable:true,role:'bridge-abutment',x:this.origin[0],z:this.origin[2],w:w+.18,d:len,r:this.rotation});
 }};
P.lakeTempleGate=function(p,w=5.8,d=3.5){
 const stone='#a8a99c',red='#954a3c',rim='#c7c5b5',roof='#737866',H=5.2,R=1.17,spring=2.3,base=.18,side=w/2-R;
 this.noPlant(0,0,w+5,d+5);
 this.box(0,.09,0,w+1.0,.18,d+.9,stone,10,.05);
 for(const s of[-1,1]){
  let x=s*(R+side/2);this.box(x,(H+base)/2,0,side,H-base,d,red,24,.50);this.solid(x,0,side,d);
  this.box(x,.66,0,side+.03,.96,d+.035,stone,10,.30);
  for(const z of[-1,1]){this.box(s*(w/2-.115),2.9,z*(d/2+.02),.18,2.65,.10,rim,10,.66);this.box(x,1.15,z*(d/2+.035),side+.02,.12,.12,rim,10,.65);}
 }
 const arch=new G.Geometry(),band=new G.Geometry(),N=40;
 for(let i=0;i<N;i++){
  let a=i*Math.PI/N,b=(i+1)*Math.PI/N,x=R*Math.cos(a),y=spring+R*Math.sin(a),X=R*Math.cos(b),Yy=spring+R*Math.sin(b);
  for(const s of[-1,1]){let z=s*d/2; if(s===1)arch.quad([x,y,z],[x,H,z],[X,H,z],[X,Yy,z]);else arch.quad([X,Yy,z],[X,H,z],[x,H,z],[x,y,z]);
   let ro=R+.28,oa=[ro*Math.cos(a),spring+ro*Math.sin(a),z+s*.034],ob=[ro*Math.cos(b),spring+ro*Math.sin(b),z+s*.034],ia=[x,y,z+s*.034],ib=[X,Yy,z+s*.034];if(s===1)band.quad(ia,oa,ob,ib);else band.quad(ib,ob,oa,ia);
  }
  arch.quad([x,y,-d/2],[x,y,d/2],[X,Yy,d/2],[X,Yy,-d/2]);
 }
 this.mesh('v24-temple-arched-spandrel',arch,0,0,0,1,1,1,red,24,.6);
 this.mesh('v24-temple-stone-arch-ring',band,0,0,0,1,1,1,rim,10,.7);
 for(const s of[-1,1])for(const z of[-1,1])this.box(s*(R+.13),spring/2,z*(d/2+.04),.26,spring,.11,rim,10,.7);
 this.box(0,4.54,0,w+.08,.23,d+.10,rim,10,.92);this.box(0,4.98,0,w+.16,.19,d+.16,rim,10,.94);
 for(const s of[-1,1]){this.box(0,4.76,s*(d/2+.027),w-.42,.22,.035,'#a6a797',10,.94);for(let i=-2;i<=2;i++)this.box(i*w/6,4.76,s*(d/2+.06),.38,.16,.025,'#909688',10,.95);}
 for(let k=0;k<3;k++)this.box(0,5.17+k*.13,0,w+.22+k*.15,.14,d+.24+k*.15,k%2?rim:stone,10,1.15+k*.05);
 this.v9Roof(0,5.58,0,w+1.1,d+1.15,1.43,'hipgable',2.0);
 for(const s of[-1,1])for(let j=0;j<2;j++){this.box(s*(R+side/2),.37+j*.39,d/2+.028,side,.025,.022,'#858e82',10,.35);}
};
})(YY);
;
(function(Y){'use strict';const P=Y.Builder.prototype,G=Y.Geo,PI=Math.PI;
const C={brick:'#a4a49a',stone:'#c6c8bd',roof:'#636b6a',glass:'#536e71',frame:'#586660'};
P.v27Wall=function(w,d,h,n=5,tone=C.brick,bays=Math.max(3,Math.round(w/4.6))){
 this.solid(0,0,w,d);this.box(0,h/2+.35,0,w,h,d,tone,1,.5);
 this.box(0,.4,0,w+.2,.8,d+.2,C.stone,10,.12);
 const fh=(h-.6)/n;
 for(const side of[-1,1]){
  for(let f=0;f<n;f++)for(let i=0;i<bays;i++)this.window(-w/2+(i+.5)*w/bays,1.0+(f+.43)*fh,side*(d/2+.12),Math.min(3.1,w/bays*.63),Math.min(2.5,fh*.65),side<0?PI:0,C.frame);
  this.box(0,h+.26,side*(d/2+.14),w+.3,.42,.40,C.stone,10,1.4);
 }
 const ends=Math.max(2,Math.floor(d/4.5));
 for(const side of[-1,1])for(let f=0;f<n;f++)for(let i=0;i<ends;i++)this.window(side*(w/2+.12),1.0+(f+.43)*fh,-d/2+(i+.5)*d/ends,Math.min(2.7,d/ends*.58),Math.min(2.5,fh*.65),side*PI/2,C.frame);
};
P.v27Glazing=function(w,h,z,tone='#47676d'){
 this.box(0,h/2+.4,z,w,h,.12,tone,5,.72);
 for(let x=-w/2;x<=w/2+.01;x+=w/Math.max(2,Math.round(w/1.7)))this.box(x,h/2+.4,z+.09,.12,h,.14,'#879b97',9,.8);
 for(let y=.4;y<h+.4;y+=1.8)this.box(0,y,z+.09,w,.10,.14,'#8c9e98',9,.8);
};
P.scienceLink27=function(p,w,d){
 this.s19Wall(w,d,22.2,5,10);this.s19Roof(w,d,22.75,7.6,10,2.6);
 this.noPlant(0,0,w,d);
};
P.nongyuan27=function(p,w,d){
 const h=13.8,mw=w*.90,md=d*.76,mx=-w*.05,mz=-d*.12;
 this.local(mx,0,mz,0,()=>{this.v27Wall(mw,md,h,3,'#a9a496',12);
  this.local(0,0,0,PI/2,()=>this.hip(0,h+.5,0,md+.8,mw+.8,2.4));
 });
 const ex=w*.22,ez=d*.35,ew=w*.56,ed=d*.30;
 this.local(ex,0,ez,0,()=>{this.local(0,0,-2.4,0,()=>this.v27Wall(ew,ed-4.8,h,3,'#aaa696',8));this.hip(0,h+.5,0,ew+.7,ed+.7,2.4);});
 const sx=-w*.28,sz=d*.29;
 this.local(sx,0,sz,0,()=>{this.entry(8.8,0,4.0,'农园',.55);this.box(0,5.15,1.2,12,.30,3.3,'#b1b5a8',10,1.1);});
 const gz=d*.50,gw=w*.48,cx=w*.22,base=0.4,top=6.6,back=gz-4.8;
 const glass=this.geo('nong28-glass',()=>{const g=new G.Geometry();g.quad([cx-gw/2,base,gz],[cx+gw/2,base,gz],[cx+gw/2,top,back],[cx-gw/2,top,back]);return g;});
 this.mesh('nong28-glass',glass,0,0,0,1,1,1,'#8ba19d',5,1.1);
 for(let i=0;i<=10;i++){const x=cx-gw/2+i*gw/10;this.beam([x,base,gz+.03],[x,top,back+.03],.10,'#596762',9,1.2);}
 for(const t of[.0,.5,1])this.beam([cx-gw/2,base+(top-base)*t,gz-4.8*t],[cx+gw/2,base+(top-base)*t,gz-4.8*t],.12,'#596762',9,1.2);
 this.box(cx,10.6,gz-1.4,gw+2,.28,7.4,'#aeb4a6',9,1.4);
 for(const x of[-.45,-.15,.15,.45])this.cyl(cx+gw*x,6.4,gz-1.5,.16,4.2,'#a2aaa0',10,1,9,1.35);
 this.local(mx,0,-d*.50,PI,()=>this.entry(8.5,0,4.0,'农园',.55));
 this.noPlant(sx,d*.38,w*.48,d*.25);
};
P.educationHall27=function(p,w,d){
 const h=18.8;this.v27Wall(w,d,h,5,'#9d9f96',14);this.hip(0,h+.65,0,w+1.6,d+1.8,3.0);
 const z=d/2;
 this.box(0,4.7,z+.13,13.8,8.7,.20,'#5a6056',5,.65);
 for(const x of[-7.5,7.5])this.box(x,5.05,z+.6,1.3,9.8,1.4,'#a2a49b',1,.7);
 this.entry(9.0,z,4.0,'教育学院',.65);
 this.box(0,4.85,z+.7,13.6,.5,1.3,'#c9c9bd',10,.8);
 for(const x of[-5,-2.5,0,2.5,5])this.box(x,5.95,z+1.10,.065,1.7,.065,'#879288',9,.9);
 for(const yy of[5.35,6.75])this.box(0,yy,z+1.10,13,.065,.07,'#879288',9,.9);
 this.lettering('北京大学教育学院',0,16.8,z+.24,25,1.1,0,'#66554c');
 this.noPlant(0,z+2,18,5);
};
P.sisWing27=function(p,w,d){
 const draw=(ww,dd)=>{
  const h=p.h-2.2,levels=p.floors;
  this.v27Wall(ww,dd,h,levels,'#aba99d',Math.max(4,Math.round(ww/4.4)));
  this.box(0,h+.50,0,ww+1.0,.35,dd+1.2,'#d4d6c9',10,1.5);
  this.hip(0,h+.82,0,ww+1.5,dd+1.7,1.5);
  for(let x=-ww/2+2;x<ww/2;x+=4.6)this.box(x,h+.48,dd/2+.64,.18,.55,1.2,'#81887e',9,1.4);
  if(p.wing==='B'){
   this.local(0,0,dd/2+.16,0,()=>{this.v27Glazing(ww*.22,h-.5,0);this.entry(5,0,3.6,'瓦洛里楼',.45);});
   this.lettering('瓦洛里楼',ww*.24,h-1.5,dd/2+.3,12,1,0,'#deddd0');
  }else{
   this.local(-ww/2,0,0,-PI/2,()=>{this.v27Glazing(dd*.6,h-.4,.12);this.entry(5.8,.2,3.8,p.wing==='A'?'陈瑞鸿楼':'新鸿基楼',.45);});
   this.lettering(p.wing==='A'?'国际关系学院 · 陈瑞鸿楼':'新鸿基楼',0,h-1.35,dd/2+.25,Math.min(ww*.76,30),1.1,0,'#dfddd0');
  }
 };
 if(p.wing==='B')this.local(0,0,0,-PI/2,()=>draw(d,w));else draw(w,d);
};
P.tongyuan27=function(p,w,d){
 this.v27Wall(w,d,5.7,1,'#b0b0a1',10);this.hip(0,6.05,0,w+1.2,d+1.3,1.65);
 this.local(-w/2,0,0,-PI/2,()=>{this.entry(4.8,0,3.2,'佟园',.35);});
 this.lettering('佟园餐厅',0,4.45,d/2+.3,14,1.0,0,'#567460');
 this.noPlant(-w/2-1,0,4,d+2);
};
P.research27=function(p,w,d){
 const h=20.8,n=5,arm=w*.23,bar=d*(p.id===351?.24:.20);
 const wing=(x,z,ww,dd,height=h,levels=n,r=0)=>this.local(x,0,z,r,()=>{this.v27Wall(ww,dd,height,levels,'#999e96');this.hip(0,height+.65,0,ww+1.4,dd+1.5,Math.min(3.2,dd*.17));});
 if(p.id===351){
  wing(-w/2+arm/2,0,d,arm,h,n,PI/2);
  wing(arm/2,-d/2+bar/2,w-arm,bar);
  wing(arm/2,d/2-bar/2,w-arm,bar);
  this.local(-w/2+arm,0,0,PI/2,()=>{this.v27Glazing(d*.28,h,.15);this.entry(7,.15,4.0,'综合科研1号楼',.6);});
  this.noPlant(arm/2,0,w-arm,d-2*bar);
  this.box(arm/2,.15,0,w-arm,.15,d-2*bar,'#adb6a0',0);
 }else{
  wing(w/2-arm/2,0,d,arm,h,n,PI/2);
  wing(-arm/2,-d/2+bar/2,w-arm,bar);
  wing(-arm/2,d/2-bar/2,w-arm,bar,6.6,1);
  const glassW=w*.16;
  this.local(w/2-arm-glassW/2,0,-d*.18,0,()=>{this.solid(0,0,glassW,d*.18);this.box(0,6.1,0,glassW,12.2,d*.18,'#516c6d',5,.6);for(const s of[-1,1])this.local(0,0,s*d*.09,s<0?PI:0,()=>this.v27Glazing(glassW,12.2,.14));});
  this.local(w/2-arm,0,0,-PI/2,()=>{this.box(0,5,.5,10.4,10,1.1,'#c5c7be',10,.7);this.entry(6.5,1.1,4.6,'综合科研2号楼',.65);});
  this.noPlant(-arm/2,0,w-arm,d-2*bar);
  this.box(-arm/2,.13,0,w-arm,.15,d-2*bar,'#a6b198',0);
 }
 this.box(0,.21,0,w,.12,3.8,'#bcc1b3',7);
 for(const side of[-1,1]){
  const x=side*(w/2-.8);
  for(let k=0;k<3;k++)this.box(x,h*.5,-d*.2+k*d*.18,1.4,h*.86,1.1,'#bdc3b9',10,.95);
 }
};
})(YY);
