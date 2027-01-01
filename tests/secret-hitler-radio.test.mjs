import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {groups} from '../secret-hitler/events.js';
import {voices, sayings, recordingPath, portrait, validVoice, voicePicker} from '../secret-hitler/voices.js';
import {broadcasts, quickCheck} from '../secret-hitler/broadcasts.js';
import {revealTrack} from '../secret-hitler/timings.js';

const ids = ['five-six','seven-ten','sound-check',...groups.flatMap(g => g.events.map(e => e.id))];
const hosts = Object.keys(voices);
const file = path => readFileSync(new URL('../secret-hitler/' + path, import.meta.url));

test('both editions give the outcome immediately and finish voting on the signal', () => {
  assert.equal(new Set(ids).size,25);
  assert.deepEqual(Object.keys(broadcasts).sort(),ids.slice(2).sort());
  const short = Object.fromEntries(groups.flatMap(g => g.events.map(e => [e.id,[e.line,e.deLine]])));
  short['sound-check'] = quickCheck;
  for (const lines of [short,broadcasts]) {
    for (const id of ids.slice(2)) {
      assert.equal(lines[id].length,2);
      for (const text of lines[id]) assert.ok(text.length > 0 && text.length <= 120,id);
    }
    assert.match(lines.vote[0],/Three, two, one, show!$/);
    assert.match(lines.vote[1],/Drei, zwei, eins, aufdecken!$/);
    assert.match(lines.liberal[0],/^(A )?Liberal policy/);
    assert.match(lines.liberal[1],/^Liberales Gesetz/);
    assert.match(lines.fascist[0],/^(A )?Fascist policy/);
    assert.match(lines.fascist[1],/^Faschistisches Gesetz/);
  }
});

test('the two reveal sizes keep distinct instructions and silent action windows', () => {
  for (const lang of ['en','de']) for (const edition of ['short','radio']) {
    for (const count of [5,6,7,8,9,10]) {
      const {file,cues,seconds} = revealTrack(count,lang,edition);
      assert.equal(file,count < 7 ? 'five-six' : 'seven-ten');
      assert.ok(seconds / .85 <= 20);
      assert.equal(cues[0][0],0);
      assert.equal(cues.some(([,text]) => /thumb|Daumen/i.test(text)),count >= 7);
      assert.ok(cues.at(-3)[2] >= 2.8);
      assert.ok(cues.at(-2)[2] >= 1.2);
      assert.match(cues.at(-2)[1],/shut|Augen zu/);
      assert.match(cues.at(-1)[1],/Everyone, eyes open|Alle Augen auf/);
      for (const [i,[start,text,pause]] of cues.entries()) {
        assert.ok(text && start + pause < (cues[i+1]?.[0] ?? seconds));
      }
    }
  }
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
