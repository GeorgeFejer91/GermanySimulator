import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import vm from 'node:vm';
import {fixedTakeAuthority, matchesProduction, runtimeBlock} from '../tools/curate-voice-library.mjs';

const read = file => JSON.parse(readFileSync(file, 'utf8'));
const cast = read('For-AI/VOICE-CAST.json');
const clips = ['knick/manifest', 'knick/phone-reactions-manifest', 'knick/phone-dismissal-manifest',
  'player-replies/spieler-hans-peter-mustermann-manifest']
  .flatMap(name => read('assets/voices/' + name + '.json').clips);
const ctx = {window:{}};
vm.runInNewContext(readFileSync('For-AI/AUDIO-TEXT-LIBRARY.js', 'utf8'), ctx);
const catalog = ctx.window.GermanySimulatorAudioText;

test('reviewed counter retakes bind only the replacement audio, words, actor and timing', () => {
  const seen = new Set();
  for (const clip of clips.filter(c => c.renderer === 'omnivoice-rs')) {
    const {voiceId, clipId, file} = clip;
    assert(!seen.has(clipId));
    seen.add(clipId);
    fixedTakeAuthority(cast, clip);
    assert(matchesProduction(cast, clip));
    assert.equal(cast.counterRetakes[voiceId][clipId].sha256, clip.sha256);
    assert.equal(clip.profileId, cast.productionVoices[voiceId].profileId);
    assert.equal(createHash('sha256').update(readFileSync(file)).digest('hex'), clip.sha256);
    assert.notEqual(clip.previousSha256, clip.sha256);
    const path = './' + file;
    assert.equal(catalog.recordedClip(voiceId, clip.text), path, clipId);
    const entry = catalog.recordings[path];
    assert.equal(entry.sha256, clip.sha256);
    assert.equal(entry.durationMs, Math.round(clip.durationSeconds * 1000));
    assert.equal(entry.english, clip.english);
    assert.deepEqual(JSON.parse(JSON.stringify(entry.wordCues)), clip.wordCues);
    assert.deepEqual(clip.wordCues.map(c => [c.word, c.charIndex]),
      [...clip.text.matchAll(/[\p{L}\p{N}_]+|§/gu)].map(m => [m[0], m.index]));
  }
  assert(seen.size > 0);
  assert.deepEqual([...seen].sort(), Object.values(cast.counterRetakes).flatMap(Object.keys).sort());
});

test('same-profile alternatives without the exact reviewed receipt cannot become counter recordings', () => {
  const runtime = {};
  vm.runInNewContext(runtimeBlock(cast) + ';this.accepts=productionClip;', runtime);
  for (const voiceId of ['amt-brunhilde-knick', 'spieler-hans-peter-mustermann']) {
    const c = clips.find(clip => clip.voiceId === voiceId && clip.renderer === 'omnivoice-rs');
    const entry = catalog.recordings['./' + c.file];
    assert(runtime.accepts(entry));
    for (const drift of [{sha256:c.previousSha256}, {renderer:cast.productionVoices[voiceId].renderer},
      {modelRevision:'other'}, {profileId:'other'}, {referenceSha256:'other'}, {processing:'other'}]) {
      assert(!runtime.accepts({...entry, ...drift}));
      assert(!matchesProduction(cast, {...c, ...drift}));
      assert.throws(() => fixedTakeAuthority(cast, {...c, ...drift}));
    }
    assert(!runtime.accepts({...entry, id:'other'}));
    for (const drift of [{text:c.text+' nicht'}, {asr:''}, {asrScriptPrompt:c.text}, {review:null},
      {wordCues:[]}, {decode:{eosReached:true}}, {integratedLufs:-24}, {truePeakDbtp:0},
      {preparation:{...c.preparation, tailMs:0}}, {rawSha256:'a'.repeat(64)}]) {
      assert.throws(() => fixedTakeAuthority(cast, {...c, ...drift}));
    }
  }
});
