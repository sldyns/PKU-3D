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
