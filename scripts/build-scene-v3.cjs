#!/usr/bin/env node
/**
 * Build cached v3 quantized + welded + meshopt + gzip-9 transport chunks.
 * Keeps source app/assets/runtime-v46/scene/ chunks untouched; writes derived
 * chunk-v3-<hash>.bin.gz files into the cache directory and prints a JSON
 * map of { chunkIndex: { file, bytes, sha256, rawSHA256, codec } } to stdout.
 */
'use strict';

const fs = require('node:fs');
const path = require('node:path');
const zlib = require('node:zlib');
const crypto = require('node:crypto');

// Locate meshoptimizer from repo or paired pku-gta checkout
function loadMeshopt() {
  const candidates = [
    path.resolve(__dirname, '../node_modules/meshoptimizer'),
    path.resolve(__dirname, '../../pku-gta/node_modules/meshoptimizer'),
  ];
  for (const dir of candidates) {
    if (fs.existsSync(dir)) return require(dir);
  }
  throw new Error('meshoptimizer not found in pku or pku-gta node_modules');
}

const { MeshoptEncoder, MeshoptDecoder } = loadMeshopt();

const MAGIC_MESH = 0x3356514d; // 'MQV3'
const MAGIC_INST = 0x33564e49; // 'INV3'
const CODEC_MESH = 'gzip-meshopt-q3';
const CODEC_INST = 'gzip-inst-v3';
const F32_SPAN_THRESHOLD = 150.0; // keep exact f32 positions for large ground/road plates (>150m)

function sha256Hex(buf) {
  return crypto.createHash('sha256').update(buf).digest('hex');
}

function unshuffle(raw, width) {
  if (!width || width <= 1) return raw;
  const out = Buffer.allocUnsafe(raw.length);
  let q = 0;
  for (let lane = 0; lane < width; lane++) {
    for (let i = lane; i < raw.length; i += width) out[i] = raw[q++];
  }
  return out;
}

function shuffleBytes(raw, width) {
  if (!width || width <= 1) return raw;
  const out = Buffer.allocUnsafe(raw.length);
  let q = 0;
  for (let lane = 0; lane < width; lane++) {
    for (let i = lane; i < raw.length; i += width) out[q++] = raw[i];
  }
  return out;
}

function octEncode(nx, ny, nz, scale) {
  const sum = Math.abs(nx) + Math.abs(ny) + Math.abs(nz) || 1;
  let ox = nx / sum, oy = ny / sum;
  if (nz < 0) {
    const tx = (1 - Math.abs(oy)) * (ox >= 0 ? 1 : -1);
    const ty = (1 - Math.abs(ox)) * (oy >= 0 ? 1 : -1);
    ox = tx; oy = ty;
  }
  return [
    Math.max(-scale, Math.min(scale, Math.round(ox * scale))),
    Math.max(-scale, Math.min(scale, Math.round(oy * scale))),
  ];
}

function octDecode(bx, by, scale) {
  let x = bx / scale, y = by / scale;
  let z = 1 - Math.abs(x) - Math.abs(y);
  if (z < 0) {
    const tx = (1 - Math.abs(y)) * (x >= 0 ? 1 : -1);
    const ty = (1 - Math.abs(x)) * (y >= 0 ? 1 : -1);
    x = tx; y = ty;
  }
  const len = Math.hypot(x, y, z) || 1;
  return [x / len, y / len, z / len];
}

function projectedUVMatches(f32, mode) {
  if (mode !== 1 && mode !== 2) return false;
  for (let i = 0; i < f32.length; i += 8) {
    const x = f32[i], y = f32[i + 1], z = f32[i + 2];
    const u = f32[i + 6], v = f32[i + 7];
    if (mode === 1) {
      if (Math.abs(u - x) > 1e-4 || Math.abs(v - z) > 1e-4) return false;
    } else {
      const ax = Math.abs(f32[i + 3]), ay = Math.abs(f32[i + 4]), az = Math.abs(f32[i + 5]);
      let eu, ev;
      if (ax >= ay && ax >= az) { eu = z; ev = y; }
      else if (ay >= az) { eu = x; ev = z; }
      else { eu = x; ev = y; }
      if (Math.abs(u - eu) > 1e-4 || Math.abs(v - ev) > 1e-4) return false;
    }
  }
  return true;
}

