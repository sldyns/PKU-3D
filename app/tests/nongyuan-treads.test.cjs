const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const context=vm.createContext({YY:{}});
for(const name of ['math','geometry','nongyuan-treads','nongyuan-focus']){
 vm.runInContext(fs.readFileSync(path.resolve(__dirname,'../src',name+'.js'),'utf8'),context);
}
const {NongyuanTreads:t,NongyuanFocus:{escalator:s}}=context.YY;
const step=(s.riseEndX-s.riseStartX)/s.steps,period=step/s.horizontalSpeed;
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
function sample(vertex,sec){
 const i=vertex[6],role=vertex[7],shift=t.phase(s,sec),centre=s.riseStartX+i*step+shift;
 const x=clamp(centre+(role===1?.5:-.5)*step,s.boardingX,s.exitX);
 const progress=clamp((centre-(role===2?step:0)-s.riseStartX)/(s.riseEndX-s.riseStartX),0,1);
 return [x,s.low+progress*(s.high-s.low),vertex[2]];
}
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-7,`${a} differs from ${b}`);
test('baked surfaces, comb clipping and passenger supports coincide throughout a complete cycle',()=>{
 const floats=t.geometry(s).v,faces=[];
 // The horizontal face precedes the riser. Its diagonal spans its full width.
 for(let p=0;p<floats.length;p+=12*8){
  const vertices=Array.from({length:12},(_,i)=>floats.slice(p+8*i,p+8*i+8));
  faces.push(vertices);
  for(const v of vertices)sample(v,0).forEach((x,j)=>close(x,v[j]));
 }
 for(const f of [0,.01,.25,.5,.77,.999999,1,100.9]){
  const sec=f*period;
  let end=s.boardingX,previous=s.low;
  for(const vs of faces){
   const [a,b,c,,,,base,,,top]=vs.map(v=>sample(v,sec));
   close(a[0],end);close(a[1],b[1]);close(a[1],c[1]);
   close(c[2]-a[2],s.width);close(base[0],a[0]);close(top[0],a[0]);
   close(base[1],previous);close(vs.map(v=>sample(v,sec))[8][1],a[1]);
   if(c[0]-a[0]>1e-7)close(t.supportHeight(s,(a[0]+c[0])/2,sec),a[1]);
   end=c[0];previous=a[1];
  }
  close(end,s.exitX);close(previous,s.high);
  close(t.supportHeight(s,s.boardingX,sec),s.low);
  close(t.supportHeight(s,s.exitX,sec),s.high);
 }
});
test('standing midway on one pallet follows its fitted slope without a drop at phase wrap',()=>{
 const start=s.riseStartX+6.13*step;
 let previous=t.supportHeight(s,start,0);
 for(let n=1;n<=140;n++){
  const sec=n*.015,x=start+sec*s.horizontalSpeed,h=t.supportHeight(s,x,sec);
  close(h-previous,.015*s.horizontalSpeed*(s.high-s.low)/(s.riseEndX-s.riseStartX));
  previous=h;
 }
});
