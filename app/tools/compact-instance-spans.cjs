'use strict';
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const zlib = require('node:zlib');

const hash = bytes => crypto.createHash('sha256').update(bytes).digest('hex');
const minimumSaving = 64 * 1024;

// Compile-time only. Collect every chunk reference, including fields added by
// later bakers. Only the two known bucket views can authorize compaction.
function owners(manifest) {
  const known = new Set();
  const refs = manifest.chunks.map(() => []);
  const keep = new Set(manifest.codecProvenance?.selectedIndices || []);
  for (const [index, bucket] of manifest.buckets.entries()) {
    for (const [field, width] of [['data', 28], ['spatial', 5]]) {
      const ref = bucket[field];
      if (!ref) continue;
      const slot = field === 'spatial' ? ref.chunk ?? bucket.data.chunk : ref.chunk;
      assert(Number.isSafeInteger(slot) && slot >= 0 && slot < refs.length);
      known.add(ref);
      refs[slot].push({index, field, width, ref, count:bucket.count,
        offset:ref.offset, expectedHash:bucket[field+'Hash']});
    }
  }
  function visit(node) {
    if (!node || typeof node !== 'object') return;
    if (Object.hasOwn(node,'chunk') && !known.has(node)) {
      const slot = node.chunk;
      assert(Number.isSafeInteger(slot) && slot >= 0 && slot < refs.length);
      keep.add(slot);
    }
    for (const value of Object.values(node)) visit(value);
  }
  visit(manifest);
  return { refs, keep };
}

function mergedRanges(rows, size) {
  const spans = [];
  for (const { ref, width, count } of rows) {
    const lo = ref.offset, hi = lo + ref.length * 4;
    assert(Number.isSafeInteger(lo) && lo % 4 === 0 && lo >= 0);
    assert(Number.isSafeInteger(ref.length) && ref.length === width * count && hi >= lo && hi <= size);
    if (lo !== hi) spans.push([lo, hi]);
  }
  spans.sort((a,b) => a[0]-b[0] || a[1]-b[1]);
  const ranges = [];
  for (const [lo,hi] of spans) {
    const last = ranges.at(-1);
    if (last && lo <= last[1]) last[1] = Math.max(last[1],hi);
    else ranges.push([lo,hi,0]);
  }
  let total = 0;
  for (const range of ranges) {
    range[2] = total;
    total += range[1] - range[0];
  }
  return { ranges, total };
}

function remap(offset,ranges) {
  // The same mapping also gives zero-size views a valid aligned position.
  let lo = 0, hi = ranges.length;
  while (lo < hi) {
    const mid = (lo + hi) >>> 1;
    if (ranges[mid][0] <= offset) lo = mid + 1;
    else hi = mid;
  }
  if (!lo) return 0;
  const [start,end,dst] = ranges[lo-1];
  return dst + Math.min(offset,end) - start;
}

function storeArtifact(scene,name,contents) {
  const target = path.join(scene,name);
  if (fs.existsSync(target)) {
    assert(fs.readFileSync(target).equals(contents),'Existing content-addressed artifact differs: '+name);
    return;
  }
  const temp = target+'.'+crypto.randomUUID()+'.tmp';
  try {
    fs.writeFileSync(temp,contents,{flag:'wx'});
    fs.renameSync(temp,target);
  } finally {
    fs.rmSync(temp,{force:true});
  }
}

function compact(scene,manifest,shuffle4) {
  const {refs,keep} = owners(manifest);
  const pinned = {}, changes = [], offsets = [];
  for (const [index, old] of manifest.chunks.entries()) {
    if (old.kind !== 'instances' || keep.has(index) || old.alternative || ![0,4].includes(old.shuffle || 0)) continue;
    const {ranges,total} = mergedRanges(refs[index],old.rawBytes);
    const size = total || 32;
    if (old.rawBytes-size < minimumSaving) continue;
    const before = fs.readFileSync(path.join(scene,old.file));
    assert.equal(before.length,old.bytes);
    const inflated = zlib.gunzipSync(before);
    const raw = old.shuffle === 4 ? shuffle4(inflated,false) : inflated;
    assert.equal(raw.length,old.rawBytes);assert.equal(hash(raw),old.sha256);
    const next = Buffer.alloc(size);
    for (const [lo,hi,dst] of ranges) raw.copy(next,dst,lo,hi);
    for (const {index:bucket,field,ref,offset:sourceOffset,expectedHash} of refs[index]) {
      const offset = remap(sourceOffset,ranges), bytes = ref.length * 4;
      const original = raw.subarray(sourceOffset,sourceOffset+bytes);
      assert(original.equals(next.subarray(offset,offset+bytes)));
      if (expectedHash !== undefined) assert.equal(hash(original),expectedHash);
      if (offset !== sourceOffset) offsets.push([bucket,field,offset]);
      ref.offset = offset;
    }
    const shuffle = total ? old.shuffle || 0 : 0, sha256 = hash(next);
    // Bare unused indices share the existing zero page, including its classic
    // filename. HTTP packet entries still use their original chunk index.
    const zero = !total && manifest.chunks.find(c => !c.alternative && !c.shuffle && c.rawBytes===size && c.sha256===sha256);
    const encoded = zero ? fs.readFileSync(path.join(scene,zero.file)) : zlib.gzipSync(shuffle===4 ? shuffle4(next,true) : next,{level:6});
    const digest = hash(encoded), key = digest.slice(0,24), file='chunk-'+key+'.bin.gz', fallback='chunk-'+key+'.js';
    const classic = Buffer.from('YY.SceneCache46.receive("'+key+'","'+encoded.toString('base64')+'");');
    if (zero) {
      assert.equal(zero.file,file);assert(zlib.gunzipSync(encoded).equals(next));
      assert(fs.readFileSync(path.join(scene,fallback)).equals(classic));
    } else {
      storeArtifact(scene,file,encoded);
      storeArtifact(scene,fallback,classic);
    }
    const chunk = {...old,key,file,fallback,bytes:encoded.length,rawBytes:size,sha256,shuffle};
    pinned[file] = digest;pinned[fallback] = hash(classic);
    manifest.chunks[index] = chunk;changes.push([index,chunk]);
  }
  return {pinned,changes,offsets};
}
module.exports = {compact};