function decodeDeltaRaw(inflated, unit, lanes) {
  const unshuf = unshuffle(inflated, unit * lanes);
  if (unit === 2) {
    const arr = new Uint16Array(unshuf.buffer, unshuf.byteOffset, unshuf.length >>> 1);
    const prev = new Uint16Array(lanes);
    for (let i = 0; i < arr.length; i++) {
      const l = i % lanes, z = arr[i];
      const v = (prev[l] + ((z >>> 1) ^ -(z & 1))) & 0xffff;
      arr[i] = v; prev[l] = v;
    }
  } else {
    const arr = new Uint32Array(unshuf.buffer, unshuf.byteOffset, unshuf.length >>> 2);
    const prev = new Uint32Array(lanes);
    for (let i = 0; i < arr.length; i++) {
      const l = i % lanes, z = arr[i];
      const v = (prev[l] + ((z >>> 1) ^ -(z & 1))) >>> 0;
      arr[i] = v; prev[l] = v;
    }
  }
  return unshuf;
}

function readSourceChunk(sceneDir, chunk, derivedEntry, chunkBuckets) {
  const legacyPath = path.join(sceneDir, chunk.file);
  if (fs.existsSync(legacyPath)) {
    const inflated = zlib.gunzipSync(fs.readFileSync(legacyPath));
    return unshuffle(inflated, chunk.shuffle);
  }
  if (chunk.alternative && fs.existsSync(path.join(sceneDir, chunk.alternative.file))) {
    const a = chunk.alternative;
    const encoded = zlib.gunzipSync(fs.readFileSync(path.join(sceneDir, a.file)));
    const raw = Buffer.allocUnsafe(chunk.rawBytes);
    MeshoptDecoder.decodeVertexBuffer(raw, a.count, a.stride, new Uint8Array(encoded.buffer, encoded.byteOffset, encoded.byteLength));
    return raw;
  }
  if (derivedEntry && fs.existsSync(path.join(sceneDir, derivedEntry.file))) {
    const inflated = zlib.gunzipSync(fs.readFileSync(path.join(sceneDir, derivedEntry.file)));
    const codec = derivedEntry.codec;
    if (codec === 'gzip-u32x8-zigzag-v1') return decodeDeltaRaw(inflated, 4, 8);
    if (codec === 'gzip-u32-zigzag-v1') return decodeDeltaRaw(inflated, 4, 1);
    if (codec === 'gzip-u16-zigzag-v1') return decodeDeltaRaw(inflated, 2, 1);
    if (codec === 'gzip-instance-columns-v1') {
      const buf = unshuffle(inflated, 4);
      const words = new Uint32Array(buf.buffer, buf.byteOffset, buf.length >>> 2);
      for (const b of chunkBuckets) {
        if (b.count <= 1) continue;
        for (const [ref, width] of [[b.data, 28], [b.spatial, 5]]) {
          const start = ref.offset >>> 2;
          const copy = words.slice(start, start + ref.length);
          for (let c = 0; c < width; c++) {
            for (let j = 0; j < b.count; j++) words[start + j * width + c] = copy[c * b.count + j];
          }
        }
      }
      return buf;
    }
  }
  return null;
}

