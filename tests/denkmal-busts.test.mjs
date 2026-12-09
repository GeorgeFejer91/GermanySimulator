import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {test} from 'node:test';

test('all Denkmal busts share the same pivot, height and local GPU-ready format', () => {
  const people = ['kiesinger', 'goppel', 'roeder', 'lemke', 'bartram', 'reinert', 'filbinger', 'carstens'];
  let total = 0;
  const shapes = new Set();
  for (const id of people) {
    const bytes = readFileSync(new URL(`../assets/models/denkmal/${id}.glb`, import.meta.url));
    total += bytes.length;
    assert.equal(bytes.toString('ascii', 0, 4), 'glTF', id);
    assert.equal(bytes.readUInt32LE(4), 2, id);
    assert.equal(bytes.readUInt32LE(8), bytes.length, id);
    const jsonLength = bytes.readUInt32LE(12);
    const gltf = JSON.parse(bytes.toString('utf8', 20, 20 + jsonLength));
    assert.equal(gltf.meshes.length, 1, id);
    assert.equal(gltf.meshes[0].primitives.length, 1, id);
    assert.equal(gltf.images?.length ?? 0, 0, id);
    assert.equal(gltf.extensionsRequired?.length ?? 0, 0, id);
    const {attributes, indices} = gltf.meshes[0].primitives[0];
    const positions = gltf.accessors[attributes.POSITION];
    const view = gltf.bufferViews[positions.bufferView];
    const bank = 28 + jsonLength + (view.byteOffset ?? 0) + (positions.byteOffset ?? 0);
    const shape = bytes.subarray(bank, bank + view.byteLength).toString('base64');
    assert.ok(!shapes.has(shape), id + ' has duplicate sculpt geometry');
    shapes.add(shape);
    assert.ok(attributes.NORMAL >= 0 && attributes.COLOR_0 >= 0, id);
    const {min, max} = gltf.accessors[attributes.POSITION];
    assert.ok(Math.abs(min[1]) < .018 && Math.abs(max[1] - 6) < .018, id);
    assert.ok(min[0] < 0 && max[0] > 0 && max[0] - min[0] < 6.5, id);
    assert.ok(max[2] - min[2] > 2, id);
    assert.ok(gltf.accessors[indices].count < 60_000, id);
  }
  assert.ok(total < 2_500_000, `asset set exceeded 2.5 MB: ${total}`);
});
