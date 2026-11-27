'use strict';

const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const zlib = require('node:zlib');

const codec = 'gzip-instance-columns-v1';
const digest = bytes => crypto.createHash('sha256').update(bytes).digest('hex');

function shuffle4(source, encode) {
  const result = Buffer.allocUnsafe(source.length);
  const wordCount = source.length / 4;
  for (let lane = 0; lane < 4; lane++) {
    for (let word = 0; word < wordCount; word++) {
      const row = 4 * word + lane;
      const column = lane * wordCount + word;
      if (encode) result[column] = source[row];
      else result[row] = source[column];
    }
  }
  return result;
}

function reorder(raw, spans, encode) {
  const words = new Uint32Array(raw.buffer, raw.byteOffset, raw.length / 4);
  // Copy untouched words too. Gaps can contain padding with opaque bit patterns.
  const result = Uint32Array.from(words);
  let previousEnd = 0;
  for (const { offset, length, width } of spans) {
    const start = offset / 4;
    const rows = length / width;
    assert(Number.isSafeInteger(start) && Number.isSafeInteger(rows) && rows >= 0);
    assert(start >= previousEnd && start + length <= words.length);
    for (let field = 0; field < width; field++) {
      for (let record = 0; record < rows; record++) {
        const column = start + field * rows + record;
        const row = start + record * width + field;
        if (encode) result[column] = words[row];
        else result[row] = words[column];
      }
    }
    previousEnd = start + length;
  }
  return Buffer.from(result.buffer);
}

function build(scene, manifest) {
  const groups = new Map();
  const splitChunks = new Set();
  const pinned = {};
  const derived = {};
  for (const bucket of manifest.buckets) {
    if (bucket.data.chunk !== bucket.spatial.chunk) {
      splitChunks.add(bucket.data.chunk);
      splitChunks.add(bucket.spatial.chunk);
      continue;
    }
    for (const [ref, width] of [[bucket.data, 28], [bucket.spatial, 5]]) {
      if (!ref.length) continue;
      if (!groups.has(ref.chunk)) groups.set(ref.chunk, []);
      groups.get(ref.chunk).push({ offset: ref.offset, length: ref.length, width });
    }
  }

  for (const [index, spans] of groups) {
    const chunk = manifest.chunks[index];
    if (splitChunks.has(index) || chunk.kind !== 'instances' || chunk.shuffle !== 4 ||
        chunk.rawBytes <= 0 || chunk.rawBytes % 4 || chunk.rawBytes > 64 * 1024 * 1024) continue;
    spans.sort((a, b) => a.offset - b.offset);
    // Keep the original codec whenever two producer records refer to the same words.
    if (spans.some((span, i) => i > 0 && span.offset < spans[i - 1].offset + spans[i - 1].length * 4)) continue;

    const original = fs.readFileSync(path.join(scene, chunk.file));
    assert.equal(original.length, chunk.bytes);
    const inflated = zlib.gunzipSync(original);
    assert.equal(inflated.length, chunk.rawBytes);
    const raw = shuffle4(inflated, false);
    assert.equal(digest(raw), chunk.sha256);

    const candidate = zlib.gzipSync(shuffle4(reorder(raw, spans, true), true), { level: 6 });
    if (candidate.length > chunk.bytes * 0.95) continue;
    assert(reorder(shuffle4(zlib.gunzipSync(candidate), false), spans, false).equals(raw));
    const sha = digest(candidate);
    const file = 'startup-columns-' + sha.slice(0, 24) + '.bin.gz';
    fs.writeFileSync(path.join(scene, file), candidate);
    pinned[file] = sha;
    derived[index] = { codec, file, bytes: candidate.length, sha256: sha, rawSHA256: chunk.sha256 };
  }
  return { pinned, derived };
}

module.exports = { build, reorder, shuffle4 };
if (require.main === module) {
  const scene = process.argv[2];
  const manifest = JSON.parse(fs.readFileSync(path.join(scene, 'relief-effective.json')));
  const compacted = process.argv.includes('--compact') ? require('./compact-instance-spans.cjs').compact(scene,manifest,shuffle4) : null;
  const columns = build(scene,manifest);
  if (compacted) {
    Object.assign(columns.pinned,compacted.pinned);
    columns.compacted = compacted.changes;
    columns.offsets = compacted.offsets;
  }
  process.stdout.write(JSON.stringify(columns));
}