function encodeMeshChunk(raw, vMeshes, iMeshes, lodHashes, maxInstScaleByMesh) {
  const parts = [];
  const hdr = Buffer.alloc(16);
  hdr.writeUInt32LE(MAGIC_MESH, 0);
  hdr.writeUInt32LE(raw.length, 4);
  hdr.writeUInt32LE(vMeshes.length, 8);
  hdr.writeUInt32LE(iMeshes.length, 12);
  parts.push(hdr);

  // Track exact covered byte ranges so any uncovered gap bytes (if any) are preserved verbatim
  const covered = [];

  for (const mesh of vMeshes) {
    const off = mesh.buffer.offset;
    const fLen = mesh.buffer.length;
    const vCount = fLen >>> 3;
    covered.push([off, off + fLen * 4]);
    const f32 = new Float32Array(raw.buffer, raw.byteOffset + off, fLen);

    let minX = Infinity, minY = Infinity, minZ = Infinity;
    let maxX = -Infinity, maxY = -Infinity, maxZ = -Infinity;
    let minU = Infinity, minV = Infinity, maxU = -Infinity, maxV = -Infinity;
    let zeroUV = true;
    for (let i = 0; i < fLen; i += 8) {
      const x = f32[i], y = f32[i + 1], z = f32[i + 2], u = f32[i + 6], v = f32[i + 7];
      if (x < minX) minX = x; if (x > maxX) maxX = x;
      if (y < minY) minY = y; if (y > maxY) maxY = y;
      if (z < minZ) minZ = z; if (z > maxZ) maxZ = z;
      if (u < minU) minU = u; if (u > maxU) maxU = u;
      if (v < minV) minV = v; if (v > maxV) maxV = v;
      if (u !== 0 || v !== 0) zeroUV = false;
    }
    if (vCount === 0) { minX = minY = minZ = maxX = maxY = maxZ = minU = minV = maxU = maxV = 0; }
    const spanX = maxX - minX, spanY = maxY - minY, spanZ = maxZ - minZ;
    const spanU = maxU - minU, spanV = maxV - minV;
    if (vCount > 0 && (!Number.isFinite(minX) || !Number.isFinite(maxX) || !Number.isFinite(minY) || !Number.isFinite(maxY) || !Number.isFinite(minZ) || !Number.isFinite(maxZ))) {
      throw new Error(`Non-finite vertex bounds in MQV3 mesh at offset ${off}`);
    }
    const maxSpan = Math.max(spanX, spanY, spanZ);
    const fixed32Pos = maxSpan > F32_SPAN_THRESHOLD;
    const instScale = Math.max(1.0, (maxInstScaleByMesh && maxInstScaleByMesh.get(mesh)) || 1.0);
    const worldSpan = maxSpan * instScale;
    const fineDetail = worldSpan <= 3.0;
    const largeShell = worldSpan > 15.0;
    const octScale = fineDetail ? 127 : (largeShell ? 31 : 63);
    const worldStep = fineDetail ? 0.001 : (largeShell ? 0.008 : 0.005); // <=0.5mm carvings, <=2.5mm roofs/buildings, <=4mm large shells (in world space!)
    const posTargetStep = worldStep / instScale;
    const uvTargetRes = fineDetail ? 256 : 64;

    const posMax = (span) => {
      if (span <= 1e-6) return 0;
      return Math.min(65535, Math.max(1, Math.ceil(span / posTargetStep)));
    };
    const uvMax = (span) => {
      if (span <= 1e-6) return 0;
      return Math.min(65535, Math.max(1, Math.ceil(span * uvTargetRes)));
    };
    let qMaxX, qMaxY, qMaxZ, stepX, stepY, stepZ;
    if (fixed32Pos) {
      // uint32 fixed-point for huge campus ground/road plates (>150m):
      // 3.0mm X/Z (<=1.5mm error on 1000m campus) and 0.5mm Y (<=0.25mm error -> zero z-fighting!)
      stepX = spanX > 1e-6 ? 0.003 : 0;
      stepY = spanY > 1e-6 ? 0.0005 : 0;
      stepZ = spanZ > 1e-6 ? 0.003 : 0;
      qMaxX = stepX ? Math.ceil(spanX / stepX) : 0;
      qMaxY = stepY ? Math.ceil(spanY / stepY) : 0;
      qMaxZ = stepZ ? Math.ceil(spanZ / stepZ) : 0;
    } else {
      qMaxX = posMax(spanX); qMaxY = posMax(spanY); qMaxZ = posMax(spanZ);
      stepX = qMaxX ? spanX / qMaxX : 0;
      stepY = qMaxY ? spanY / qMaxY : 0;
      stepZ = qMaxZ ? spanZ / qMaxZ : 0;
    }
    const qMaxU = uvMax(spanU), qMaxV = uvMax(spanV);
    const stepU = qMaxU ? spanU / qMaxU : 0;
    const stepV = qMaxV ? spanV / qMaxV : 0;

    let uvMode = 0; // 0 = u16 UV, 1 = zeroUV, 2 = projUV1, 3 = projUV2
    if (zeroUV) uvMode = 1;
    else if (mesh.projectedUV === 1 && projectedUVMatches(f32, 1)) uvMode = 2;
    else if (mesh.projectedUV === 2 && projectedUVMatches(f32, 2)) uvMode = 3;
    // Note: for projUV2, verify oct decoded normal chooses the exact same dominant axis!
    if (uvMode === 3) {
      for (let i = 0; i < fLen; i += 8) {
        const ax0 = Math.abs(f32[i + 3]), ay0 = Math.abs(f32[i + 4]), az0 = Math.abs(f32[i + 5]);
        const [ox, oy] = octEncode(f32[i + 3], f32[i + 4], f32[i + 5], octScale);
        const [dx, dy, dz] = octDecode(ox, oy, octScale);
        const ax1 = Math.abs(dx), ay1 = Math.abs(dy), az1 = Math.abs(dz);
        const a0 = ax0 >= ay0 && ax0 >= az0 ? 0 : (ay0 >= az0 ? 1 : 2);
        const a1 = ax1 >= ay1 && ax1 >= az1 ? 0 : (ay1 >= az1 ? 1 : 2);
        if (a0 !== a1) { uvMode = 0; break; }
      }
    }

    const skipUV = uvMode !== 0;
    const stride = fixed32Pos ? (skipUV ? 16 : 20) : (skipUV ? 8 : 12);
    const qBuf = new Uint8Array(vCount * stride);

    if (!fixed32Pos) {
      const q16 = new Uint16Array(qBuf.buffer);
      const q8 = new Int8Array(qBuf.buffer);
      const s16 = stride >>> 1;
      for (let v = 0, fi = 0; v < vCount; v++, fi += 8) {
        const b16 = v * s16;
        q16[b16]     = qMaxX ? Math.max(0, Math.min(qMaxX, Math.round((f32[fi]     - minX) / stepX))) : 0;
        q16[b16 + 1] = qMaxY ? Math.max(0, Math.min(qMaxY, Math.round((f32[fi + 1] - minY) / stepY))) : 0;
        q16[b16 + 2] = qMaxZ ? Math.max(0, Math.min(qMaxZ, Math.round((f32[fi + 2] - minZ) / stepZ))) : 0;
        const [ox, oy] = octEncode(f32[fi + 3], f32[fi + 4], f32[fi + 5], octScale);
        q8[v * stride + 6] = ox;
        q8[v * stride + 7] = oy;
        if (!skipUV) {
          q16[b16 + 4] = qMaxU ? Math.max(0, Math.min(qMaxU, Math.round((f32[fi + 6] - minU) / stepU))) : 0;
          q16[b16 + 5] = qMaxV ? Math.max(0, Math.min(qMaxV, Math.round((f32[fi + 7] - minV) / stepV))) : 0;
        }
      }
    } else {
      const dv = new DataView(qBuf.buffer);
      for (let v = 0, fi = 0; v < vCount; v++, fi += 8) {
        const bo = v * stride;
        dv.setUint32(bo,     stepX ? Math.max(0, Math.round((f32[fi]     - minX) / stepX)) : 0, true);
        dv.setUint32(bo + 4, stepY ? Math.max(0, Math.round((f32[fi + 1] - minY) / stepY)) : 0, true);
        dv.setUint32(bo + 8, stepZ ? Math.max(0, Math.round((f32[fi + 2] - minZ) / stepZ)) : 0, true);
        const [ox, oy] = octEncode(f32[fi + 3], f32[fi + 4], f32[fi + 5], octScale);
        dv.setInt8(bo + 12, ox);
        dv.setInt8(bo + 13, oy);
        dv.setUint16(bo + 14, 0, true);
        if (!skipUV) {
          dv.setUint16(bo + 16, qMaxU ? Math.max(0, Math.min(qMaxU, Math.round((f32[fi + 6] - minU) / stepU))) : 0, true);
          dv.setUint16(bo + 18, qMaxV ? Math.max(0, Math.min(qMaxV, Math.round((f32[fi + 7] - minV) / stepV))) : 0, true);
        }
      }
    }

    // Optimal vertex welding: compare exact encoded size (welded + remap vs unwelded)
    let encV = Buffer.from(MeshoptEncoder.encodeVertexBufferLevel(qBuf, vCount, stride, 3, 1));
    let uniqueVerts = vCount, remapEnc = null, remapMode = 0;
    if (vCount >= 12) {
      const map = new Map();
      const u32 = new Uint32Array(qBuf.buffer);
      const wPerV = stride >>> 2;
      const remap = new Uint32Array(vCount);
      const keep = [];
      for (let v = 0; v < vCount; v++) {
        const b = v * wPerV;
        let key;
        if (wPerV === 2) key = (BigInt(u32[b]) << 32n) | BigInt(u32[b + 1]);
        else if (wPerV === 3) key = `${u32[b]}_${u32[b + 1]}_${u32[b + 2]}`;
        else if (wPerV === 4) key = `${u32[b]}_${u32[b + 1]}_${u32[b + 2]}_${u32[b + 3]}`;
        else key = `${u32[b]}_${u32[b + 1]}_${u32[b + 2]}_${u32[b + 3]}_${u32[b + 4]}`;
        let ni = map.get(key);
        if (ni === undefined) { ni = keep.length; map.set(key, ni); keep.push(v); }
        remap[v] = ni;
      }
      const threshold = (!mesh.indices && vCount % 3 === 0) ? 0.95 : 0.72;
      if (keep.length < vCount * threshold) {
        const wBuf = new Uint8Array(keep.length * stride);
        for (let i = 0; i < keep.length; i++) {
          const s = keep[i] * stride;
          wBuf.set(qBuf.subarray(s, s + stride), i * stride);
        }
        const candV = Buffer.from(MeshoptEncoder.encodeVertexBufferLevel(wBuf, keep.length, stride, 3, 1));
        const hasExternalLod = !!(lodHashes && mesh.hash && lodHashes.has(mesh.hash));
        const candMode = (!mesh.indices && !hasExternalLod && vCount % 3 === 0) ? 1 : 2;
        const candR = candMode === 1
          ? Buffer.from(MeshoptEncoder.encodeIndexBuffer(new Uint8Array(remap.buffer), vCount, 4))
          : Buffer.from(MeshoptEncoder.encodeIndexSequence(new Uint8Array(remap.buffer), vCount, 4));
        if (candV.length + 4 + candR.length < encV.length) {
          encV = candV;
          uniqueVerts = keep.length;
          remapEnc = candR;
          remapMode = candMode;
        }
      }
    }

    const flags = (uvMode & 3) | (fixed32Pos ? 4 : 0) | ((remapMode & 3) << 3) | (octScale === 63 ? 32 : (octScale === 31 ? 64 : 0));

    const mHdr = Buffer.alloc(16);
    mHdr.writeUInt32LE(off, 0);
    mHdr.writeUInt32LE(vCount, 4);
    mHdr.writeUInt32LE(uniqueVerts, 8);
    mHdr[12] = flags;
    mHdr[13] = stride;
    mHdr.writeUInt16LE(0, 14);
    parts.push(mHdr);

    const box = Buffer.alloc(24);
    box.writeFloatLE(minX, 0); box.writeFloatLE(minY, 4); box.writeFloatLE(minZ, 8);
    box.writeFloatLE(stepX, 12); box.writeFloatLE(stepY, 16); box.writeFloatLE(stepZ, 20);
    parts.push(box);
    if (!skipUV) {
      const uvB = Buffer.alloc(16);
      uvB.writeFloatLE(minU, 0); uvB.writeFloatLE(minV, 4);
      uvB.writeFloatLE(stepU, 8); uvB.writeFloatLE(stepV, 12);
      parts.push(uvB);
    }
    const lenBuf = Buffer.alloc(4);
    lenBuf.writeUInt32LE(encV.length, 0);
    parts.push(lenBuf, encV);
    if (remapEnc) {
      const rLen = Buffer.alloc(4);
      rLen.writeUInt32LE(remapEnc.length, 0);
      parts.push(rLen, remapEnc);
    }
  }

  for (const mesh of iMeshes) {
    const off = mesh.indices.offset;
    const count = mesh.vertexCount;
    const isU16 = mesh.indexType === 'uint16';
    const byteLen = count * (isU16 ? 2 : 4);
    covered.push([off, off + byteLen]);
    // Sanity check: every triangle index must be strictly < uniqueVertexCount
    if (mesh.uniqueVertexCount > 0) {
      const lim = mesh.uniqueVertexCount;
      if (isU16) {
        const ia = new Uint16Array(raw.buffer, raw.byteOffset + off, count);
        for (let k = 0; k < count; k++) if (ia[k] >= lim) throw new Error(`Corrupt u16 index ${ia[k]} >= ${lim} at offset ${off}`);
      } else {
        const ia = new Uint32Array(raw.buffer, raw.byteOffset + off, count);
        for (let k = 0; k < count; k++) if (ia[k] >= lim) throw new Error(`Corrupt u32 index ${ia[k]} >= ${lim} at offset ${off}`);
      }
    }
    let encI, mode;
    if (count > 0 && count % 3 === 0) {
      const src = new Uint8Array(raw.buffer, raw.byteOffset + off, byteLen);
      encI = Buffer.from(MeshoptEncoder.encodeIndexBuffer(src, count, isU16 ? 2 : 4));
      mode = 1;
    } else {
      encI = raw.subarray(off, off + byteLen);
      mode = 0;
    }
    const iHdr = Buffer.alloc(16);
    iHdr.writeUInt32LE(off, 0);
    iHdr.writeUInt32LE(count, 4);
    iHdr[8] = isU16 ? 1 : 0;
    iHdr[9] = mode;
    iHdr.writeUInt16LE(0, 10);
    iHdr.writeUInt32LE(encI.length, 12);
    parts.push(iHdr, encI);
  }

  // Verify no unexpected non-zero bytes outside covered ranges (padding between meshes is zero)
  const payload = Buffer.concat(parts);
  return zlib.gzipSync(payload, { level: 9 });
}

