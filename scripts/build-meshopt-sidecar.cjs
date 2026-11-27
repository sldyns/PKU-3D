'use strict';
// Emit the approval sidecar consumed by import-scene-codec.py. Run offline with
// the official encoder from meshoptimizer 9e1f07b159d3cb777f1c67ed31fc11fd117986f4.
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const zlib = require('node:zlib');
const assert = require('node:assert/strict');
const { parseArgs } = require('node:util');

const pins = {
  encoder: '22c128be3e22b187e2d2661882fc62f51e995f409c0fe14c9f6358cfbaff1611',
  decoder: '10b313edaa0e322b0c1b46443f6c8b186b42139fe1eca189d50c09511d0ebedc',
  license: 'f03037ca7bad1e3eb7f4a63fa6084a8baabd5ba30d3c239a9a7f35705d873e26',
};
const digest = data => crypto.createHash('sha256').update(data).digest('hex');

function readPinned(file, expected) {
  const data = fs.readFileSync(file);
  assert.equal(digest(data), expected, 'Unexpected tool or license bytes: ' + file);
  return data;
}

function decompress(original, chunk) {
  const arranged = zlib.gunzipSync(original, { maxOutputLength: chunk.rawBytes });
  assert.equal(arranged.length, chunk.rawBytes);
  if (!chunk.shuffle) return arranged;
  assert([2, 4, 32].includes(chunk.shuffle));
  const raw = Buffer.allocUnsafe(arranged.length);
  let at = 0;
  for (let lane = 0; lane < chunk.shuffle; lane++) {
    for (let i = lane; i < raw.length; i += chunk.shuffle) raw[i] = arranged[at++];
  }
  return raw;
}

async function main() {
  const { values } = parseArgs({ options: Object.fromEntries(
    ['scene', 'encoder', 'decoder', 'license', 'out', 'parent-sha256'].map(k => [k, { type: 'string' }])
  ) });
  for (const k of ['scene', 'encoder', 'decoder', 'license', 'out']) assert(values[k], 'Missing --' + k);
  const { scene, out } = values;
  assert(!fs.existsSync(out), 'Choose a new output directory');
  const diskBytes = fs.readFileSync(path.join(scene, 'manifest.json'));
  const manifest = JSON.parse(diskBytes);
  let manifestBytes = diskBytes;
  if (manifest.codecResources) {
    // JSON.stringify is the raw baker's original serialization. Content identity
    // must match before regenerating missing files from an extended manifest.
    assert(values['parent-sha256'], 'An extended scene requires the original raw manifest SHA');
    delete manifest.codecResources;
    delete manifest.codecProvenance;
    for (const c of manifest.chunks) delete c.alternative;
    manifestBytes = Buffer.from(JSON.stringify(manifest));
  }
  if (values['parent-sha256']) assert.equal(digest(manifestBytes), values['parent-sha256']);
  assert(manifest.chunks.every(c => !c.alternative));
  const encoder = readPinned(values.encoder, pins.encoder);
  const decoder = readPinned(values.decoder, pins.decoder);
  const license = readPinned(values.license, pins.license);
  const moduleURL = data => 'data:text/javascript;base64,' + data.toString('base64');
  const { MeshoptEncoder } = await import(moduleURL(encoder));
  const { MeshoptDecoder } = await import(moduleURL(decoder));
  await Promise.all([MeshoptEncoder.ready, MeshoptDecoder.ready]);
  const vertexChunks = new Set(manifest.meshes.map(m => m.buffer.chunk));
  const indexChunks = new Set(manifest.meshes.filter(m => m.indices).map(m => m.indices.chunk));
  const stage = fs.mkdtempSync(path.resolve(out) + '.tmp-');
  try {
    fs.mkdirSync(path.join(stage, 'receipts'));
    const resources = {};
    for (const [key, file, data] of [
      ['decoder', 'meshopt_decoder.mjs', decoder], ['license', 'meshoptimizer-LICENSE.md', license],
    ]) {
      fs.writeFileSync(path.join(stage, file), data);
      resources[key] = { file, bytes: data.length, sha256: digest(data) };
    }
    const side = { sourceHash: manifest.sourceHash, parentManifestSHA: digest(manifestBytes), codecResources: resources, chunks: [] };
    let selected = 0;
    for (const [index, chunk] of manifest.chunks.entries()) {
      assert.equal(path.basename(chunk.file), chunk.file);
      assert(chunk.rawBytes > 0 && chunk.rawBytes <= 64 * 1024 * 1024);
      const input = path.join(scene, chunk.file);
      const original = fs.readFileSync(input);
      assert.equal(original.length, chunk.bytes);
      const raw = decompress(original, chunk);
      const rawSHA = digest(raw);
      assert.equal(rawSHA, chunk.sha256);
      const vertices = vertexChunks.has(index);
      assert(!(vertices && indexChunks.has(index)), 'Mixed vertex/index chunk ' + index);
      assert.equal(vertices || indexChunks.has(index), chunk.kind === 'mesh', 'Unsupported mesh layout');
      const stride = vertices ? 32 : 4;
      const count = raw.length / stride;
      assert(Number.isSafeInteger(count) && count > 0);
      const encoded = MeshoptEncoder.encodeVertexBufferLevel(raw, count, stride, 2, 1);
      const packed = zlib.gzipSync(encoded, { level: 6 });
      const packedSHA = digest(packed);
      const alternative = { codec: 'gzip-meshopt-attributes-v1', file: 'chunk-' + packedSHA.slice(0, 24) + '.meshopt-v1.bin.gz',
        bytes: packed.length, sha256: packedSHA, decodedBytes: encoded.length, stride, count };
      const reconstructed = Buffer.alloc(raw.length);
      MeshoptDecoder.decodeVertexBuffer(reconstructed, count, stride, zlib.gunzipSync(packed));
      assert(raw.equals(reconstructed), 'Meshopt roundtrip mismatch at chunk ' + index);
      const originalGzipSHA = digest(original);
      const originalAfterSHA = digest(fs.readFileSync(input));
      assert.equal(originalGzipSHA, originalAfterSHA);
      if (packed.length < original.length) {
        assert.notEqual(chunk.kind, 'instances', 'Instance transport admission requires a different import policy');
        fs.writeFileSync(path.join(stage, alternative.file), packed);
        selected++;
      }
      side.chunks.push({ index, key: chunk.key, rawBytes: raw.length, sha256: rawSHA, alternative });
      const receipt = { index, key: chunk.key, rawBytes: raw.length, rawSHA, candidateRawSHA: digest(reconstructed),
        fullBytesEqual: true, originalGzipSHA, originalAfterSHA, alternative };
      fs.writeFileSync(path.join(stage, 'receipts', 'chunk-' + String(index).padStart(2, '0') + '.json'), JSON.stringify(receipt));
    }
    assert(fs.readFileSync(path.join(scene, 'manifest.json')).equals(diskBytes), 'Scene manifest changed during encoding');
    const sidecar = JSON.stringify(side);
    fs.writeFileSync(path.join(stage, 'sidecar.json'), sidecar);
    fs.renameSync(stage, out);
    console.log(JSON.stringify({ chunks: side.chunks.length, selected, sidecarSHA256: digest(sidecar), parentManifestSHA256: side.parentManifestSHA }));
  } finally {
    fs.rmSync(stage, { recursive: true, force: true });
  }
}
main().catch(error => { console.error(error.message); process.exitCode = 1; });
