"""Restore the approved optional scene transport from the baked ordered bytes."""
import hashlib
import json
import os
from pathlib import Path
import subprocess
import sys
import tempfile


def sha(data):
    return hashlib.sha256(data).hexdigest()


def inputs(repo):
    root = Path(repo)
    scene = root / 'app/assets/runtime-v46/scene'
    approval = root / 'app/data/scene-meshopt-v1.json'
    if not approval.exists():
        return scene, {}, '', None
    approved = json.loads(approval.read_bytes())
    data = (scene / 'manifest.json').read_bytes()
    digest = sha(data)
    if digest not in (approved['rawManifestSHA256'], approved['extendedManifestSHA256']):
        return scene, approved, digest, None
    manifest = json.loads(data)
    if manifest['sourceHash'] != approved['sourceHash']:
        raise ValueError('Meshopt approval source mismatch')
    return scene, approved, digest, manifest


def approved_meshopt_pins(repo):
    """Only the checksum-approved extended base manifest can name new pack inputs."""
    _, approved, digest, manifest = inputs(repo)
    if manifest is None or digest != approved['extendedManifestSHA256']:
        return {}
    return {c['alternative']['file']: c['alternative']['sha256']
            for c in manifest['chunks'] if 'alternative' in c}


def ensure_approved_meshopt(repo):
    """Import the exact approved sidecar on a fresh bake or repair missing assets."""
    root = Path(repo)
    scene, approved, digest, manifest = inputs(root)
    if manifest is None:
        return
    extended = digest == approved['extendedManifestSHA256']
    missing = {}
    if extended:
        rows = list(manifest['codecResources'].values())
        rows.extend(c['alternative'] for c in manifest['chunks'] if 'alternative' in c)
        for row in rows:
            target = scene / row['file']
            if target.is_symlink():
                raise ValueError('Symlink in approved codec asset: ' + row['file'])
            if not target.is_file():
                missing[row['file']] = row
        if not missing:
            return  # The normal codec_assets pass checks every existing byte.

    scripts = root / 'scripts'
    generator = scripts / 'build-meshopt-sidecar.cjs'
    if sha(generator.read_bytes()) != approved['generatorSHA256']:
        raise ValueError('Meshopt sidecar generator differs from its approval')
    vendor = scripts / 'vendor/meshoptimizer-1.3'
    with tempfile.TemporaryDirectory(prefix='.meshopt-rebuild-', dir=scene) as tmp:
        output = Path(tmp) / 'sidecar'
        subprocess.run(['node', str(generator), '--scene', str(scene), '--out', str(output),
                        '--encoder', str(vendor / 'meshopt_encoder.mjs'),
                        '--decoder', str(vendor / 'meshopt_decoder.mjs'),
                        '--license', str(vendor / 'LICENSE.md'),
                        '--parent-sha256', approved['rawManifestSHA256']], check=True)
        side = output / 'sidecar.json'
        if sha(side.read_bytes()) != approved['sidecarSHA256']:
            raise ValueError('Regenerated meshopt sidecar differs from its approval')
        if not extended:
            subprocess.run([sys.executable, str(scripts / 'import-scene-codec.py'),
                            '--sidecar', str(side), '--sha256', approved['sidecarSHA256']], check=True)
            if sha((scene / 'manifest.json').read_bytes()) != approved['extendedManifestSHA256']:
                raise ValueError('Imported meshopt manifest differs from its approval')
            return

        for name, row in missing.items():
            source = output / ('meshopt_decoder.mjs' if name == manifest['codecResources']['decoder']['file'] else name)
            data = source.read_bytes()
            if len(data) != row['bytes'] or sha(data) != row['sha256']:
                raise ValueError('Recovered meshopt asset differs from approval: ' + name)
            try:
                os.link(source, scene / name)
            except FileExistsError:
                target = scene / name
                if target.is_symlink() or target.read_bytes() != data:
                    raise ValueError('Conflicting concurrent meshopt asset: ' + name)
