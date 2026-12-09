import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {denkmalProjectionAt, denkmalScanAt} from '../denkmal-hologram.js';

test('the Denkmal projects every portrait in sequence and wraps to the first', () => {
  const elapsedTimes = Array.from({length: 10}, (_, index) => index * 8_000);
  assert.deepEqual(elapsedTimes.map(time => denkmalProjectionAt(time, 8).index), [0, 1, 2, 3, 4, 5, 6, 7, 0, 1]);
});

test('the outgoing and incoming projections fade around a single identity switch', () => {
  assert.equal(denkmalProjectionAt(7_500, 5).strength, 1);
  assert.ok(denkmalProjectionAt(7_850, 5).strength < 0.7);
  assert.deepEqual(denkmalProjectionAt(8_000, 5), {index: 1, strength: 0});
  assert.ok(denkmalProjectionAt(8_150, 5).strength < 0.7);
  assert.deepEqual(denkmalProjectionAt(8_500, 5), {index: 1, strength: 1});
  assert.deepEqual(denkmalProjectionAt(8_000, 5, true), {index: 1, strength: 1});
});

test('the bust scans upward and turns gently around its front view', () => {
  const start = denkmalScanAt(0);
  const middle = denkmalScanAt(4_000);
  const end = denkmalScanAt(7_999);
  assert.ok(start.yaw < 0 && Math.abs(start.yaw) < Math.PI / 6);
  assert.equal(middle.yaw, 0);
  assert.ok(end.yaw > 0 && end.yaw < Math.PI / 6);
  assert.ok(denkmalScanAt(700).sweep > denkmalScanAt(300).sweep);
  assert.deepEqual(denkmalScanAt(8_000), start);
  assert.deepEqual(denkmalScanAt(4_000, true), {yaw: 0, sweep: -1});
});

test('opening the plaque starts at the active person and keeps each translation with its text', () => {
  const game = readFileSync(new URL('../game.js', import.meta.url), 'utf8');
  const library = readFileSync(new URL('../For-AI/AUDIO-TEXT-LIBRARY.js', import.meta.url), 'utf8');
  const profiles = game.slice(game.indexOf('const DENKMAL_PROFILES='), game.indexOf('const districtLots='));
  const interaction = game.slice(game.indexOf('function openDenkmalPlaque()'), game.indexOf('function interact(){'));
  const window = {Germany3D: {denkmalProfileIndex: 0}};
  runInNewContext(library, {window});
  const subtitleEnglish = new Map(Object.entries(window.GermanySimulatorAudioText.lines));
  const names = ['Kurt Georg Kiesinger', 'Alfons Goppel', 'Franz-Josef Röder', 'Helmut Lemke', 'Walter Bartram', 'Hans Egon Reinert', 'Hans Filbinger', 'Karl Carstens'];
  for (const [index, name] of names.entries()) {
    window.Germany3D.denkmalProfileIndex = index;
    let dialogue;
    const openDialogue = (_title, lines, _portrait, _done, _voice, subtitles) => { dialogue = {lines, subtitles}; };
    runInNewContext(profiles + interaction + 'openDenkmalPlaque();', {window, openDialogue, subtitleEnglish});
    assert.ok(dialogue.lines[0].startsWith(name));
    assert.ok(dialogue.subtitles[0].startsWith(name));
    assert.equal(dialogue.lines.length, 11);
    assert.equal(dialogue.subtitles.filter(Boolean).length, 11);
  }
});
