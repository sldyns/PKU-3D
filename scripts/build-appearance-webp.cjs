#!/usr/bin/env node
/**
 * Re-encode oversized lossless VP8L appearance WebP textures at 100% original
 * pixel resolution into high-quality lossy WebP (q=0.92 color / q=0.96 relief)
 * cached inside app/assets/appearance/.webp-cache/ without modifying sources.
 */
'use strict';

const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');

const TARGETS = {
  'bark-broad.webp': { out: 'bark-broad.webp', q: 0.78, mime: 'image/webp', straightAlpha: true },
  'bark-willow.webp': { out: 'bark-willow.webp', q: 0.78, mime: 'image/webp', straightAlpha: true },
  'cloud-field.webp': { out: 'cloud-field.webp', q: 0.80, mime: 'image/webp' },
  'alumni-spring-stone.webp': { out: 'alumni-spring-stone.webp', q: 0.78, mime: 'image/webp' },
  'surface-relief.webp': { out: 'surface-relief.webp', q: 0.84, mime: 'image/webp' },
};

function sha256(buf) {
  return crypto.createHash('sha256').update(buf).digest('hex');
}

async function main() {
  const args = process.argv.slice(2);
  let srcDir = null, dstDir = null, atlasSrc = null, atlasDstDir = null, matSrc = null, matDstDir = null;
  for (let i = 0; i < args.length; i++) {
    if (args[i] === '--atlas') { atlasSrc = args[++i]; atlasDstDir = args[++i]; }
    else if (args[i] === '--materials') { matSrc = args[++i]; matDstDir = args[++i]; }
    else if (!srcDir) srcDir = args[i];
    else if (!dstDir) dstDir = args[i];
  }
  srcDir = srcDir || path.resolve(__dirname, '../app/assets/appearance');
  const cacheDir = path.join(srcDir, '.webp-cache');
  fs.mkdirSync(cacheDir, { recursive: true });
  const stampPath = path.join(cacheDir, 'stamp.json');
  const stamp = fs.existsSync(stampPath) ? JSON.parse(fs.readFileSync(stampPath, 'utf8')) : {};

  const todo = [];
  for (const [srcName, cfg] of Object.entries(TARGETS)) {
    const srcPath = path.join(srcDir, srcName);
    if (!fs.existsSync(srcPath)) continue;
    const srcBuf = fs.readFileSync(srcPath);
    const key = `${sha256(srcBuf)}:q${cfg.q}:${cfg.straightAlpha ? 'gl:' : ''}${cfg.out}`;
    const outPath = path.join(cacheDir, cfg.out);
    if (stamp[srcName] !== key || !fs.existsSync(outPath)) {
      todo.push({ id: srcName, outName: cfg.out, quality: cfg.q, mime: cfg.mime, straightAlpha: !!cfg.straightAlpha, srcBuf, key, outPath });
    }
  }
  let atlasOutName = null, atlasCachePath = null;
  if (atlasSrc && fs.existsSync(atlasSrc)) {
    const srcBuf = fs.readFileSync(atlasSrc);
    atlasOutName = path.basename(atlasSrc).replace(/\.png$/i, '.webp');
    atlasCachePath = path.join(cacheDir, atlasOutName);
    const key = `${sha256(srcBuf)}:q0.94:${atlasOutName}`;
    if (stamp['__atlas__'] !== key || !fs.existsSync(atlasCachePath)) {
      todo.push({ id: '__atlas__', outName: atlasOutName, quality: 0.94, mime: 'image/png', srcBuf, key, outPath: atlasCachePath });
    }
  }
  let matOutName = null, matCachePath = null;
  if (matSrc && fs.existsSync(matSrc)) {
    const srcBuf = fs.readFileSync(matSrc);
    matOutName = path.basename(matSrc).replace(/\.jpe?g$/i, '.webp');
    matCachePath = path.join(cacheDir, matOutName);
    const key = `${sha256(srcBuf)}:q0.86:${matOutName}`;
    if (stamp['__materials__'] !== key || !fs.existsSync(matCachePath)) {
      todo.push({ id: '__materials__', outName: matOutName, quality: 0.86, mime: 'image/jpeg', srcBuf, key, outPath: matCachePath });
    }
  }

  if (todo.length > 0) {
    const { chromium } = require('playwright');
    const browser = await chromium.launch({ headless: true, channel: 'chrome' });
    try {
      const page = await browser.newPage();
      await page.setContent('<!doctype html><html><body></body></html>');
      for (const item of todo) {
        const b64In = item.srcBuf.toString('base64');
        const res = await page.evaluate(async ({ b64, mime, q, straightAlpha }) => {
          const blob = await (await fetch('data:' + mime + ';base64,' + b64)).blob();
          const bmp = await createImageBitmap(blob, { premultiplyAlpha: 'none', colorSpaceConversion: 'none' });
          const c = document.createElement('canvas');
          c.width = bmp.width; c.height = bmp.height;
          if (straightAlpha) {
            const gl = c.getContext('webgl2', { alpha: true, premultipliedAlpha: false, preserveDrawingBuffer: true, antialias: false });
            if (gl) {
              const vs = gl.createShader(gl.VERTEX_SHADER);
              gl.shaderSource(vs, '#version 300 es\nout vec2 v;void main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);v=p;gl_Position=vec4(p*2.-1.,0.,1.);}');
              gl.compileShader(vs);
              const fs = gl.createShader(gl.FRAGMENT_SHADER);
              gl.shaderSource(fs, '#version 300 es\nprecision highp float;in vec2 v;uniform sampler2D t;out vec4 o;void main(){o=texture(t,v);}');
              gl.compileShader(fs);
              const pr = gl.createProgram();
              gl.attachShader(pr, vs); gl.attachShader(pr, fs); gl.linkProgram(pr);
              const tex = gl.createTexture();
              gl.bindTexture(gl.TEXTURE_2D, tex);
              gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
              gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
              gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
              gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, bmp);
              gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
              gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
              gl.viewport(0, 0, c.width, c.height);
              gl.disable(gl.BLEND);
              gl.useProgram(pr);
              gl.uniform1i(gl.getUniformLocation(pr, 't'), 0);
              gl.drawArrays(gl.TRIANGLES, 0, 3);
              gl.finish();
              bmp.close();
              const dataUrl = c.toDataURL('image/webp', q);
              gl.deleteTexture(tex); gl.deleteProgram(pr); gl.deleteShader(vs); gl.deleteShader(fs);
              return { w: c.width, h: c.height, b64: dataUrl.split(',')[1] };
            }
          }
          const ctx = c.getContext('2d');
          ctx.drawImage(bmp, 0, 0);
          bmp.close();
          const dataUrl = c.toDataURL('image/webp', q);
          return { w: c.width, h: c.height, b64: dataUrl.split(',')[1] };
        }, { b64: b64In, mime: item.mime, q: item.quality, straightAlpha: !!item.straightAlpha });
        const outBuf = Buffer.from(res.b64, 'base64');
        if (outBuf.length < item.srcBuf.length) {
          fs.writeFileSync(item.outPath, outBuf);
          stamp[item.id] = item.key;
        }
      }
      fs.writeFileSync(stampPath, JSON.stringify(stamp, null, 2));
    } finally {
      await browser.close();
    }
  }

  const stats = { files: {}, rewrites: {}, atlas: null, materials: null };
  if (dstDir) fs.mkdirSync(dstDir, { recursive: true });
  for (const [srcName, cfg] of Object.entries(TARGETS)) {
    const cached = path.join(cacheDir, cfg.out);
    const srcPath = path.join(srcDir, srcName);
    if (fs.existsSync(cached)) {
      if (dstDir) fs.copyFileSync(cached, path.join(dstDir, cfg.out));
      stats.files[srcName] = { out: cfg.out, orig: fs.statSync(srcPath).size, opt: fs.statSync(cached).size };
      if (srcName !== cfg.out) stats.rewrites[srcName] = cfg.out;
    }
  }
  if (atlasCachePath && fs.existsSync(atlasCachePath)) {
    if (atlasDstDir) {
      fs.mkdirSync(atlasDstDir, { recursive: true });
      fs.copyFileSync(atlasCachePath, path.join(atlasDstDir, atlasOutName));
    }
    stats.atlas = { src: path.basename(atlasSrc), out: atlasOutName, orig: fs.statSync(atlasSrc).size, opt: fs.statSync(atlasCachePath).size };
  }
  if (matCachePath && fs.existsSync(matCachePath)) {
    if (matDstDir) {
      fs.mkdirSync(matDstDir, { recursive: true });
      fs.copyFileSync(matCachePath, path.join(matDstDir, matOutName));
    }
    stats.materials = { src: path.basename(matSrc), out: matOutName, orig: fs.statSync(matSrc).size, opt: fs.statSync(matCachePath).size };
  }
  process.stdout.write(JSON.stringify(stats));
}

main().catch(err => { console.error(err); process.exit(1); });
