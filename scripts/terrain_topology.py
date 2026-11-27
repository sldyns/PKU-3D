"""Encode the terrain's ordered triangle indices in a classic offline JavaScript expression."""
import json
import re

ALPHABET = b'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/'

# Return an ArrayBuffer so the existing Uint32Array constructor views these bytes
# directly on HTTP, file origins, and in the navigation baker.
DECODER = r'''// Each triangle's first vertex is relative to the previous first vertex.
// Its second and third vertices are relative to its own first vertex.
function terrainIndexBuffer(count, text) {
 const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
 const lookup = new Int8Array(128).fill(-1);
 for (let i = 0; i < alphabet.length; i++) lookup[alphabet.charCodeAt(i)] = i;
 const indices = new Uint32Array(count);
 let first = 0, index = 0, value = 0, place = 1;
 for (let i = 0; i < text.length; i++) {
  const code = text.charCodeAt(i);
  const digit = lookup[code];
  if (digit === undefined || digit < 0) throw Error('Invalid terrain index digit');
  value += (digit & 31) * place;
  if (digit >= 32) {
   place *= 32;
   continue;
  }
  const vertex = first + (value % 2 ? -(value + 1) / 2 : value / 2);
  if (index >= count || vertex < 0 || vertex > 0xffffffff) throw Error('Invalid terrain index');
  indices[index] = vertex;
  if (index % 3 === 0) first = vertex;
  index++;
  value = 0;
  place = 1;
 }
 if (index !== count || place !== 1) throw Error('Incomplete terrain topology');
 return indices.buffer;
}'''


def _triangle_field(source):
    # Locate the actual top-level value without reserializing any other fields.
    # In particular, retain the spelling of coordinates and signed zero.
    field = re.compile(r'\s*(?:\{|,)\s*("(?:[^"\\]|\\.)*")\s*:\s*')
    decoder = json.JSONDecoder()
    cursor = 0
    while (match := field.match(source, cursor)) is not None:
        begin = match.end()
        value, cursor = decoder.raw_decode(source, begin)
        if json.loads(match[1]) == 'triangles':
            return begin, cursor, value
    return None


def terrain_topology_expression(source):
    field = _triangle_field(source)
    if field is None:
        return source
    begin, end, indices = field
    if not isinstance(indices, list) or not indices or len(indices) % 3:
        return source
    if any(type(n) is not int or not 0 <= n <= 0xffffffff for n in indices):
        return source
    data = bytearray()
    first = 0
    for i, n in enumerate(indices):
        delta = n - first
        if i % 3 == 0:
            first = n
        value = 2 * delta if delta >= 0 else -2 * delta - 1
        while value >= 32:
            data.append(ALPHABET[(value & 31) | 32])
            value >>= 5
        data.append(ALPHABET[value])
    expression = '(' + DECODER + ')(' + str(len(indices)) + ',"' + data.decode('ascii') + '")'
    if len(expression) >= end - begin:
        return source
    return source[:begin] + expression + source[end:]
