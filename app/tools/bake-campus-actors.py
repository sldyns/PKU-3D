"""Bake PKU-GTA's offline crowd into the mesh streams used by PKU-3D.

Usage: python3 app/tools/bake-campus-actors.py PATH/TO/pku-gta/art/actors
Requires numpy and Pillow (with WebP). No network or external model runtime.
"""
import argparse
import base64
import io
import hashlib
import json
import struct
from pathlib import Path

import numpy as np
from PIL import Image

APP = Path(__file__).resolve().parents[1]
NAMES = ('visitor', 'classmate', 'athlete', 'student')
SOURCE_COMMIT = '1cae6e957b356120047d3a503226c696b9fc2060'
SOURCE_SHA256 = {
    'visitor.glb': 'd1c116eb85451ef296ad1f1e8f55e27b275c7057157cb57e3ed1decae9364fb7',
    'classmate.glb': 'a8d3ad771981140c96857e912c389aaf5cd8d9b88fa134806deada0538a65bae',
    'athlete.glb': '8f9483904b22135b38a5ea0b900ea43be58a14c7026d15e997955110880434b0',
    'student.glb': 'a685a968e791b6976a833aafea118f86ffe95b3893911b578a5e6d53854cc7a6',
    'crowd-lod.bin': '8cf21fdb4c76942df1b8d5133066bdaa7aab867473fc9b3ba9f5078a329fc847',
}
DTYPES = {5121: 'u1', 5123: '<u2', 5125: '<u4', 5126: '<f4'}
WIDTH = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4, 'MAT4': 16}
LINKS = [('Hips', 'Neck')] + [
    (side + a, side + b)
    for side in ('Right', 'Left')
    for a, b in [('UpLeg', 'Leg'), ('Leg', 'Foot'), ('Foot', 'ToeBase'),
                 ('Arm', 'ForeArm'), ('ForeArm', 'Hand')]
]
FABRIC = {'Outfit_original': 4, 'Top_tee': 1, 'Trousers': 2,
          'Shoes': 3, 'Canvas_daypack': 5}


def b64(blob):
    return base64.b64encode(blob).decode('ascii')


class Glb:
    def __init__(self, path):
        blob = path.read_bytes()
        size, = struct.unpack_from('<I', blob, 12)
        self.doc = json.loads(blob[20:20+size])
        self.bin = blob[28+size:]
        self.nodes = {n['name']: n for n in self.doc['nodes'] if 'mesh' in n}
        skin = self.doc['skins'][0]
        inverse = self.accessor(skin['inverseBindMatrices']).reshape(-1, 4, 4)
        rest = np.linalg.inv(inverse)[:, 3, :3]
        joints = skin['joints']
        nodes = self.doc['nodes']
        names = [nodes[j]['name'].split(':')[-1] for j in joints]
        by_name = dict(zip(names, rest))
        self.bind = [{'from': by_name[a].round(6).tolist(), 'to': by_name[b].round(6).tolist()}
                     for a, b in LINKS]
        parent = {child: i for i, node in enumerate(nodes) for child in node.get('children', [])}
        owners = {joints[names.index(a)]: i for i, (a, b) in enumerate(LINKS)}
        self.owner = []
        for node in joints:
            while node not in owners:
                node = parent[node]
            self.owner.append(owners[node])
        self.images = {}
        self.image_sources = {}

    def accessor(self, index):
        a = self.doc['accessors'][index]
        view = self.doc['bufferViews'][a['bufferView']]
        dtype = np.dtype(DTYPES[a['componentType']])
        width = WIDTH[a['type']]
        offset = view.get('byteOffset', 0) + a.get('byteOffset', 0)
        stride = view.get('byteStride', width*dtype.itemsize)
        return np.ndarray((a['count'], width), dtype, self.bin, offset, (stride, dtype.itemsize))

    def material(self, primitive):
        mat = self.doc['materials'][primitive['material']]['pbrMetallicRoughness']
        if 'baseColorTexture' not in mat:
            # Keep all five authored pack materials distinct, including leather and binding.
            factor = np.array(mat['baseColorFactor'][:3])
            rgb = np.where(factor < .0031308, factor*12.92, 1.055*factor**(1/2.4)-.055)
            key = tuple(np.rint(255*rgb).astype(int)) + (255,)
            return key, Image.new('RGBA', (8, 8), key)
        tex = self.doc['textures'][mat['baseColorTexture']['index']]
        index = tex['extensions']['EXT_texture_webp']['source']
        if index not in self.images:
            view = self.doc['bufferViews'][self.doc['images'][index]['bufferView']]
            start = view.get('byteOffset', 0)
            blob = self.bin[start:start+view['byteLength']]
            self.image_sources[index] = (blob, mat.get('baseColorFactor', [1]*4))
            img = Image.open(io.BytesIO(blob)).convert('RGBA')
            # The classmate's skin uses an authored baseColorFactor in linear space.
            factor = mat.get('baseColorFactor', [1]*4)
            if any(c != 1 for c in factor):
                values = np.arange(256) / 255
                linear = np.where(values <= .04045, values/12.92, ((values+.055)/1.055)**2.4)
                channels = []
                for channel, mult in zip(img.split()[:3], factor[:3]):
                    c = linear*mult
                    table = np.where(c <= .0031308, c*12.92, 1.055*c**(1/2.4)-.055)
                    channels.append(channel.point(np.rint(255*table).clip(0, 255).astype(int).tolist()))
                img = Image.merge('RGBA', (*channels, img.getchannel('A')))
            self.images[index] = img
        return index, self.images[index]

    def weights(self, attrs):
        joints = np.array(self.owner)[self.accessor(attrs['JOINTS_0'])]
        weight = self.accessor(attrs['WEIGHTS_0'])
        merged = np.zeros((len(joints), len(LINKS)))
        rows = np.arange(len(joints))
        for k in range(4):
            np.add.at(merged, (rows, joints[:, k]), weight[:, k])
        order = np.argsort(-merged, axis=1, kind='stable')[:, :4]
        values = np.take_along_axis(merged, order, axis=1)
        values *= 255 / values.sum(axis=1, keepdims=True)
        quant = np.rint(values).astype(int)
        quant[:, 0] += 255 - quant.sum(axis=1)
        return order.astype('u1'), quant.astype('u1')


