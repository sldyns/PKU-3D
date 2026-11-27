"""Runtime layers must bundle in order without changing either static cache input set."""
import ast
import json
from pathlib import Path
import re
import subprocess
import sys
import unittest

APP = Path(__file__).resolve().parents[1]
BUILD = ast.parse((APP / 'build.py').read_text())
FIXTURE = '''<html><script src="src/math.js"></script>
<script src="src/pedestrians-v46.js"></script>
<script data-runtime-only src="src/wusi-matches340.js"></script>
<script src="src/scene-v29.js"></script>
<script data-runtime-only src="src/another-runtime.js"></script>
<script src="src/app-v29.js"></script></html>'''


def value(node, **names):
    return eval(compile(ast.Expression(node), '<build-expression>', 'eval'), {'re': re}, names)


class RuntimeOnlyScripts(unittest.TestCase):
    def test_runtime_bundle_order_and_html_removal(self):
        assignment = next(n for n in BUILD.body if isinstance(n, ast.Assign)
                          and any(isinstance(t, ast.Name) and t.id == 'runtime_script_pattern' for t in n.targets))
        pattern = ast.literal_eval(assignment.value)
        self.assertEqual(re.findall(pattern, FIXTURE), ['src/math.js', 'src/pedestrians-v46.js',
                         'src/wusi-matches340.js', 'src/scene-v29.js',
                         'src/another-runtime.js', 'src/app-v29.js'])
        removal = next(n.value for n in BUILD.body if isinstance(n, ast.Assign)
                       and isinstance(n.value, ast.Call) and isinstance(n.value.func, ast.Attribute)
                       and n.value.func.attr == 'sub' and n.value.args
                       and isinstance(n.value.args[0], ast.Name) and n.value.args[0].id == 'runtime_script_pattern')
        self.assertEqual(value(removal, runtime_script_pattern=pattern, page=FIXTURE).strip(), '<html>\n\n\n\n\n</html>')

    def test_cached_guard_and_full_baker_select_identical_static_inputs(self):
        cached = next(n.value for n in ast.walk(BUILD) if isinstance(n, ast.Assign)
                      and isinstance(n.value, ast.ListComp)
                      and any(isinstance(t, ast.Name) and t.id == 'scripts' for t in n.targets))
        cached_scripts = value(cached, index=FIXTURE)
        baker = (APP / 'tools/bake-scene46.cjs').read_text()
        declaration = next(line for line in baker.splitlines() if line.startswith('const scripts='))
        script = 'const index=' + json.dumps(FIXTURE) + ';\n' + declaration + '\nprocess.stdout.write(JSON.stringify(scripts));'
        baked_scripts = json.loads(subprocess.check_output(['node', '-e', script], text=True))
        self.assertEqual(cached_scripts, ['src/math.js', 'src/scene-v29.js'])
        self.assertEqual(baked_scripts, cached_scripts)



class PublishedTerrainTopology(unittest.TestCase):
    def encode(self, source):
        sys.path.insert(0, str(APP.parent / 'scripts'))
        try:
            from terrain_topology import terrain_topology_expression
            return terrain_topology_expression(source)
        finally:
            sys.path.pop(0)

    def check_round_trip(self, source):
        encoded = self.encode(source)
        self.assertLess(len(encoded), len(source))
        check = '''
const vm = require('node:vm'), assert = require('node:assert/strict');
const [plain, encoded] = JSON.parse(require('node:fs').readFileSync(0, 'utf8'));
const context = vm.createContext({});
const actual = vm.runInContext('(' + encoded + ')', context);
const expected = JSON.parse(plain);
const got = new Uint32Array(actual.triangles);
assert.equal(got.length, expected.triangles.length);
assert(Buffer.from(got.buffer).equals(Buffer.from(new Uint32Array(expected.triangles).buffer)));
delete actual.triangles;
delete expected.triangles;
assert(Object.is(actual.datum, expected.datum));
assert.deepEqual(JSON.parse(JSON.stringify(actual)), JSON.parse(JSON.stringify(expected)));
'''
        subprocess.run(['node', '-e', check], input=json.dumps([source, encoded]), text=True, check=True)
        return encoded

    def test_published_indices_preserve_the_ordered_campus_mesh(self):
        self.check_round_trip((APP / 'data/campus-relief.json').read_text())

    def test_32bit_deltas_and_legacy_arrays(self):
        indices = [0xffffffff, 0, 65536, 0, 131071, 0xfffffffe] * 160 + [0xffffffff] * 600
        source = '{"meta":{"triangles":[1,2,3]},"datum":-0.0,"triangles":' + json.dumps(indices) + '}'
        encoded = self.check_round_trip(source)
        self.assertIn('"meta":{"triangles":[1,2,3]},"datum":-0.0', encoded)
        for value in ([], [0, 1, 2], [0, 1], [-1, 2, 3], [0, 1, 0x100000000], [1.5, 2, 3]):
            source = json.dumps({'triangles': value})
            self.assertEqual(self.encode(source), source)


if __name__ == '__main__':
    unittest.main()
