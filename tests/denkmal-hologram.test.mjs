import {test} from 'node:test';
import assert from 'node:assert/strict';
import {denkmalProjectionAt} from '../denkmal-hologram.js';

test('the Denkmal projects every portrait in sequence and wraps to the first', () => {
  const elapsedTimes = [0, 8_000, 16_000, 24_000, 32_000, 40_000, 48_000];
  assert.deepEqual(elapsedTimes.map(time => denkmalProjectionAt(time, 5).index), [0, 1, 2, 3, 4, 0, 1]);
});

test('the outgoing and incoming projections fade around a single identity switch', () => {
  assert.equal(denkmalProjectionAt(7_500, 5).strength, 1);
  assert.ok(denkmalProjectionAt(7_850, 5).strength < 0.7);
  assert.deepEqual(denkmalProjectionAt(8_000, 5), {index: 1, strength: 0});
  assert.ok(denkmalProjectionAt(8_150, 5).strength < 0.7);
  assert.deepEqual(denkmalProjectionAt(8_500, 5), {index: 1, strength: 1});
  assert.deepEqual(denkmalProjectionAt(8_000, 5, true), {index: 1, strength: 1});
});