class Tiers:
    def __init__(self, source):
        blob = source.read_bytes()
        size, = struct.unpack_from('<I', blob)
        self.header = json.loads(blob[4:4+size])
        self.data = blob[4+size:]

    def get(self, name, node):
        return [np.frombuffer(self.data, '<u2', count, start).astype(int)
                for start, count in self.header[name][node]]


def uv_charts(uv, tiers):
    # Triangles which share a vertex must retain one affine UV transform at all distances.
    parent = list(range(len(uv)))

    def root(i):
        while parent[i] != i:
            parent[i] = parent[parent[i]]
            i = parent[i]
        return i

    for faces in tiers:
        for a, b, c in faces.reshape(-1, 3):
            base = root(a)
            parent[root(b)] = base
            parent[root(c)] = base
    groups = {}
    for i in range(len(uv)):
        groups.setdefault(root(i), []).append(i)
    return list(groups.values())


def make_charts(parts):
    charts = []
    for part in parts:
        key, img = part['image']
        if isinstance(key, tuple):
            groups = [np.arange(len(part['uv']))]
        else:
            groups = uv_charts(part['uv'], part['indices'])
        for indices in groups:
            pixels = part['uv'][indices] * img.size
            # Pad chart edges in source texels for correct bilinear/mipmap sampling.
            lo = np.floor(pixels.min(axis=0)).astype(int)-4
            hi = np.ceil(pixels.max(axis=0)).astype(int)+5
            charts.append({'key': key, 'img': img, 'lo': lo, 'hi': hi,
                           'pieces': [(part, indices)]})
    # Distinct islands can overlap on a mirrored garment, or share a facial atlas.
    # Sharing their rectangle where it costs less avoids duplicate original texels.
    reduced = []
    for chart in sorted(charts, key=lambda c: -np.prod(c['hi']-c['lo'])):
        for existing in reduced:
            if chart['key'] != existing['key']:
                continue
            lo = np.minimum(chart['lo'], existing['lo'])
            hi = np.maximum(chart['hi'], existing['hi'])
            if np.prod(hi-lo) <= np.prod(chart['hi']-chart['lo']) + np.prod(existing['hi']-existing['lo']):
                existing.update(lo=lo, hi=hi)
                existing['pieces'].extend(chart['pieces'])
                break
        else:
            reduced.append(chart)
    return reduced


def place_charts(charts, width):
    # Skyline with edge positions as candidates. The resulting atlas may be NPOT.
    skyline = np.zeros(width, int)
    placements = []
    edges = {0, width}
    for chart in sorted(charts, key=lambda c: -max(c['hi']-c['lo'])):
        w, h = chart['hi']-chart['lo']
        options = []
        for rotate in (False, True):
            dx, dy = (h, w) if rotate else (w, h)
            candidates = {v for edge in edges for v in (edge, edge-dx) if 0 <= v <= width-dx}
            for x in candidates:
                y = skyline[x:x+dx].max()
                options.append((y+dy, y, x, rotate, dx))
        if not options:
            return None
        top, y, x, rotate, dx = min(options)
        skyline[x:x+dx] = top
        edges.update((x, x+dx))
        placements.append((chart, x, y, rotate))
    return int(skyline.max()), placements


