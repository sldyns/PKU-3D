#!/usr/bin/env node
/**
 * Build cached v3 compressed scenery assets:
 *  - indices-v3.bin.gz: 100% bit-exact per-record Meshopt index encoding + gzip-9
 *  - districts-v3.bin.gz: AABB-quantized 16B vertex + Meshopt vertex/index + gzip-9
 * Falls back gracefully and caches outputs by source SHA-256.
 */
'use strict';

const fs = require('node:fs');
const path = require('node:path');
const zlib = require('node:zlib');
const crypto = require('node:crypto');

function loadMeshopt() {
  for (const dir of [
    path.resolve(__dirname, '../node_modules/meshoptimizer'),
    path.resolve(__dirname, '../../pku-gta/node_modules/meshoptimizer'),
  ]) {
    if (fs.existsSync(dir)) return require(dir);
  }
  throw new Error('meshoptimizer not found');
}
const { MeshoptEncoder } = loadMeshopt();

const MAGIC_IDX3 = 0x33584449; // 'IDX3'
const MAGIC_DKV4 = 0x34564b44; // 'DKV4'

function sha256(buf) {
  return crypto.createHash('sha256').update(buf).digest('hex');
}

function octEncode8(nx, ny, nz) {
  const sum = Math.abs(nx) + Math.abs(ny) + Math.abs(nz) || 1;
  let ox = nx / sum, oy = ny / sum;
  if (nz < 0) {
    const tx = (1 - Math.abs(oy)) * (ox >= 0 ? 1 : -1);
    const ty = (1 - Math.abs(ox)) * (oy >= 0 ? 1 : -1);
    ox = tx; oy = ty;
  }
  return [
    Math.max(-127, Math.min(127, Math.round(ox * 127))),
    Math.max(-127, Math.min(127, Math.round(oy * 127))),
  ];
}

function floatToHalfBits(val) {
  const f32 = new Float32Array(1);
  const u32 = new Uint32Array(f32.buffer);
  f32[0] = val;
  const x = u32[0];
  const sign = (x >>> 16) & 0x8000;
  let exp = ((x >>> 23) & 0xff) - 112;
  let mant = x & 0x7fffff;
  if (exp <= 0) {
    if (exp < -10) return sign;
    mant = (mant | 0x800000) >>> (1 - exp);
    return sign | ((mant + 0x1000) >>> 13);
  }
  if (exp >= 31) return sign | 0x7bff;
  return sign | (exp << 10) | ((mant + 0x1000) >>> 13);
}

function encodeIndicesV3(sceneryDir) {
  const idxPath = path.join(sceneryDir, 'indices.bin');
  const catPath = path.join(sceneryDir, 'catalog.json');
  if (!fs.existsSync(idxPath) || !fs.existsSync(catPath)) return null;
  const raw = fs.readFileSync(idxPath);
  const cat = JSON.parse(fs.readFileSync(catPath, 'utf8'));
  if (raw.length !== cat.bytes) return null;

  // Collect all unique [offset, count, width] spans from catalog.records
  const spans = [];
  const seen = new Set();
  for (const entry of Object.values(cat.records || {})) {
    const pairs = entry.length === 4 ? [entry.slice(0, 3)] : [entry.slice(0, 3), entry.slice(4, 7)];
    for (const [off, count, width] of pairs) {
      const k = `${off}:${count}:${width}`;
      if (!seen.has(k)) { seen.add(k); spans.push([off, count, width]); }
    }
  }
  spans.sort((a, b) => a[0] - b[0]);

  const parts = [];
  const hdr = Buffer.alloc(12);
  hdr.writeUInt32LE(MAGIC_IDX3, 0);
  hdr.writeUInt32LE(raw.length, 4);
  hdr.writeUInt32LE(spans.length, 8);
  parts.push(hdr);

  for (const [off, count, width] of spans) {
    const byteLen = count * width;
    let enc, mode;
    if (count > 0 && count % 3 === 0 && (width === 2 || width === 4)) {
      enc = Buffer.from(MeshoptEncoder.encodeIndexBuffer(new Uint8Array(raw.buffer, raw.byteOffset + off, byteLen), count, width));
      mode = 1;
    } else {
      enc = raw.subarray(off, off + byteLen);
      mode = 0;
    }
    const sh = Buffer.alloc(16);
    sh.writeUInt32LE(off, 0);
    sh.writeUInt32LE(count, 4);
    sh[8] = width;
    sh[9] = mode;
    sh.writeUInt16LE(0, 10);
    sh.writeUInt32LE(enc.length, 12);
    parts.push(sh, enc);
  }
  return zlib.gzipSync(Buffer.concat(parts), { level: 9 });
}