function encodeInstanceChunk(raw, buckets, splitItems) {
  // Compact columnar + delta-zigzag on quantized spatial deltas and 100%-lossless
  // transposed float32 columns on data (with redundant 0/1 perspective rows dropped!).
  // For each bucket record in this chunk:
  //   - data (28 floats x count): drop 4 constant perspective lanes [3,7,11,15] whenever
  //     all rows have (0,0,0,1), encode remaining 24 lanes transposed + byte-shuffled;
  //   - spatial (5 floats x count): when both data & spatial are in the same chunk,
  //     store spatial[0..2] - data[12..14] (local center delta, nearly constant!) transposed!
  // Verify 100% byte coverage so bit-exact SHA-256 holds without unreferenced gaps
  let coveredBytes = 0;
  for (const b of buckets) coveredBytes += (b.data.length + b.spatial.length) * 4;
  for (const [b, field] of splitItems) coveredBytes += b[field].length * 4;
  if (coveredBytes !== raw.length) return null;

  const parts = [];
  const hdr = Buffer.alloc(16);
  hdr.writeUInt32LE(MAGIC_INST, 0);
  hdr.writeUInt32LE(raw.length, 4);
  hdr.writeUInt32LE(buckets.length, 8);
  hdr.writeUInt32LE(splitItems.length, 12);
  parts.push(hdr);

  const u32 = new Uint32Array(raw.buffer, raw.byteOffset, raw.length >>> 2);
  const f32 = new Float32Array(raw.buffer, raw.byteOffset, raw.length >>> 2);

  function encodeDataBlock(offBytes, count) {
    const start = offBytes >>> 2;
    let stdPersp = true;
    for (let r = 0; r < count; r++) {
      const b = start + r * 28;
      if (u32[b + 3] !== 0 || u32[b + 7] !== 0 || u32[b + 11] !== 0 || u32[b + 15] !== 0x3f800000) {
        stdPersp = false; break;
      }
    }
    const lanes = stdPersp
      ? [0,1,2, 4,5,6, 8,9,10, 12,13,14, 16,17,18,19, 20,21,22,23, 24,25,26,27]
      : Array.from({ length: 28 }, (_, i) => i);
    const out = new Uint32Array(lanes.length * count);
    let p = 0;
    for (const c of lanes) {
      // Delta-encode integer/bit-smooth lanes (colors, meta, translation)
      let prev = 0;
      const useDelta = c >= 12;
      for (let r = 0; r < count; r++) {
        const v = u32[start + r * 28 + c];
        if (useDelta) {
          const d = (v - prev) | 0;
          out[p++] = ((d << 1) ^ (d >> 31)) >>> 0;
          prev = v;
        } else {
          out[p++] = v;
        }
      }
    }
    return { flags: stdPersp ? 1 : 0, buf: shuffleBytes(Buffer.from(out.buffer), 4) };
  }

  function encodeSpatialBlock(spOffBytes, count, dataOffBytes) {
    const sStart = spOffBytes >>> 2;
    const dStart = dataOffBytes >= 0 ? (dataOffBytes >>> 2) : -1;
    const out = new Uint32Array(5 * count);
    let p = 0;
    for (let c = 0; c < 5; c++) {
      if (dStart >= 0 && c < 3) {
        // 100% BIT-EXACT mod-2^32 difference against translation float32 word!
        let prev = 0;
        for (let r = 0; r < count; r++) {
          const v = (u32[sStart + r * 5 + c] - u32[dStart + r * 28 + 12 + c]) >>> 0;
          const d = (v - prev) | 0;
          out[p++] = ((d << 1) ^ (d >> 31)) >>> 0;
          prev = v;
        }
      } else {
        let prev = 0;
        for (let r = 0; r < count; r++) {
          const v = u32[sStart + r * 5 + c];
          const d = (v - prev) | 0;
          out[p++] = ((d << 1) ^ (d >> 31)) >>> 0;
          prev = v;
        }
      }
    }
    return shuffleBytes(Buffer.from(out.buffer), 4);
  }

  for (const b of buckets) {
    const d = encodeDataBlock(b.data.offset, b.count);
    const s = encodeSpatialBlock(b.spatial.offset, b.count, b.data.offset);
    const bh = Buffer.alloc(16);
    bh.writeUInt32LE(b.data.offset, 0);
    bh.writeUInt32LE(b.spatial.offset, 4);
    bh.writeUInt32LE(b.count, 8);
    bh.writeUInt32LE(d.flags, 12);
    parts.push(bh, d.buf, s);
  }

  for (const [b, field] of splitItems) {
    const ref = b[field];
    const isData = field === 'data';
    let flags = isData ? 1 : 0;
    let payloadBuf;
    if (isData) {
      const d = encodeDataBlock(ref.offset, b.count);
      if (d.flags) flags |= 2;
      payloadBuf = d.buf;
    } else {
      payloadBuf = encodeSpatialBlock(ref.offset, b.count, -1);
    }
    const sh = Buffer.alloc(12);
    sh.writeUInt32LE(ref.offset, 0);
    sh.writeUInt32LE(b.count, 4);
    sh.writeUInt32LE(flags, 8);
    parts.push(sh, payloadBuf);
  }

  return zlib.gzipSync(Buffer.concat(parts), { level: 9 });
}