def atlas(parts, actor):
    charts = make_charts(parts)
    choices = []
    for width in (2048, 2560, 3072, 3584, 4096):
        layout = place_charts(charts, width)
        if layout and layout[0] <= 4096:
            height = (layout[0]+3)//4*4
            choices.append((width*height, max(width, height), width, height, layout[1]))
    if not choices:
        raise ValueError('Full-resolution UV atlas exceeds 4096')
    _, _, width, height, layout = min(choices, key=lambda v: v[:3])
    recipe = dict(width=width, height=height, sources=[], patches=[])
    source_ids = {}
    for chart, x, y, rotate in layout:
        key = chart['key']
        lo, hi, img = chart['lo'], chart['hi'], chart['img']
        if key not in source_ids:
            source_ids[key] = len(source_ids)
            if isinstance(key, tuple):
                recipe['sources'].append(dict(solid=list(map(int, key[:3]))))
            else:
                blob, factor = actor.image_sources[key]
                recipe['sources'].append(dict(webp=b64(blob), factor=factor))
        recipe['patches'].append([source_ids[key], *map(int, lo), *map(int, hi-lo),
                                  int(x), int(y), int(rotate)])
        for part, rows in chart['pieces']:
            uv = part['uv'][rows] * img.size - lo
            if rotate:
                uv = np.column_stack((hi[1]-lo[1]-uv[:, 1], uv[:, 0]))
            part['atlasUV'][rows] = (uv + [x, y]) / [width, height]
    return recipe


def pack_lod(index, position, cell):
    # Merge nearby canvas vertices, retaining a real source vertex for each cell.
    # Remove collapsed and duplicate triangles after remapping; all near details remain.
    cells = np.rint(position / cell).astype(int)
    _, keep, groups = np.unique(cells, axis=0, return_index=True, return_inverse=True)
    tri = keep[groups[index]].reshape(-1, 3)
    ok = (tri[:, 0] != tri[:, 1]) & (tri[:, 1] != tri[:, 2]) & (tri[:, 2] != tri[:, 0])
    tri = tri[ok]
    _, first = np.unique(np.sort(tri, axis=1), axis=0, return_index=True)
    return tri[np.sort(first)].ravel()


def extract(source, node_name, tiers, name, actor):
    result = []
    node = source.nodes[node_name]
    for primitive in source.doc['meshes'][node['mesh']]['primitives']:
        attrs = primitive['attributes']
        p = source.accessor(attrs['POSITION']).copy()
        n = source.accessor(attrs['NORMAL']).copy()
        idx = source.accessor(primitive['indices']).ravel().astype(int)
        is_pack = node_name == 'Canvas_daypack'
        if name == 'student':
            # Third person always uses the authored hero mesh, including all five
            # original backpack primitives. The GTA source has no hero LOD stream.
            levels = [idx, idx, idx]
        elif is_pack:
            # Align shoulder width, shoulder height and upper-back depth with each body.
            male = np.array(source.bind[4]['from'])
            shoulder = np.array(actor.bind[4]['from'])
            factor = [shoulder[0]/male[0], shoulder[1]/male[1], 1.]
            p *= factor
            p[:, 2] += shoulder[2] - male[2]
            # Measured vertical rest-pose clearance between the strap apex
            # and each shirt surface, retaining 5 mm for the fabric thickness.
            p[:, 1] -= {'visitor': .040, 'classmate': .045, 'athlete': .036}[name]
            n /= factor
            n /= np.maximum(1e-8, np.linalg.norm(n, axis=1, keepdims=True))
            levels = [idx, pack_lod(idx, p, .022), pack_lod(idx, p, .05)]
        else:
            levels = [idx, *tiers.get(name, node_name)]
        uv = source.accessor(attrs['TEXCOORD_0']) if 'TEXCOORD_0' in attrs else np.full((len(p), 2), .5)
        joints, weights = source.weights(attrs)
        key, img = source.material(primitive)
        texel = np.floor(uv*img.size).astype(int)
        colors = np.asarray(img)[texel[:, 1] % img.height, texel[:, 0] % img.width]
        fabric = ({'Top_shirt': 6, 'Trousers': 7, 'Shoes': 8, 'Canvas_daypack': 9}
                  if name == 'student' else FABRIC)
        result.append({'position': p, 'normal': n, 'uv': uv, 'atlasUV': np.zeros_like(uv),
                       'fabric': np.full((len(p), 1), fabric.get(node_name, 0), dtype='u1'),
                       'image': (key, img), 'indices': levels, 'joints': joints, 'weights': weights,
                       'color': colors, 'pack': is_pack})
    return result


