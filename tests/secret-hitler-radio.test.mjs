import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {groups} from '../secret-hitler/events.js';
import {voices, sayings, recordingPath, portrait, validVoice, voicePicker} from '../secret-hitler/voices.js';
import {broadcasts, resultFirst} from '../secret-hitler/broadcasts.js';
import {radioLengths} from '../secret-hitler/timings.js';

const ids = ['five-six','seven-ten','sound-check',...groups.flatMap(g => g.events.map(e => e.id))];
const hosts = Object.keys(voices);
const file = path => readFileSync(new URL('../secret-hitler/' + path, import.meta.url));

test('every radio interlude has two texts and a matching edit point', () => {
  assert.equal(new Set(ids).size,25);
  assert.deepEqual(Object.keys(broadcasts).sort(),ids.toSorted());
  for (const id of ids) {
    assert.equal(broadcasts[id].length,2);
    for (const [i,lang] of ['en','de'].entries()) {
      assert.ok(broadcasts[id][i].length > 180,id);
      assert.ok(Number.isInteger(radioLengths[lang][id]) && radioLengths[lang][id] > 0,id);
    }
  }
  for (const id of ['liberal','fascist']) assert.ok(resultFirst.includes(id));
  for (const id of ['five-six','seven-ten','vote']) assert.ok(!resultFirst.includes(id));
});

test('random avoids the previous speaker and previous policy even across other announcements', () => {
  const pick = voicePicker();
  let prior = pick('fritz','liberal');
  for (let n=0; n<300; n++) {
    const other = pick('random','vote');
    assert.notEqual(other,prior);
    const next = pick('random',n % 3 === 0 ? 'liberal' : 'fascist');
    assert.ok(hosts.includes(next));
    assert.notEqual(next,prior);
    assert.notEqual(next,other);
    prior = next;
  }
  for (const voice of hosts) assert.equal(pick(voice,'liberal'),voice);
  assert.ok(validVoice('random'));
  for (const name of ['',null,false,{},'constructor','toString','__proto__']) assert.ok(!validVoice(name));
});

test('every portrait, translated preview and combination of speaker, edition and cue ships separately', () => {
  const hashes = new Set();
  const checkRecording = path => {
    const bytes = file(path);
    assert.ok(bytes.length > 3000,path);
    const digest = createHash('sha256').update(bytes).digest('hex');
    assert.ok(!hashes.has(digest),'Repeated MP3 at ' + path);
    hashes.add(digest);
  };
  for (const key of [...hosts,'random','default']) {
    const svg = file(portrait(key)).toString();
    assert.match(svg,/<path\b/i);
    assert.doesNotMatch(svg,/<(?:image|script|text)\b/i);
  }
  for (const key of hosts) {
    assert.ok(validVoice(key));
    assert.equal(sayings[key].length,2);
    for (const lang of ['en','de']) {
      checkRecording(recordingPath(key,lang,'preview'));
      for (const edition of ['short','radio']) {
        for (const id of ids) checkRecording(recordingPath(key,lang,id,edition));
      }
    }
  }
  assert.equal(hashes.size,hosts.length * 2 * (1 + 2 * ids.length));
});
