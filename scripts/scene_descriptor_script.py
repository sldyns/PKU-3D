"""Write repeated prepared-scene descriptor layouts once per data script."""
import json


# Classic scripts run before the viewer on both network and file origins.
# Expand rows in place so the viewer and its context-recovery path receive
# ordinary manifest objects from the moment the script finishes.
RESTORE = """((scene, layouts) => {
  for (const rows of [scene.meshes, scene.buckets]) {
    for (let i = 0; i < rows.length; i++) {
      const row = rows[i], record = {};
      let j = 1;
      for (const field of layouts[row[0]]) {
        if (typeof field === 'string') record[field] = row[j++];
        else record[field[0]] = {chunk: row[j++], offset: row[j++], length: row[j++]};
      }
      rows[i] = record;
    }
  }
  return scene;
})"""


def scene_descriptor_expression(payload):
    """Encode the two descriptor tables while preserving every field and its order."""
    scene = json.loads(payload, parse_int=lambda s: -0.0 if s == '-0' else int(s))
    tables = ('meshes', 'buckets')
    if not isinstance(scene, dict) or not all(isinstance(scene.get(k), list) for k in tables):
        return payload

    ref_fields = {'buffer', 'indices', 'data', 'spatial'}
    ref_layout = ('chunk', 'offset', 'length')
    layouts = {}
    for table in tables:
        rows = scene[table]
        for i, record in enumerate(rows):
            # The object literal has special prototype semantics for this key.
            if not isinstance(record, dict) or '__proto__' in record:
                return payload
            layout = []
            values = []
            for key, value in record.items():
                reference = key in ref_fields and isinstance(value, dict) and tuple(value) == ref_layout
                layout.append((key, reference))
                if reference:
                    values.extend(value.values())
                else:
                    values.append(value)
            index = layouts.setdefault(tuple(layout), len(layouts))
            rows[i] = [index, *values]

    fields = [[[key] if reference else key for key, reference in layout] for layout in layouts]

    def literal(value):
        return json.dumps(value, ensure_ascii=False, separators=(',', ':'))

    expression = RESTORE + '(' + literal(scene) + ',' + literal(fields) + ')'
    return expression if len(expression.encode('utf-8')) < len(payload.encode('utf-8')) else payload


def runtime_geometry_pages(source, scene):
    """Share immutable page expectations with the release's preloaded mesh table."""
    marker = 'const P=Y.Engine.prototype,plans='
    if source.count(marker) != 1:
        return source
    start = source.index(marker) + len(marker)
    try:
        plans, length = json.JSONDecoder().raw_decode(source[start:])
    except json.JSONDecodeError:
        return source
    meshes = scene['meshes']
    by_key = {bucket['key']: (i, meshes[bucket['mesh']])
              for i, bucket in enumerate(scene['buckets'])}
    encoded = []
    for plan in plans:
        rows = []
        for row in plan:
            if tuple(row) != ('key', 'hash', 'vertices', 'unique'):
                return source
            key = row['key']
            expected = [row['hash'], row['vertices'], row['unique']]
            if key in by_key:
                index, mesh = by_key[key]
                if expected == [mesh.get('hash'), mesh.get('vertexCount'), mesh.get('uniqueVertexCount')]:
                    rows.append(index)
                    continue
                key = index
            # A changed mesh must keep its original acceptance criteria.
            rows.append([key, *expected])
        encoded.append(rows)
    # Capture primitive values before the viewer receives the manifest. Later
    # scene edits, alternative manifests and context recovery still compare to
    # the original authored expectations. No mesh or bucket object is retained.
    restore = """((scene,pages)=>{
  const resolve=(s,ps)=>{
    for(const page of ps){
      for(let i=0;i<page.length;i++){
        const row=page[i];
        if(typeof row==='number'){
          const b=s.buckets[row],m=s.meshes[b.mesh];
          page[i]={key:b.key,hash:m.hash,vertices:m.vertexCount,unique:m.uniqueVertexCount};
        }else{
          const [ref,hash,vertices,unique]=row;
          page[i]={key:typeof ref==='number'?s.buckets[ref].key:ref,hash,vertices,unique};
        }
      }
    }
    return ps;
  };
  Y.YanyuanCore?.Hooks?.setPageRecipe?.(resolve,pages);
  return scene?.buckets&&scene?.meshes?resolve(scene,pages.map(p=>Array.isArray(p)?p.slice():p)):[];
})(globalThis.__PKU_RUNTIME_DATA?.['YY.SCENE_PACKAGE46'],"""
    expression = restore + json.dumps(encoded, ensure_ascii=False, separators=(',', ':')) + ')'
    if len(expression.encode()) >= len(source[start:start + length].encode()):
        return source
    return source[:start] + expression + source[start + length:]
