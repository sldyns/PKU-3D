#!/usr/bin/env node
/**
 * Decode a single gzip-meshopt-q3 (MQV3) or gzip-inst-v3 (INV3) chunk from stdin to stdout.
 * Used by pku-gta/scripts/scene_region.py and roundtrip verification tests.
 */
'use strict';

const fs = require('node:fs');
const path = require('node:path');
const zlib = require('node:zlib');

function loadMeshopt() {
  for (const dir of [
    path.resolve(__dirname, '../node_modules/meshoptimizer'),
    path.resolve(__dirname, '../../pku-gta/node_modules/meshoptimizer'),
  ]) {
    if (fs.existsSync(dir)) return require(dir);
  }
  throw new Error('meshoptimizer not found');
}

const { MeshoptDecoder } = loadMeshopt();
const MAGIC_MESH = 0x3356514d; // 'MQV3'
const MAGIC_INST = 0x33564e49; // 'INV3'

function unshuffle4(src) {
  const n = src.length >>> 2;
  const out = new Uint32Array(n);
  for (let i = 0; i < n; i++) {
    out[i] = src[i] | (src[n + i] << 8) | (src[2 * n + i] << 16) | (src[3 * n + i] << 24);
  }
  return out;
}

function decodeMQV3(inflated) {
  const dv = new DataView(inflated.buffer, inflated.byteOffset, inflated.byteLength);
  const u8 = new Uint8Array(inflated.buffer, inflated.byteOffset, inflated.byteLength);
  if (dv.byteLength < 16 || dv.getUint32(0, true) !== MAGIC_MESH) throw new Error('Invalid MQV3 header');
  const rawBytes = dv.getUint32(4, true), vMeshes = dv.getUint32(8, true), iMeshes = dv.getUint32(12, true);
  const outBuf = new ArrayBuffer(rawBytes), outF32 = new Float32Array(outBuf), outU8 = new Uint8Array(outBuf);
  let pos = 16;
  for (let mi = 0; mi < vMeshes; mi++) {
    const off = dv.getUint32(pos, true), vCount = dv.getUint32(pos + 4, true), uVerts = dv.getUint32(pos + 8, true);
    const flags = u8[pos + 12], stride = u8[pos + 13]; pos += 16;
    const uvMode = flags & 3, fixed32Pos = !!(flags & 4), remapMode = (flags >>> 3) & 3, octDiv = (flags & 64) ? 31 : ((flags & 32) ? 63 : 127), skipUV = uvMode !== 0;
    const minX = dv.getFloat32(pos, true), minY = dv.getFloat32(pos + 4, true), minZ = dv.getFloat32(pos + 8, true);
    const stepX = dv.getFloat32(pos + 12, true), stepY = dv.getFloat32(pos + 16, true), stepZ = dv.getFloat32(pos + 20, true);
    pos += 24;
    let minU = 0, minV = 0, stepU = 0, stepV = 0;
    if (!skipUV) {
      minU = dv.getFloat32(pos, true); minV = dv.getFloat32(pos + 4, true);
      stepU = dv.getFloat32(pos + 8, true); stepV = dv.getFloat32(pos + 12, true);
      pos += 16;
    }
    const encVLen = dv.getUint32(pos, true); pos += 4;
    const qBuf = new Uint8Array(uVerts * stride);
    MeshoptDecoder.decodeVertexBuffer(qBuf, uVerts, stride, u8.subarray(pos, pos + encVLen));
    pos += encVLen;
    let remap = null;
    if (remapMode) {
      const rLen = dv.getUint32(pos, true); pos += 4;
      const rBytes = new Uint8Array(vCount * 4);
      if (remapMode === 1) MeshoptDecoder.decodeIndexBuffer(rBytes, vCount, 4, u8.subarray(pos, pos + rLen));
      else MeshoptDecoder.decodeIndexSequence(rBytes, vCount, 4, u8.subarray(pos, pos + rLen));
      remap = new Uint32Array(rBytes.buffer); pos += rLen;
    }
    const dst = remap ? new Float32Array(uVerts * 8) : outF32;
    const baseF = remap ? 0 : (off >>> 2);
    if (!fixed32Pos) {
      const q16 = new Uint16Array(qBuf.buffer), q8 = new Int8Array(qBuf.buffer), s16 = stride >>> 1;
      for (let v = 0, fi = baseF; v < uVerts; v++, fi += 8) {
        const b16 = v * s16, bo = v * stride;
        const x = minX + q16[b16] * stepX, y = minY + q16[b16 + 1] * stepY, z = minZ + q16[b16 + 2] * stepZ;
        let ox = q8[bo + 6] / octDiv, oy = q8[bo + 7] / octDiv, oz = 1 - Math.abs(ox) - Math.abs(oy);
        if (oz < 0) { const tx = (1 - Math.abs(oy)) * (ox >= 0 ? 1 : -1), ty = (1 - Math.abs(ox)) * (oy >= 0 ? 1 : -1); ox = tx; oy = ty; }
        const nl = Math.hypot(ox, oy, oz) || 1, nx = ox / nl, ny = oy / nl, nz = oz / nl;
        let u = 0, vv = 0;
        if (!skipUV) { u = minU + q16[b16 + 4] * stepU; vv = minV + q16[b16 + 5] * stepV; }
        else if (uvMode === 2) { u = x; vv = z; }
        else if (uvMode === 3) {
          const ax = Math.abs(nx), ay = Math.abs(ny), az = Math.abs(nz);
          if (ax >= ay && ax >= az) { u = z; vv = y; }
          else if (ay >= az) { u = x; vv = z; }
          else { u = x; vv = y; }
        }
        dst[fi] = x; dst[fi + 1] = y; dst[fi + 2] = z;
        dst[fi + 3] = nx; dst[fi + 4] = ny; dst[fi + 5] = nz;
        dst[fi + 6] = u; dst[fi + 7] = vv;
      }
    } else {
      const qdv = new DataView(qBuf.buffer);
      for (let v = 0, fi = baseF; v < uVerts; v++, fi += 8) {
        const bo = v * stride;
        const x = minX + qdv.getUint32(bo, true) * stepX, y = minY + qdv.getUint32(bo + 4, true) * stepY, z = minZ + qdv.getUint32(bo + 8, true) * stepZ;
        let ox = qdv.getInt8(bo + 12) / octDiv, oy = qdv.getInt8(bo + 13) / octDiv, oz = 1 - Math.abs(ox) - Math.abs(oy);
        if (oz < 0) { const tx = (1 - Math.abs(oy)) * (ox >= 0 ? 1 : -1), ty = (1 - Math.abs(ox)) * (oy >= 0 ? 1 : -1); ox = tx; oy = ty; }
        const nl = Math.hypot(ox, oy, oz) || 1, nx = ox / nl, ny = oy / nl, nz = oz / nl;
        let u = 0, vv = 0;
        if (!skipUV) { u = minU + qdv.getUint16(bo + 16, true) * stepU; vv = minV + qdv.getUint16(bo + 18, true) * stepV; }
        else if (uvMode === 2) { u = x; vv = z; }
        else if (uvMode === 3) {
          const ax = Math.abs(nx), ay = Math.abs(ny), az = Math.abs(nz);
          if (ax >= ay && ax >= az) { u = z; vv = y; }
          else if (ay >= az) { u = x; vv = z; }
          else { u = x; vv = y; }
        }
        dst[fi] = x; dst[fi + 1] = y; dst[fi + 2] = z;
        dst[fi + 3] = nx; dst[fi + 4] = ny; dst[fi + 5] = nz;
        dst[fi + 6] = u; dst[fi + 7] = vv;
      }
    }
    if (remap) {
      const df = off >>> 2;
      for (let v = 0, fi = df; v < vCount; v++, fi += 8) {
        const si = remap[v] * 8;
        outF32[fi] = dst[si]; outF32[fi + 1] = dst[si + 1]; outF32[fi + 2] = dst[si + 2]; outF32[fi + 3] = dst[si + 3];
        outF32[fi + 4] = dst[si + 4]; outF32[fi + 5] = dst[si + 5]; outF32[fi + 6] = dst[si + 6]; outF32[fi + 7] = dst[si + 7];
      }
    }
  }
  for (let ii = 0; ii < iMeshes; ii++) {
    const off = dv.getUint32(pos, true), count = dv.getUint32(pos + 4, true);
    const isU16 = u8[pos + 8], mode = u8[pos + 9], encLen = dv.getUint32(pos + 12, true); pos += 16;
    const width = isU16 ? 2 : 4, byteLen = count * width;
    if (mode === 1) MeshoptDecoder.decodeIndexBuffer(outU8.subarray(off, off + byteLen), count, width, u8.subarray(pos, pos + encLen));
    else outU8.set(u8.subarray(pos, pos + encLen), off);
    pos += encLen;
  }
  return Buffer.from(outBuf);
}