def encode_mesh(parts, actor, filename):
    def data(key, dtype, scale=1):
        a = np.concatenate([part[key] for part in parts])
        return b64(np.rint(a*scale).astype(dtype).tobytes())

    idx = [[], [], []]
    start = [0, 0, 0]
    offset = 0
    for part in parts:
        for i in range(3):
            idx[i].append(part['indices'][i] + offset)
            if not part['pack']:
                start[i] += len(part['indices'][i])
        offset += len(part['position'])
    if offset >= 65536:
        raise ValueError('Actor exceeds 16-bit index range')
    xyz = np.concatenate([part['position'] for part in parts if not part['pack']])
    bind = [{k: [round(v, 6) for v in pos] for k, pos in link.items()} for link in actor.bind]
    streams = [np.concatenate(level).astype('<u2').tobytes() for level in idx]
    encoded_indices = [b64(stream) if stream not in streams[:i] else streams.index(stream)
                       for i, stream in enumerate(streams)]
    return dict(bind=bind, bounds=dict(min=xyz.min(axis=0).tolist(), max=xyz.max(axis=0).tolist()),
                position=data('position', '<i2', 8192), normal=data('normal', 'i1', 127),
                uv=data('atlasUV', '<u2', 65535), fabric=data('fabric', 'u1'),
                joints=data('joints', 'u1'), weights=data('weights', 'u1'), colors=data('color', 'u1'),
                indices=encoded_indices,
                packStart=start, atlasFile=filename)


