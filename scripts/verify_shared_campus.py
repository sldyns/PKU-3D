"""Verify a PKU-GTA checkout against a built PKU-3D campus and the actor originals."""
import argparse
import hashlib
import json
import re
from pathlib import Path


def digest(path):
    h = hashlib.sha256()
    with path.open('rb') as stream:
        for block in iter(lambda: stream.read(1024 * 1024), b''):
            h.update(block)
    return h.hexdigest()


def verify(pku, game, dist):
    campus = game / 'campus'
    lock = json.loads((campus / 'campus.lock.json').read_bytes())
    build = json.loads((dist / 'assets/build-manifest.json').read_bytes())
    assets = dist / 'assets'
    expected = {p.relative_to(dist).as_posix(): p for p in assets.rglob('*')
                if p.is_file() and p.name != '.DS_Store' and not p.match('style-*.css')}
    for name in ('LICENSE', 'DATA_LICENSE.md', 'docs/SOURCES.md', 'docs/LICENSING.md'):
        expected[name] = pku / name
    installed = {p.relative_to(campus).as_posix() for p in campus.rglob('*')
                 if p.is_file() and p != campus / 'campus.lock.json'}
    issues = []
    scripts = re.findall(r'<script defer src="(assets/[^"]+\.js)">', (dist / "index.html").read_text())
    if not scripts or lock.get("scripts") != scripts:
        issues.append("game campus entry scripts")
    for name in sorted(expected.keys() | installed | lock['files'].keys()):
        if name not in installed or name not in expected:
            issues.append('file inventory: ' + name)
        elif lock['files'].get(name) != digest(expected[name]) or lock['files'][name] != digest(campus / name):
            issues.append('file contents: ' + name)
    scene = build['sceneSourceHash']
    if lock['sceneSourceHash'] != scene:
        issues.append('game campus scene: ' + lock['sceneSourceHash'])
    for filename in ('catalog.json', 'districts.json', 'terrain.json'):
        index = game / 'art/scenery' / filename
        if not index.is_file() or json.loads(index.read_bytes()).get('scene') != scene:
            issues.append('derived scenery: ' + filename)
    # The generator records the game originals independently of the scene import.
    source = (pku / 'app/src/campus-actor-meshes.js').read_text()
    provenance, _ = json.JSONDecoder().raw_decode(source.split('const source=', 1)[1])
    for name, wanted in provenance['sha256'].items():
        path = game / 'art/actors' / name
        if not path.is_file() or digest(path) != wanted:
            issues.append('game actor source: ' + name)
    walk = (pku / 'app/src/campus-actor-walk.js').read_text()
    clips, _ = json.JSONDecoder().raw_decode(walk.split('const source=', 1)[1])
    for name, clip in clips.items():
        filename = 'run.json' if name == 'studentRun' else ('student' if name == 'studentIdle' else name) + '.glb'
        path = game / 'art/actors' / filename
        if not path.is_file() or digest(path) != clip['sha256']:
            issues.append('game animation source: ' + filename)
    return {'scene': scene, 'gameScene': lock['sceneSourceHash'], 'campusFiles': len(expected),
            'actorFiles': len(provenance['sha256']), 'motionClips': len(clips), 'actorSourceCommit': provenance['commit'],
            'differences': issues}


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('game', type=Path)
    parser.add_argument('--dist', type=Path)
    parser.add_argument('--json', action='store_true')
    args = parser.parse_args()
    root = Path(__file__).resolve().parents[1]
    report = verify(root, args.game, args.dist or root / 'dist')
    if args.json:
        print(json.dumps(report, indent=2))
    else:
        print(f"{report['campusFiles']} campus files, {report['actorFiles']} actor sources, "
              f"{len(report['differences'])} differences")
        for issue in report['differences'][:12]:
            print(issue)
    raise SystemExit(bool(report['differences']))