function decodeINV3(inflated) {
  const dv = new DataView(inflated.buffer, inflated.byteOffset, inflated.byteLength);
  const u8 = new Uint8Array(inflated.buffer, inflated.byteOffset, inflated.byteLength);
  if (dv.byteLength < 16 || dv.getUint32(0, true) !== MAGIC_INST) throw new Error('Invalid INV3 header');
  const rawBytes = dv.getUint32(4, true), bucketCount = dv.getUint32(8, true), splitCount = dv.getUint32(12, true);
  const outBuf = new ArrayBuffer(rawBytes), outU32 = new Uint32Array(outBuf);
  const STD_LANES = [0,1,2, 4,5,6, 8,9,10, 12,13,14, 16,17,18,19, 20,21,22,23, 24,25,26,27];
  const ALL_LANES = Array.from({ length: 28 }, (_, i) => i);
  let pos = 16;

  function decodeData(offBytes, count, stdPersp) {
    const lanes = stdPersp ? STD_LANES : ALL_LANES;
    const byteLen = lanes.length * count * 4;
    const words = unshuffle4(u8.subarray(pos, pos + byteLen));
    pos += byteLen;
    const start = offBytes >>> 2;
    if (stdPersp) {
      for (let r = 0; r < count; r++) {
        const b = start + r * 28;
        outU32[b + 3] = 0; outU32[b + 7] = 0; outU32[b + 11] = 0; outU32[b + 15] = 0x3f800000;
      }
    }
    let p = 0;
    for (const c of lanes) {
      const useDelta = c >= 12;
      let prev = 0;
      for (let r = 0; r < count; r++) {
        const z = words[p++];
        const v = useDelta ? ((prev + ((z >>> 1) ^ -(z & 1))) >>> 0) : z;
        outU32[start + r * 28 + c] = v;
        if (useDelta) prev = v;
      }
    }
  }

  function decodeSpatial(spOffBytes, count, dataOffBytes) {
    const byteLen = 5 * count * 4;
    const words = unshuffle4(u8.subarray(pos, pos + byteLen));
    pos += byteLen;
    const sStart = spOffBytes >>> 2;
    const dStart = dataOffBytes >= 0 ? (dataOffBytes >>> 2) : -1;
    let p = 0;
    for (let c = 0; c < 5; c++) {
      let prev = 0;
      if (dStart >= 0 && c < 3) {
        for (let r = 0; r < count; r++) {
          const z = words[p++];
          const v = (prev + ((z >>> 1) ^ -(z & 1))) >>> 0;
          outU32[sStart + r * 5 + c] = (outU32[dStart + r * 28 + 12 + c] + v) >>> 0;
          prev = v;
        }
      } else {
        for (let r = 0; r < count; r++) {
          const z = words[p++];
          const v = (prev + ((z >>> 1) ^ -(z & 1))) >>> 0;
          outU32[sStart + r * 5 + c] = v;
          prev = v;
        }
      }
    }
  }

  for (let bi = 0; bi < bucketCount; bi++) {
    const dOff = dv.getUint32(pos, true), sOff = dv.getUint32(pos + 4, true), count = dv.getUint32(pos + 8, true), flags = dv.getUint32(pos + 12, true);
    pos += 16;
    decodeData(dOff, count, !!(flags & 1));
    decodeSpatial(sOff, count, dOff);
  }
  for (let si = 0; si < splitCount; si++) {
    const off = dv.getUint32(pos, true), count = dv.getUint32(pos + 4, true), flags = dv.getUint32(pos + 8, true);
    pos += 12;
    if (flags & 1) decodeData(off, count, !!(flags & 2));
    else decodeSpatial(off, count, -1);
  }
  return Buffer.from(outBuf);
}

async function main() {
  await MeshoptDecoder.ready;
  const codec = process.argv[2];
  const chunks = [];
  for await (const c of process.stdin) chunks.push(c);
  const input = Buffer.concat(chunks);
  const inflated = (input.length >= 2 && input[0] === 0x1f && input[1] === 0x8b) ? zlib.gunzipSync(input) : input;
  const raw = codec === 'gzip-meshopt-q3' ? decodeMQV3(inflated)
    : codec === 'gzip-inst-v3' ? decodeINV3(inflated)
    : (() => { throw new Error('Unsupported v3 codec: ' + codec); })();
  process.stdout.write(raw);
}

main().catch(err => { console.error(err); process.exit(1); });
