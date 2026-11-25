// Bake the installed scene's architectural sky visibility and overhead shelter.
// Run against a matching local build with all source assets installed.
// node app/tools/bake-campus-shelter.cjs http://127.0.0.1:8780/ [output.png]
const fs = require('node:fs');
const path = require('node:path');
const {chromium} = require('playwright');

async function bake() {
  const app = window.Yanyuan, engine = app.engine, gl = engine.gl;
  const width = 1024, height = 1280, metres = 2, xmin = -768, zmin = -896;
  const buildings = new Set(app.data.features.filter(f => ['building','gate','heritage','landmark'].includes(f.properties.kind)).map(f => f.properties.pickId));
  // Vertical glazing is excluded. The court roof light and greenhouse membrane shelter the spaces below.
  const excluded = new Set([0,3,4,5,8,12,16,17,23,28,33,40,44,45,46]);
  const matrices = [], draws = [];
  for (const [key,b] of engine.buckets) {
    if (/^(?:teaching-court-(?:tree-|upper-lawn|bed-soil|bamboo|uplight-|planter-|wall-stone-)|site-walk-teaching-court|centennial-(?:pines-|planter-)|alumni-spring-|new-sun-(?:stele-|bed-edging|entrance-bollards)|site-walk-(?:hall-|student-))/.test(key)) continue;
    const roofGlass=key==='centennial-court-glazing'||key==='centennial-court-lantern';
    const start = matrices.length;
    for (let i = 0; i < b.data.length; i += 28) {
      if (!buildings.has(b.data[i+21]) || b.data[i+22] !== 0 || (!roofGlass&&excluded.has(b.data[i+20]))) continue;
      for (let k = 0; k < 16; k++) matrices.push(b.data[i+k]);
    }
    if (matrices.length > start) draws.push({resource:b.resource, count:(matrices.length-start)/16, offset:start*4});
  }
  if (!draws.length) throw Error('The scene has no registered structural geometry');
  function shader(type, source) {
    const s = gl.createShader(type);
    gl.shaderSource(s, source); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(s));
    return s;
  }
  const program = gl.createProgram();
  const vertex = ['#version 300 es','layout(location=0) in vec3 pos; layout(location=3) in mat4 model;',
    'uniform vec4 frame; out float altitude;',
    'void main(){vec3 p=(model*vec4(pos,1.)).xyz; altitude=p.y;',
    'gl_Position=vec4((p.xz-frame.xy)*frame.zw*2.-1.,1.-(p.y+8.)/128.,1.);}'].join('\n');
  const fragment = ['#version 300 es','precision highp float; in float altitude; out vec4 color;',
    'void main(){float h=floor(max(0.,altitude)*128.+.5); color=vec4(mod(h,256.),floor(h/256.),0.,255.)/255.;}'].join('\n');
  gl.attachShader(program,shader(gl.VERTEX_SHADER,vertex));
  gl.attachShader(program,shader(gl.FRAGMENT_SHADER,fragment));
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program,gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program));
  const fb = gl.createFramebuffer();
  gl.bindFramebuffer(gl.FRAMEBUFFER,fb);
  function attachment(format, slot) {
    const r = gl.createRenderbuffer();
    gl.bindRenderbuffer(gl.RENDERBUFFER,r);
    gl.renderbufferStorage(gl.RENDERBUFFER,format,width,height);
    gl.framebufferRenderbuffer(gl.FRAMEBUFFER,slot,gl.RENDERBUFFER,r);
  }
  attachment(gl.RGBA8,gl.COLOR_ATTACHMENT0); attachment(gl.DEPTH_COMPONENT24,gl.DEPTH_ATTACHMENT);
  if (gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE) throw Error('Incomplete height target');
  gl.viewport(0,0,width,height);
  for (const cap of [gl.BLEND,gl.SCISSOR_TEST,gl.CULL_FACE,gl.DITHER,gl.POLYGON_OFFSET_FILL,gl.STENCIL_TEST]) gl.disable(cap);
  gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.depthMask(true); gl.colorMask(true,true,true,true);
  gl.clearColor(0,0,0,0); gl.clearDepth(1); gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
  gl.useProgram(program);
  gl.uniform4f(gl.getUniformLocation(program,'frame'),xmin,zmin,1/(width*metres),1/(height*metres));
  gl.bindVertexArray(gl.createVertexArray());
  const instanceBuffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER,instanceBuffer); gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(matrices),gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  for (let k=3;k<7;k++) {gl.enableVertexAttribArray(k); gl.vertexAttribDivisor(k,1);}
  for (const {resource:m,count,offset} of draws) {
    gl.bindBuffer(gl.ARRAY_BUFFER,instanceBuffer);
    for (let k=0;k<4;k++) gl.vertexAttribPointer(3+k,4,gl.FLOAT,false,64,offset+k*16);
    gl.bindBuffer(gl.ARRAY_BUFFER,m.vertexBuffer); gl.vertexAttribPointer(0,3,gl.FLOAT,false,32,m.vertexByteOffset||0);
    if (m.indexBuffer) {
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,m.indexBuffer);
      gl.drawElementsInstanced(gl.TRIANGLES,m.vertexCount,m.indexType==='uint16'?gl.UNSIGNED_SHORT:gl.UNSIGNED_INT,m.indexByteOffset208||m.indexByteOffset||0,count);
    } else gl.drawArraysInstanced(gl.TRIANGLES,0,m.vertexCount,count);
  }
  const pixels = new Uint8Array(width*height*4), heights = new Float32Array(width*height);
  gl.readPixels(0,0,width,height,gl.RGBA,gl.UNSIGNED_BYTE,pixels);
  if (gl.getError()!==gl.NO_ERROR) throw Error('Invalid architectural height capture');
  let occupied=0, peak=0;
  for (let i=0;i<heights.length;i++) {
    heights[i]=(pixels[4*i]+256*pixels[4*i+1])/128;
    if (heights[i]>.5) occupied++; peak=Math.max(peak,heights[i]);
  }
  if (occupied < 10000 || peak<30 || peak>=96) throw Error('Unexpected campus height range: '+JSON.stringify({occupied,peak}));
  // Integrate cos(theta) over the visible sky hemisphere. For each azimuth
  // the integral above the highest obstruction is 1/(1+maxSlope^2).
  const directions=Array.from({length:16},(_,d)=>{
    const angle=d*Math.PI/8;
    return [2,4,6,10,14,20,28,40,56].map(r=>{
      const dx=Math.round(r*Math.cos(angle)/metres),dz=Math.round(r*Math.sin(angle)/metres);
      return [dx,dz,1/(metres*Math.hypot(dx,dz))];
    });
  });
  const ground=new Float32Array(width*height);
  for(let z=0;z<height;z++)for(let x=0;x<width;x++){
    const xx=xmin+(x+.5)*metres,zz=zmin+(z+.5)*metres;
    ground[z*width+x]=YY.CampusTerrain?.ground(xx,zz)||0;
  }
  const canvas=document.createElement('canvas'); canvas.width=width; canvas.height=height;
  const ctx=canvas.getContext('2d'), data=ctx.createImageData(width,height);
  for (let z=0;z<height;z++) for (let x=0;x<width;x++) {
    const i=z*width+x; let sky0=0,sky12=0;
    for (const direction of directions) {
      let slope0=0,slope12=0;
      for (const [dx,dz,invRadius] of direction) {
        const xx=x+dx,zz=z+dz;
        if (xx<0||xx>=width||zz<0||zz>=height) continue;
        const j=zz*width+xx,h=Math.max(heights[j],ground[j])-ground[i];
        slope0=Math.max(slope0,h*invRadius); slope12=Math.max(slope12,(h-12)*invRadius);
      }
      sky0+=1/(1+slope0*slope0); sky12+=1/(1+slope12*slope12);
    }
    data.data[4*i]=255*sky0/directions.length; data.data[4*i+1]=255*sky12/directions.length;
    data.data[4*i+2]=255*heights[i]/96; data.data[4*i+3]=255-Math.round(Math.min(9,Math.max(0,ground[i]))*8);
  }
  ctx.putImageData(data,0,0);
  return {png:canvas.toDataURL('image/png').split(',')[1],width,height,occupied,peak,draws:draws.length,instances:matrices.length/16};
}

(async()=>{
  const url = new URL(process.argv[2]||'http://127.0.0.1:8780/');
  if (!['localhost','127.0.0.1','[::1]'].includes(url.hostname)) throw Error('Supply the local build URL');
  const browser=await chromium.launch({channel:'chrome'});
  try {
    const page=await browser.newPage();
    await page.goto(url.href);
    await page.waitForFunction(()=>window.Yanyuan?.engine?.vp&&document.querySelector('#app')?.dataset.ready==='true',null,{timeout:90000});
    const {png,...stats}=await page.evaluate(bake);
    const target=process.argv[3]?path.resolve(process.argv[3]):path.resolve(__dirname,'../assets/appearance/campus-shelter.png');
    fs.writeFileSync(target,Buffer.from(png,'base64'));
    console.log(JSON.stringify(stats));
  } finally {await browser.close();}
})().catch(error=>{console.error(error.message);process.exitCode=1;});
