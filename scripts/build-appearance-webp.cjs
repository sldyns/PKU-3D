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
  'bark-broad.webp': { out: 'bark-broad.webp', q: 0.75, mime: 'image/webp' },
  'bark-willow.webp': { out: 'bark-willow.webp', q: 0.75, mime: 'image/webp' },
  'cloud-field.webp': { out: 'cloud-field.webp', q: 0.80, mime: 'image/webp' },
  'alumni-spring-stone.webp': { out: 'alumni-spring-stone.webp', q: 0.78, mime: 'image/webp' },
  'surface-relief.webp': { out: 'surface-relief.webp', q: 0.84, mime: 'image/webp' },
  'campus-shelter.png': { out: 'campus-shelter.webp', q: 0.92, mime: 'image/png' },
  'beijing-horizon.png': { out: 'beijing-horizon.webp', q: 0.92, mime: 'image/png' },
  'wave-slope.png': { out: 'wave-slope.webp', q: 0.95, mime: 'image/png' },
  'centennial-carving.png': { out: 'centennial-carving.webp', q: 0.94, mime: 'image/png' },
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
    const key = `${sha256(srcBuf)}:q${cfg.q}:${cfg.out}`;
    const outPath = path.join(cacheDir, cfg.out);
    if (stamp[srcName] !== key || !fs.existsSync(outPath)) {
      todo.push({ id: srcName, outName: cfg.out, quality: cfg.q, mime: cfg.mime, srcBuf, key, outPath });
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
        const res = await page.evaluate(async ({ b64, mime, q }) => {
          const blob = await (await fetch('data:' + mime + ';base64,' + b64)).blob();
          const bmp = await createImageBitmap(blob, { premultiplyAlpha: 'none', colorSpaceConversion: 'none' });
          const c = document.createElement('canvas');
          c.width = bmp.width; c.height = bmp.height;
          const ctx = c.getContext('2d');
          ctx.drawImage(bmp, 0, 0);
          bmp.close();
          const dataUrl = c.toDataURL('image/webp', q);
          return { w: c.width, h: c.height, b64: dataUrl.split(',')[1] };
        }, { b64: b64In, mime: item.mime, q: item.quality });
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
