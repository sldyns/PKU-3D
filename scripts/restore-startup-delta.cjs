'use strict';
const fs = require('node:fs');
const path = require('node:path');
const {createHash, randomUUID} = require('node:crypto');
const {gzipSync, gunzipSync} = require('node:zlib');
const {codecFor, encodeRaw, decodeRaw, shuffle} = require('./build-startup-codec.cjs');

const hash = bytes => createHash('sha256').update(bytes).digest('hex');

function restoreMissing(scene, approvalFile) {
  if (!fs.existsSync(approvalFile)) return 0;
  const approval = JSON.parse(fs.readFileSync(approvalFile));
  const manifestBytes = fs.readFileSync(path.join(scene, 'manifest.json'));
  const manifest = JSON.parse(manifestBytes);
  if (approval.sourceHash !== manifest.sourceHash || approval.parentManifestSHA256 !== hash(manifestBytes)) return 0;
  const encoder = fs.readFileSync(require.resolve('./build-startup-codec.cjs'));
  if (approval.schema !== 1 || approval.encoderSHA256 !== hash(encoder)) {
    throw Error('Startup delta approval does not match the encoder');
  }
  let restored = 0;
  for (const row of approval.chunks) {
    if (!/^[a-f0-9]{64}$/.test(row.sha256) || row.file !== 'startup-delta-' + row.sha256.slice(0, 24) + '.bin.gz') {
      throw Error('Invalid approved startup delta name');
    }
    const output = path.join(scene, row.file);
    if (fs.existsSync(output)) continue;
    const chunk = manifest.chunks[row.index];
    if (!chunk || !/^chunk-[a-f0-9]{24}\.bin\.gz$/.test(chunk.file) || chunk.file !== row.sourceFile ||
        chunk.sha256 !== row.rawSHA256 || chunk.rawBytes > 64 * 1024 ** 2 || codecFor(chunk) !== row.codec) {
      throw Error('Startup delta source differs from its approval');
    }
    const source = fs.readFileSync(path.join(scene, chunk.file));
    if (hash(source) !== row.sourceSHA256) throw Error('Startup delta source checksum mismatch');
    const inflated = gunzipSync(source, {maxOutputLength: chunk.rawBytes});
    const raw = chunk.shuffle ? shuffle(inflated, chunk.shuffle, true) : inflated;
    if (raw.length !== chunk.rawBytes || hash(raw) !== chunk.sha256) throw Error('Startup delta raw bytes mismatch');
    const planes = encodeRaw(raw, row.codec);
    if (!Buffer.from(decodeRaw(planes, row.codec)).equals(raw)) throw Error('Startup delta round trip failed');
    const packed = gzipSync(planes, {level: 9});
    if (packed.length !== row.bytes || hash(packed) !== row.sha256) throw Error('Regenerated startup delta differs from its approval');
    const temporary = output + '.' + randomUUID() + '.tmp';
    try {
      fs.writeFileSync(temporary, packed, {flag: 'wx'});
      fs.renameSync(temporary, output);
    } finally {
      fs.rmSync(temporary, {force: true});
    }
    restored++;
  }
  return restored;
}

module.exports = {restoreMissing};
if (require.main === module) {
  const [scene, approval] = process.argv.slice(2);
  if (!scene || !approval) throw Error('Pass the scene directory and startup codec approval path');
  console.log('Restored approved startup deltas:', restoreMissing(scene, approval));
}