RUNTIME = """
const decoded=new Map(), pending=new Map(), recipes=new Map(), atlases=new Map();
function bytes(text){
  const binary=atob(text), data=new Uint8Array(binary.length);
  for(let i=0;i<binary.length;i++)data[i]=binary.charCodeAt(i);
  return data;
}
function scaled(text,Type,divisor){
  return Float32Array.from(new Type(bytes(text).buffer), value=>value/divisor);
}
function get(name){
  if(decoded.has(name))return decoded.get(name);
  const m=records[name];
  if(!m)throw Error('Unknown campus actor '+name);
  const indices=[];
  for(const stream of m.indices)indices.push(typeof stream==='number'?indices[stream]:new Uint16Array(bytes(stream).buffer));
  const mesh={bind:m.bind,bounds:m.bounds,packStart:m.packStart,
    positions:scaled(m.position,Int16Array,8192),normals:scaled(m.normal,Int8Array,127),
    uv:scaled(m.uv,Uint16Array,65535),fabric:bytes(m.fabric),joints:bytes(m.joints),
    weights:bytes(m.weights),colors:bytes(m.colors),
    indices,
    get atlas(){return atlases.get(name)?.deref()||null;}};
  decoded.set(name,mesh);
  return mesh;
}
function atlasLoaded(name,recipe){recipes.set(name,recipe);}
function loadRecipe(name){
  if(recipes.has(name))return Promise.resolve(recipes.get(name));
  return new Promise((resolve,reject)=>{
    const tag=document.createElement('script');
    tag.src='assets/campus-actors/'+records[name].atlasFile;
    tag.onload=()=>{tag.remove();const recipe=recipes.get(name);if(recipe)resolve(recipe);else reject(Error('Empty campus actor texture'));};
    tag.onerror=()=>{tag.remove();reject(Error('Campus actor texture unavailable'));};
    document.head.appendChild(tag);
  });
}
function canvas(w,h){
  const result=document.createElement('canvas');
  result.width=w;result.height=h;
  return result;
}
async function sourceImage(entry){
  if(entry.solid){
    const solid=canvas(8,8),ctx=solid.getContext('2d');
    ctx.fillStyle='rgb('+entry.solid.join(',')+')';ctx.fillRect(0,0,8,8);
    return solid;
  }
  const image=new Image();
  image.src='data:image/webp;base64,'+entry.webp;
  await image.decode();
  if(entry.factor.every(v=>v===1))return image;
  // glTF baseColorFactor is linear. Preserve the source texture in the packet.
  const toned=canvas(image.width,image.height),ctx=toned.getContext('2d',{willReadFrequently:true});
  ctx.drawImage(image,0,0);
  const pixels=ctx.getImageData(0,0,toned.width,toned.height);
  const lut=entry.factor.slice(0,3).map(mult=>Uint8ClampedArray.from({length:256},(_,i)=>{
    const v=i/255,c=mult*(v<=.04045?v/12.92:((v+.055)/1.055)**2.4);
    return 255*(c<=.0031308?12.92*c:1.055*c**(1/2.4)-.055);
  }));
  for(let i=0;i<pixels.data.length;i+=4){
    pixels.data[i]=lut[0][pixels.data[i]];pixels.data[i+1]=lut[1][pixels.data[i+1]];pixels.data[i+2]=lut[2][pixels.data[i+2]];
  }
  ctx.putImageData(pixels,0,0);
  return toned;
}
async function assemble(name){
  const recipe=await loadRecipe(name),atlas=canvas(recipe.width,recipe.height);
  const ctx=atlas.getContext('2d');
  ctx.imageSmoothingEnabled=false;
  // Decode one original map at a time. Cropped UV islands retain their original texels.
  for(let i=0;i<recipe.sources.length;i++){
    const source=await sourceImage(recipe.sources[i]);
    for(const [id,sx,sy,w,h,x,y,rotated] of recipe.patches){
      if(id!==i)continue;
      ctx.save();ctx.translate(x+(rotated?h:0),y);if(rotated)ctx.rotate(Math.PI/2);
      // Repeat the source image across atlas edges for UVs outside [0,1].
      for(let dy=0;dy<h;){
        const py=((sy+dy)%source.height+source.height)%source.height,nh=Math.min(h-dy,source.height-py);
        for(let dx=0;dx<w;){
          const px=((sx+dx)%source.width+source.width)%source.width,nw=Math.min(w-dx,source.width-px);
          ctx.drawImage(source,px,py,nw,nh,dx,dy,nw,nh);dx+=nw;
        }
        dy+=nh;
      }
      ctx.restore();
    }
  }
  if(typeof WeakRef==='function')atlases.set(name,new WeakRef(atlas));
  return atlas;
}
function loadAtlas(name){
  const existing=get(name).atlas;
  if(existing)return Promise.resolve(existing);
  if(!pending.has(name))pending.set(name,assemble(name).finally(()=>pending.delete(name)));
  return pending.get(name);
}
Y.CampusActorMeshes={get,loadAtlas,atlasLoaded,source};
})(YY);
"""


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('actors', type=Path)
    args = parser.parse_args()
    for file, expected in SOURCE_SHA256.items():
        if hashlib.sha256((args.actors/file).read_bytes()).hexdigest() != expected:
            raise ValueError(f'{file} differs from the shared actor source at {SOURCE_COMMIT}')
    textures = APP / 'assets/campus-actors'
    textures.mkdir(exist_ok=True)
    tiers = Tiers(args.actors / 'crowd-lod.bin')
    pack = Glb(args.actors / 'student.glb')
    records = {}
    for name in NAMES:
        actor = Glb(args.actors / (name + '.glb'))
        parts = []
        for node in actor.nodes:
            parts.extend(extract(actor, node, tiers, name, actor))
        if name != 'student':
            parts.extend(extract(pack, 'Canvas_daypack', tiers, name, actor))
        recipe = atlas(parts, actor)
        data = json.dumps(recipe, separators=(',', ':'))
        filename = name + '-' + hashlib.sha256(data.encode()).hexdigest()[:12] + '.js'
        payload = 'YY.CampusActorMeshes.atlasLoaded(' + json.dumps(name) + ',' + data + ');\n'
        (textures / filename).write_text(payload)
        records[name] = encode_mesh(parts, actor, filename)
        print(name, recipe['width'], recipe['height'], len(payload), 'bytes;',
              [x//3 for x in records[name]['packStart']], 'body triangles', flush=True)
    js = APP / 'src/campus-actor-meshes.js'
    notices = 'MIT License. Copyright (c) 2020 Microsoft, 2026 Rohit Biradar and 2026 PKU-GTA contributors.'
    js.write_text('/* '+notices+' See DATA_LICENSE.md. Generated by tools/bake-campus-actors.py. */\n'
                  + "(function(Y){'use strict';\nconst source="
                  + json.dumps(dict(commit=SOURCE_COMMIT, sha256=SOURCE_SHA256), separators=(',', ':'))
                  + ";\nconst records=" + json.dumps(records, separators=(',', ':')) + ';\n' + RUNTIME)


if __name__ == '__main__':
    main()