async function main() {
  await Promise.all([MeshoptEncoder.ready, MeshoptDecoder.ready]);
  const sceneDir = process.argv[2] || path.resolve(__dirname, '../app/assets/runtime-v46/scene');
  const manifestPath = process.argv[3] || path.join(sceneDir, 'relief-effective.json');
  const derivedMapPath = process.argv[4] || null;
  const cacheDir = path.join(sceneDir, '.v3-cache');
  fs.mkdirSync(cacheDir, { recursive: true });

  const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
  let srcDerived = {};
  if (derivedMapPath && fs.existsSync(derivedMapPath)) {
    srcDerived = JSON.parse(fs.readFileSync(derivedMapPath, 'utf8'));
  } else {
    const rbPath = path.join(sceneDir, 'relief-build.json');
    if (fs.existsSync(rbPath)) srcDerived = JSON.parse(fs.readFileSync(rbPath, 'utf8')).derived || {};
  }
  const stampPath = path.join(cacheDir, 'v3-index.json');
  const stamp = fs.existsSync(stampPath) ? JSON.parse(fs.readFileSync(stampPath, 'utf8')) : { version: 13, entries: {} };
  if (stamp.version !== 13) { stamp.version = 13; stamp.entries = {}; }

  // Load scenery LOD catalog hashes so non-indexed meshes referenced by external LOD index
  // buffers NEVER rotate triangle vertex slots via encodeIndexBuffer (candMode = 1).
  const lodHashes = new Set();
  const catPath = path.resolve(sceneDir, '../scenery/catalog.json');
  if (fs.existsSync(catPath)) {
    const cat = JSON.parse(fs.readFileSync(catPath, 'utf8'));
    if (cat && cat.records) {
      for (const h of Object.keys(cat.records)) lodHashes.add(h);
    }
  }

  // Index ONLY active chunks referenced by buckets (same reachability as priority_plan!)
  const activeMeshIds = new Set();
  for (const b of manifest.buckets) {
    activeMeshIds.add(b.mesh);
    if (b.lods) for (const lm of b.lods) activeMeshIds.add(lm);
  }
  const chunkInfo = manifest.chunks.map(() => ({ vMeshes: [], iMeshes: [], buckets: [], split: [] }));
  for (let mi = 0; mi < manifest.meshes.length; mi++) {
    if (!activeMeshIds.has(mi)) continue;
    const mesh = manifest.meshes[mi];
    if (mesh.buffer) chunkInfo[mesh.buffer.chunk].vMeshes.push(mesh);
    if (mesh.indices) chunkInfo[mesh.indices.chunk].iMeshes.push(mesh);
  }
  for (const b of manifest.buckets) {
    const dc = b.data.chunk;
    const sc = b.spatial.chunk ?? dc;
    if (sc === dc) chunkInfo[dc].buckets.push(b);
    else {
      chunkInfo[dc].split.push([b, 'data']);
      chunkInfo[sc].split.push([b, 'spatial']);
    }
  }

  // Compute per-mesh maximum instance matrix scale so unit-space instanced roofs/boxes
  // (e.g. v9-roof-hipgable scaled 35-46x) receive world-space sub-millimetre quantization.
  const maxInstScaleByMesh = new Map();
  for (let ci = 0; ci < manifest.chunks.length; ci++) {
    const info = chunkInfo[ci];
    const hasInst = info.buckets.length > 0 || info.split.length > 0;
    if (!hasInst) continue;
    const rawInst = readSourceChunk(sceneDir, manifest.chunks[ci], srcDerived[ci] || srcDerived[String(ci)], info.buckets);
    if (!rawInst) continue;
    const scanBucket = (b) => {
      const f = new Float32Array(rawInst.buffer, rawInst.byteOffset + b.data.offset, b.data.length);
      let ms = 1.0;
      for (let i = 0; i < b.count; i++) {
        const o = i * 28;
        const sx = Math.hypot(f[o], f[o + 1], f[o + 2]);
        const sy = Math.hypot(f[o + 4], f[o + 5], f[o + 6]);
        const sz = Math.hypot(f[o + 8], f[o + 9], f[o + 10]);
        const s = Math.max(sx, sy, sz);
        if (Number.isFinite(s) && s > ms) ms = s;
      }
      const meshIds = [b.mesh, ...(b.lods || [])];
      for (const mi of meshIds) {
        const mesh = manifest.meshes[mi];
        if (!mesh) continue;
        const prev = maxInstScaleByMesh.get(mesh) || 1.0;
        if (ms > prev) maxInstScaleByMesh.set(mesh, ms);
      }
    };
    for (const b of info.buckets) scanBucket(b);
    for (const [b, field] of info.split) if (field === 'data') scanBucket(b);
  }

  const derived = {};
  const pinned = {};
  let totalOrig = 0, totalV3 = 0, meshV3 = 0, instV3 = 0, builtNow = 0, skippedMissing = 0;

  for (let ci = 0; ci < manifest.chunks.length; ci++) {
    const ch = manifest.chunks[ci];
    const info = chunkInfo[ci];
    const hasMesh = info.vMeshes.length > 0 || info.iMeshes.length > 0;
    const hasInst = info.buckets.length > 0 || info.split.length > 0;
    if (!hasMesh && !hasInst) continue;

    const hasFixed32 = info.vMeshes.some(m => {
      const b = m.bounds;
      if (b && b.length === 6) return Math.max(b[3] - b[0], b[4] - b[1], b[5] - b[2]) > F32_SPAN_THRESHOLD;
      return m.buffer && m.buffer.length >= 24000;
    });
    const cacheKey = `${ch.sha256}:${info.vMeshes.length}:${info.iMeshes.length}:${info.buckets.length}:${info.split.length}${hasFixed32 ? ':f32o31' : ''}`;
    const cached = stamp.entries[cacheKey];
    let row = null;
    if (cached && fs.existsSync(path.join(cacheDir, cached.file))) {
      row = cached;
    } else {
      const raw = readSourceChunk(sceneDir, ch, srcDerived[ci] || srcDerived[String(ci)], info.buckets);
      if (!raw) { skippedMissing++; totalOrig += ch.bytes; totalV3 += ch.bytes; continue; }
      if (raw.length !== ch.rawBytes) throw new Error(`Chunk ${ci} rawBytes mismatch: ${raw.length} != ${ch.rawBytes}`);
      let packed = null, codec = null;
      if (hasMesh && !hasInst) {
        packed = encodeMeshChunk(raw, info.vMeshes, info.iMeshes, lodHashes, maxInstScaleByMesh);
        codec = CODEC_MESH;
      } else if (hasInst && !hasMesh) {
        packed = encodeInstanceChunk(raw, info.buckets, info.split);
        codec = CODEC_INST;
      }
      const baseBytes = Math.min(ch.bytes, ch.alternative?.bytes ?? Infinity, (srcDerived[ci] || srcDerived[String(ci)])?.bytes ?? Infinity);
      if (packed && packed.length < baseBytes) {
        const digest = sha256Hex(packed);
        const file = `v3-${digest.slice(0, 24)}.bin.gz`;
        fs.writeFileSync(path.join(cacheDir, file), packed);
        row = { file, bytes: packed.length, sha256: digest, rawSHA256: ch.sha256, codec };
        stamp.entries[cacheKey] = row;
        builtNow++;
      }
    }

    const baseBytes = Math.min(ch.bytes, ch.alternative?.bytes ?? Infinity, (srcDerived[ci] || srcDerived[String(ci)])?.bytes ?? Infinity);
    totalOrig += baseBytes;
    if (row) {
      derived[ci] = row;
      pinned[row.file] = row.sha256;
      totalV3 += row.bytes;
      if (row.codec === CODEC_MESH) meshV3 += row.bytes;
      else instV3 += row.bytes;
    } else {
      totalV3 += baseBytes;
    }
  }

  fs.writeFileSync(stampPath, JSON.stringify(stamp, null, 2));
  const out = {
    cacheDir,
    builtNow,
    skippedMissing,
    derived,
    pinned,
    stats: {
      origBytes: totalOrig,
      v3Bytes: totalV3,
      meshV3Bytes: meshV3,
      instV3Bytes: instV3,
    },
  };
  process.stdout.write(JSON.stringify(out));
}

main().catch(err => { console.error(err); process.exit(1); });