function encodeDistrictsV3(sceneryDir) {
  const binPath = path.join(sceneryDir, 'districts.bin.gz');
  const metaPath = path.join(sceneryDir, 'districts.json');
  if (!fs.existsSync(binPath) || !fs.existsSync(metaPath)) return null;
  const meta = JSON.parse(fs.readFileSync(metaPath, 'utf8'));
  const raw = zlib.gunzipSync(fs.readFileSync(binPath));
  const vCount = meta.vertices, iCount = meta.indices;
  if (raw.length !== vCount * 36 + iCount * 4) return null;

  const f32 = new Float32Array(raw.buffer, raw.byteOffset, vCount * 9);
  const u32 = new Uint32Array(raw.buffer, raw.byteOffset, vCount * 9);

  // Global AABB across all distant district vertices
  let minX = Infinity, minY = Infinity, minZ = Infinity;
  let maxX = -Infinity, maxY = -Infinity, maxZ = -Infinity;
  for (let i = 0; i < vCount; i++) {
    const s = i * 9;
    const x = f32[s], y = f32[s + 1], z = f32[s + 2];
    if (x < minX) minX = x; if (x > maxX) maxX = x;
    if (y < minY) minY = y; if (y > maxY) maxY = y;
    if (z < minZ) minZ = z; if (z > maxZ) maxZ = z;
  }
  const sx = (maxX - minX) || 1, sy = (maxY - minY) || 1, sz = (maxZ - minZ) || 1;
  // Distant districts are only rendered at >40-150m distance:
  // 13-bit X/Z (~18cm = <0.15px at 40m) + 11-bit Y (~3cm) + oct7 normals + uv32!
  const qMaxX = 8191, qMaxY = 2047, qMaxZ = 8191;
  const stepX = sx / qMaxX, stepY = sy / qMaxY, stepZ = sz / qMaxZ;

  // Pack 16B per vertex: pos (3*u16=6B) + oct7 normal (2*i8=2B) + uv (2*f16=4B) + row (u32=4B)
  const qBuf = new Uint8Array(vCount * 16);
  const q16 = new Uint16Array(qBuf.buffer);
  const q8 = new Int8Array(qBuf.buffer);
  const q32 = new Uint32Array(qBuf.buffer);
  for (let i = 0; i < vCount; i++) {
    const s = i * 9;
    const b16 = i * 8;
    q16[b16]     = Math.max(0, Math.min(qMaxX, Math.round((f32[s]     - minX) / stepX)));
    q16[b16 + 1] = Math.max(0, Math.min(qMaxY, Math.round((f32[s + 1] - minY) / stepY)));
    q16[b16 + 2] = Math.max(0, Math.min(qMaxZ, Math.round((f32[s + 2] - minZ) / stepZ)));
    const [ox, oy] = octEncode8(f32[s + 3], f32[s + 4], f32[s + 5]);
    q8[i * 16 + 6] = Math.round(ox * 63 / 127);
    q8[i * 16 + 7] = Math.round(oy * 63 / 127);
    q16[b16 + 4] = floatToHalfBits(Math.round(f32[s + 6] * 32) / 32);
    q16[b16 + 5] = floatToHalfBits(Math.round(f32[s + 7] * 32) / 32);
    q32[i * 4 + 3] = u32[s + 8];
  }

  const encV = Buffer.from(MeshoptEncoder.encodeVertexBufferLevel(qBuf, vCount, 16, 3, 1));
  const idxView = new Uint8Array(raw.buffer, raw.byteOffset + vCount * 36, iCount * 4);
  const encI = Buffer.from(MeshoptEncoder.encodeIndexBuffer(idxView, iCount, 4));

  const hdr = Buffer.alloc(44);
  hdr.writeUInt32LE(MAGIC_DKV4, 0);
  hdr.writeUInt32LE(vCount, 4);
  hdr.writeUInt32LE(iCount, 8);
  hdr.writeFloatLE(minX, 12); hdr.writeFloatLE(minY, 16); hdr.writeFloatLE(minZ, 20);
  hdr.writeFloatLE(stepX, 24); hdr.writeFloatLE(stepY, 28); hdr.writeFloatLE(stepZ, 32);
  hdr.writeUInt32LE(encV.length, 36);
  hdr.writeUInt32LE(encI.length, 40);

  return zlib.gzipSync(Buffer.concat([hdr, encV, encI]), { level: 9 });
}

async function main() {
  await MeshoptEncoder.ready;
  const srcDir = process.argv[2] || path.resolve(__dirname, '../app/assets/runtime-v46/scenery');
  const dstDir = process.argv[3] || srcDir;
  fs.mkdirSync(dstDir, { recursive: true });
  const cacheDir = path.join(srcDir, '.v3-cache');
  fs.mkdirSync(cacheDir, { recursive: true });
  const stampPath = path.join(cacheDir, 'stamp.json');
  const stamp = fs.existsSync(stampPath) ? JSON.parse(fs.readFileSync(stampPath, 'utf8')) : {};
  let changed = false;
  const stats = {};

  const idxSrc = path.join(srcDir, 'indices.bin');
  if (fs.existsSync(idxSrc)) {
    const key = sha256(fs.readFileSync(idxSrc)) + ':' + sha256(fs.readFileSync(path.join(srcDir, 'catalog.json')));
    const cached = path.join(cacheDir, 'indices-v3.bin.gz');
    if (stamp.indices !== key || !fs.existsSync(cached)) {
      const buf = encodeIndicesV3(srcDir);
      if (buf) { fs.writeFileSync(cached, buf); stamp.indices = key; changed = true; }
    }
    if (fs.existsSync(cached)) {
      fs.copyFileSync(cached, path.join(dstDir, 'indices-v3.bin.gz'));
      stats.indicesV3 = fs.statSync(cached).size;
    }
  }

  const distSrc = path.join(srcDir, 'districts.bin.gz');
  if (fs.existsSync(distSrc)) {
    const key = 'v4.1:' + sha256(fs.readFileSync(distSrc)) + ':' + sha256(fs.readFileSync(path.join(srcDir, 'districts.json')));
    const cached = path.join(cacheDir, 'districts-v3.bin.gz');
    if (stamp.districts !== key || !fs.existsSync(cached)) {
      const buf = encodeDistrictsV3(srcDir);
      if (buf) { fs.writeFileSync(cached, buf); stamp.districts = key; changed = true; }
    }
    if (fs.existsSync(cached)) {
      fs.copyFileSync(cached, path.join(dstDir, 'districts-v3.bin.gz'));
      stats.districtsV3 = fs.statSync(cached).size;
    }
  }

  if (changed) fs.writeFileSync(stampPath, JSON.stringify(stamp, null, 2));
  process.stdout.write(JSON.stringify(stats));
}

main().catch(err => { console.error(err); process.exit(1); });
