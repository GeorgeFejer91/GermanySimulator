// Compare the public game with the exact Pages artifact, allowing CDN propagation.
import {readdirSync, readFileSync} from 'node:fs';
import {setTimeout as delay} from 'node:timers/promises';
import {resolve} from 'node:path';
import {voices, recordingPath, portrait} from '../secret-hitler/voices.js';

const root = resolve(process.argv[2] || 'output/site');
const origin = 'https://germanysimulator.de/';
function paintings(directory, suffix = '.webp') {
  return readdirSync(resolve(root, directory)).filter(name => name.endsWith(suffix))
    .map(name => directory + '/' + name);
}
// Include newly introduced modules and styles automatically, even when they
// are transitive imports rather than individual tags in the landing page.
const runtime = readdirSync(root, {withFileTypes:true})
  .filter(entry => entry.isFile() && /\.(?:m?js|css)$/.test(entry.name))
  .map(entry => entry.name);
const pending = new Map(['index.html', '3d.html', 'jury.html', ...runtime,
  ...readdirSync(resolve(root, 'secret-hitler')).map(name => 'secret-hitler/' + name),
  ...[...Object.keys(voices),'random','default'].map(key => portrait(key).slice(3)),
  ...Object.keys(voices).flatMap(id => ['en','de'].map(lang => recordingPath(id,lang,'preview').slice(3))),
  ...Object.keys(voices).flatMap(id => ['en','de'].flatMap(lang =>
    ['short','radio'].flatMap(edition => ['liberal','fascist'].map(key =>
      recordingPath(id, lang, key, edition).slice(3))))),
  'assets/characters/street/manifest.json', 'assets/voices/closeup-cues.js',
  'assets/models/open-l-gauge-nwagen/n-wagen-coach-compact.glb',
  ...['characters/borderPourer','characters/bayern','characters/alice','characters/merkel',
      'tourists/towelMan','tourists/towelWoman'].flatMap(dir=>[
    'assets/'+dir+'/manifest.json',...paintings('assets/'+dir,'-compact.webp')
  ]),
  ...paintings('assets/characters/street/detail'),
  'assets/characters/street/quiz-ruediger-schmidt/mouths-standing-v1.json',
  'assets/welcome-fax.webp', 'assets/fax-machine-paper-feed.mp3',
  ...['mespeak-core.js','voices/de.json','voices/en/en-us.json','License.txt']
    .map(file=>'assets/vendor/mespeak/2.0.7/'+file),
  ...paintings('assets/models/regional', '.glb'),
  ...paintings('assets/characters/closeups'),
  'For-AI/AUDIO-TEXT-LIBRARY.js', 'assets/voices/quiz-wrong-answer.mp3',
  'assets/buergeramt/speech/mouth-cues.js', 'assets/buergeramt/characters/mouth-profiles.json',
  ...paintings('assets/buergeramt/animation', '.json'),
  ...['knick/manifest', 'knick/phone-reactions-manifest', 'knick/phone-dismissal-manifest',
      'player-replies/spieler-hans-peter-mustermann-manifest'].flatMap(name =>
    JSON.parse(readFileSync('assets/voices/' + name + '.json')).clips
      .filter(clip => clip.renderer === 'omnivoice-rs').map(clip => clip.file)),
  ...JSON.parse(readFileSync('assets/voices/rasenwache/manifest.json')).clips.map(clip=>clip.file),
  ...paintings('assets/characters/neighbors', '-detail.webp'),
  ...paintings('assets/characters/portraits'), ...paintings('assets/quiz-characters'),
  'assets/buergeramt/characters/renter-detail.webp',
  'level-links.json',
  'assets/models/denkmal/kiesinger.glb', 'assets/tourists/towelMan/movement-atlas.webp']
  .map(file => [file, readFileSync(resolve(root, file))]));

for (let attempt = 1; pending.size && attempt <= 12; attempt++) {
  const check = async ([file, expected]) => {
    const url = new URL(file === 'index.html' ? '/' : file, origin);
    url.searchParams.set('release', process.env.GITHUB_SHA || String(Date.now()));
    try {
      const response = await fetch(url, {cache: 'no-store', signal: AbortSignal.timeout(15000)});
      if (!response.ok) throw Error('HTTP ' + response.status);
      const actual = Buffer.from(await response.arrayBuffer());
      if (!expected.equals(actual)) throw Error('different content');
      console.log('Verified', url.pathname, expected.length, 'bytes');
      pending.delete(file);
    } catch (error) {
      console.warn('Attempt', attempt, url.pathname, error.message);
    }
  };
  const batch = [...pending];
  while (batch.length) await Promise.all(batch.splice(0, 8).map(check));
  if (pending.size && attempt < 12) await delay(10000);
}
if (pending.size) throw Error('Unverified Pages files: ' + [...pending.keys()].join(', '));
