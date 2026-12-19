"""Repack exact masters and half-resolution low-power delivery atlases.

Run with the existing Pillow environment; --check verifies shipped derivatives.
PNG masters, frame layouts, timings and authoring records remain authoritative.
"""
import argparse
import hashlib
import json
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
KINDS = [('characters', name) for name in ('merkel', 'bayern', 'alice', 'borderPourer')]
KINDS += [('tourists', name) for name in ('towelMan', 'towelWoman')]


def compact_delivery(source, target, check):
    # Every cell has even dimensions. BOX averages disjoint 2x2 blocks in
    # premultiplied RGBA, so adjacent frames never bleed into each other.
    assert not (source.width % 2 or source.height % 2)
    small = source.resize((source.width // 2, source.height // 2), Image.Resampling.BOX)
    assert max(small.size) <= 2048
    if not check:
        small.save(target, 'WEBP', lossless=True, exact=True, method=6)
    with Image.open(target) as decoded:
        assert decoded.size == small.size and decoded.convert('RGBA').tobytes() == small.tobytes(), target
    return {'image': target.name, 'bytes': target.stat().st_size,
            'sha256': hashlib.sha256(target.read_bytes()).hexdigest()}


def run(check=False, compact_only=False):
    before = after = 0
    for family, name in KINDS:
        path = ROOT / 'assets' / family / name / 'manifest.json'
        manifest = json.loads(path.read_text(encoding='utf-8'))
        source = path.parent / manifest['image']
        target = path.parent / 'character-atlas.webp'
        original = Image.open(source).convert('RGBA')
        if not check and not compact_only:
            original.save(target, 'WEBP', lossless=True, exact=True, method=6)
        decoded = Image.open(target).convert('RGBA')
        assert original.size == decoded.size
        assert original.tobytes() == decoded.tobytes(), name + ' RGBA pixels changed'
        record = {
            'image': target.name,
            'sha256': hashlib.sha256(target.read_bytes()).hexdigest(),
            'bytes': target.stat().st_size,
            'rgba_sha256': hashlib.sha256(decoded.tobytes()).hexdigest(),
            'source_sha256': hashlib.sha256(source.read_bytes()).hexdigest(),
        }
        assert record['source_sha256'] == manifest['sha256'], name + ' master changed'
        assert record['bytes'] < source.stat().st_size, name + ' repack is larger'
        if check:
            assert manifest.get('delivery') == record, name + ' delivery record is stale'
        else:
            manifest['delivery'] = record
        if family == 'tourists':
            # Same grid and exact walking/turning pixels; reaction rows arrive on request.
            movement = Image.new('RGBA', original.size)
            movement.paste(original.crop((0, 0, original.width, 10 * manifest['frame_size'][1])), (0, 0))
            movement_target = path.parent / 'movement-atlas.webp'
            if not check and not compact_only:
                movement.save(movement_target, 'WEBP', lossless=True, exact=True, method=6)
            decoded_movement = Image.open(movement_target).convert('RGBA')
            assert decoded_movement.size == movement.size
            assert decoded_movement.tobytes() == movement.tobytes(), name + ' movement pixels changed'
            movement_record = {
                'image': movement_target.name,
                'sha256': hashlib.sha256(movement_target.read_bytes()).hexdigest(),
                'bytes': movement_target.stat().st_size,
                'rgba_sha256': hashlib.sha256(decoded_movement.tobytes()).hexdigest(),
                'source_sha256': manifest['sha256'],
            }
            assert movement_record['bytes'] < record['bytes']
            if check:
                assert manifest.get('movement_delivery') == movement_record, name + ' movement delivery record is stale'
            else:
                manifest['movement_delivery'] = movement_record
        assert all(n % 2 == 0 for n in manifest['frame_size'])
        compact = {'compact_delivery': compact_delivery(original, path.parent / 'character-atlas-compact.webp', check)}
        assert compact['compact_delivery']['bytes'] < record['bytes']
        if family == 'tourists':
            compact['compact_movement_delivery'] = compact_delivery(movement, path.parent / 'movement-atlas-compact.webp', check)
            assert compact['compact_movement_delivery']['bytes'] < movement_record['bytes']
        if check:
            for key, value in compact.items():
                assert manifest.get(key) == value, name + ' stale ' + key
        else:
            manifest.update(compact)
            # Keep large per-frame registrations on their original single line.
            text = json.dumps(manifest, ensure_ascii=False, indent=2)
            if 'mouthPaint' in manifest:
                paint = manifest['mouthPaint']
                pretty = json.dumps(paint, ensure_ascii=False, indent=2).replace('\n', '\n  ')
                text = text.replace(pretty, json.dumps(paint, ensure_ascii=False, separators=(',', ':')))
            path.write_text(text + '\n', encoding='utf-8', newline='\n')
        before += source.stat().st_size
        after += target.stat().st_size
        print(f'PASS {name}: {source.stat().st_size} -> {target.stat().st_size} bytes; exact RGBA')
    assert after <= 10_100_000, 'accepted character delivery exceeds 10.1 MB'
    print(f'TOTAL {before} -> {after} bytes ({100 * (1 - after / before):.1f}% smaller)')


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--check', action='store_true')
    parser.add_argument('--compact-only', action='store_true', help='reuse full-size WebP files')
    args = parser.parse_args()
    run(args.check, args.compact_only)
