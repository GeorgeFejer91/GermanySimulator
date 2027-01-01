// Run after build-level-pages.mjs, or with --live after Pages deployment.
import assert from 'node:assert/strict';
import {mkdirSync, readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {installedPlaywright, chromiumExecutable, serveDirectory} from './browser-harness.mjs';
import {silenceBrowserAudio} from './browser-diagnostics.mjs';
import {groups} from '../secret-hitler/events.js';
import {voices, recordingPath, portrait, sayings} from '../secret-hitler/voices.js';
import {broadcasts} from '../secret-hitler/broadcasts.js';
import {revealTrack} from '../secret-hitler/timings.js';

const live = process.argv.includes('--live');
const folder = 'output/secret-hitler/' + (live ? 'live' : 'package');
mkdirSync(folder, {recursive:true});
const {chromium, devices} = installedPlaywright();
const browser = await chromium.launch({executablePath:chromiumExecutable(chromium), headless:true, args:['--mute-audio']});
const server = live ? null : await serveDirectory('output/site');
const url = (server?.url ?? 'https://germanysimulator.de') + '/secret-hitler/';
const errors = [];

async function check(mobile) {
  const profile = mobile ? 'android' : 'desktop';
  const context = await browser.newContext(mobile ? devices['Pixel 7'] : {viewport:{width:1360,height:820}});
  await context.addInitScript(silenceBrowserAudio);
  const page = await context.newPage();
  page.setDefaultTimeout(10000);
  page.on('pageerror', e => errors.push(e.message));
  const shot = name => page.screenshot({path:folder + '/' + profile + '-' + name + '.png',fullPage:true});
  const press = selector => mobile ? page.tap(selector) : page.click(selector);
  const pick = async id => {
    await press('#voice');
    await press('#portraits [data-voice="' + id + '"]');
    await press('#station form button');
  };
  const playing = file => page.waitForFunction(name => {
    const audio = document.querySelector('audio');
    return audio.muted && !audio.paused && audio.currentTime > 0 && audio.currentSrc.endsWith('/' + name + '.mp3');
  }, file);
  const fits = async () => {
    const result = await page.evaluate(() => {
      const bad = [...document.querySelectorAll('body, dialog[open], button, summary, select, #roles, .stretch, .players, .masthead, nav, #caption, .announcement')]
        .filter(el => el.clientWidth && el.scrollWidth > el.clientWidth + 2);
      return bad.map(el => [el.tagName,el.id,el.className,el.clientWidth,el.scrollWidth]);
    });
    assert.deepEqual(result, []);
  };
  const response = await page.goto(url);
  assert.equal(response.status(), 200);
  await page.waitForFunction(() => document.querySelector('#cues').style.getPropertyValue('--pad-size'));
  await page.waitForFunction(() => document.querySelector('#offline').textContent.startsWith('Ready offline'), null, {timeout:240000});
  assert.equal(await page.evaluate(() => navigator.serviceWorker.controller?.scriptURL), url + 'sw.js');
  const files = await page.evaluate(async () => {
    const key = (await caches.keys()).find(key => key.startsWith('gs-secret-hitler-'));
    const cache = await caches.open(key);
    const files = await cache.keys();
    const german = files.filter(f => f.url.includes('/de/'));
    const bytes = async list => (await Promise.all(list.map(async f => (await (await cache.match(f)).blob()).size))).reduce((a,b)=>a+b,0);
    return {count:files.length, bytes:await bytes(files), deCount:german.length, deBytes:await bytes(german)};
  });
  assert.equal(files.deCount,51 * Object.keys(voices).length);
  // Keep the per-announcer offline cost bounded as the cast grows.
  assert.ok(files.bytes < 14e6 * Object.keys(voices).length);
  assert.equal(await page.evaluate(() => document.querySelector('audio').currentSrc), '');
  const manifest = await page.evaluate(async () => (await fetch('app.webmanifest')).json());
  assert.equal(manifest.display, 'standalone');
  assert.equal(new URL(manifest.start_url, url).href, url);
  await shot('opening');
  // No network after the first visit, including the first time each clip plays.
  await context.setOffline(true);
  await page.reload();
  await page.waitForFunction(() => document.querySelector('#cues').style.getPropertyValue('--pad-size'));
  const paths = Object.keys(voices).flatMap(name => ['en','de'].flatMap(lang =>
    ['short','radio'].flatMap(edition => [...Object.keys(broadcasts),'five-six','seven-ten']
      .map(id => recordingPath(name,lang,id,edition)))));
  assert.equal(new Set(paths).size, 100 * Object.keys(voices).length);
  paths.push(...Object.keys(voices).flatMap(name => ['en','de'].map(lang => recordingPath(name,lang,'preview'))),
    ...[...Object.keys(voices), 'random', 'default'].map(portrait));
  // Compare the actual offline responses, including installed public media, with the local release.
  const tracks = [5,7].map(count => revealTrack(count,'en','short'));
  const hashes = await page.evaluate(async ({list,tracks}) => {
    const hashes = {};
    const decoder = new OfflineAudioContext(1,1,24000);
    for (let i=0; i<list.length; i+=8) {
      await Promise.all(list.slice(i,i+8).map(async path => {
        const res = await fetch(path);
        if (!res.ok) throw Error(path + ' returned ' + res.status);
        const bytes = await res.arrayBuffer();
        const digest = await crypto.subtle.digest('SHA-256',bytes);
        if (path.endsWith('.mp3')) {
          const decoded = await decoder.decodeAudioData(bytes);
          const {duration,sampleRate} = decoded;
          const reveal = tracks.find(track => path.endsWith('/' + track.file + '.mp3'));
          if (duration < .5 || duration / .85 > 20 || (!reveal && duration > 8)) {
            throw Error(path+' duration '+duration);
          }
          if (reveal) {
            if (Math.abs(duration - reveal.seconds) > .06) throw Error(path+' reveal length '+duration);
            const samples = decoded.getChannelData(0);
            for (const [j,[start,,pause]] of reveal.cues.entries()) {
              const end = reveal.cues[j+1]?.[0] ?? duration;
              const speech = samples.subarray(start*sampleRate, (end-pause)*sampleRate);
              if (!speech.some(x => Math.abs(x) > .05)) throw Error(path+' missing cue '+j);
              if (!pause) continue;
              // Tolerate codec delay at each edge, never speech in the action window.
              const rest = samples.subarray((end-pause+.06)*sampleRate,(end-.06)*sampleRate);
              if (rest.some(x => Math.abs(x) > .01)) throw Error(path+' missing pause '+j);
            }
          }
        }
        hashes[path] = Array.from(new Uint8Array(digest), b => b.toString(16).padStart(2,'0')).join('');
      }));
    }
    return hashes;
  }, {list:paths,tracks});
  for (const path of paths) {
    const digest = createHash('sha256').update(readFileSync(new URL('../secret-hitler/'+path,import.meta.url))).digest('hex');
    assert.equal(hashes[path],digest,path);
  }
  await press('[data-id="liberal"]');
  await playing('radio/guenther/liberal');
  assert.equal(await page.textContent('#on-air'), voices.guenther);
  assert.equal(await page.textContent('.announcement'),broadcasts.liberal[0]);
  await press('[data-id="liberal"]');
  await press('#settings');
  assert.equal(await page.inputValue('#edition'),'radio');
  for (const lang of ['en','de']) {
    const selector = '#spoken-language button[lang="' + lang + '"]';
    await press(selector);
    assert.equal(await page.getAttribute(selector,'aria-pressed'),'true');
    assert.equal(await page.getAttribute('#language button[lang="'+lang+'"]','aria-pressed'),'true');
    assert.equal(await page.locator('#spoken-language .flag:visible').count(),2);
    assert.equal(await page.locator('#spoken-language .tick:visible').count(),1);
    await press('#voice');
    for (const [key,label] of Object.entries(voices)) {
      const selector = '#portraits [data-voice="' + key + '"]';
      assert.equal(await page.textContent(selector),'');
      assert.equal(await page.getAttribute(selector,'aria-label'),label);
      await press(selector);
      await playing(recordingPath(key,lang,'preview').split('/secret-hitler/')[1].slice(0,-4));
      assert.equal(await page.textContent('#air-name'),label);
      assert.equal(await page.textContent('#saying'),sayings[key][lang === 'de' ? 1 : 0]);
      assert.equal(await page.locator('#portraits [aria-pressed=true]').count(),1);
      await fits();
    }
    await page.keyboard.press('Escape');
    await page.waitForFunction(() => document.querySelector('audio').paused && document.activeElement.id === 'voice');
  }
  await pick('random');
  await page.selectOption('#voice-target','nominate');
  await press('#voice');
  await press('[data-voice="fritz"]');
  await playing('fritz/de/preview');
  assert.match(await page.textContent('#saying'), /Miete zahlt/);
  await press('[data-voice="horst"]');
  await playing('horst/de/preview');
  assert.equal(await page.locator('#portraits img').count(),Object.keys(voices).length + 2);
  await fits();
  await shot('voices-de');
  await press('#station form button');
  await press('#preferences form button');
  await page.reload();
  await page.waitForSelector('#language [lang="de"][aria-pressed=true]');
  let prior = '';
  for (const id of ['liberal','fascist','fascist','liberal']) {
    await press('[data-id="nominate"]');
    await playing('radio/horst/de/nominate');
    const button = '[data-id="' + id + '"]';
    await press(button);
    await page.waitForFunction(id => {
      const el = document.querySelector('audio');
      return !el.paused && el.currentTime>0 && el.currentSrc.endsWith('/de/'+id+'.mp3');
    },id);
    const name = await page.textContent('#on-air');
    assert.ok(Object.values(voices).includes(name));
    assert.notEqual(name,prior);
    prior = name;
    await press(button);
  }
  await press('#settings');
  await press('#reset-voices');
  await pick('wolfram');
  await press('#spoken-language [lang=en]');
  await press('#preferences form button');
  await press('#opening');
  await press('input[value="5"]');
  await press('#play');
  await playing('radio/wolfram/five-six');
  await page.evaluate(() => {document.querySelector('audio').currentTime = 6;});
  await page.waitForFunction(() => document.querySelector('#caption').textContent.includes('Find each other'));
  await press('#play');
  await press('#settings');
  for (const id of ['voice','voice-target','edition']) assert.ok(await page.isDisabled('#'+id));
  assert.equal(await page.locator('#spoken-language button:disabled').count(),2);
  await press('#preferences form button');
  await press('#reset');
  await press('#events');
  await press('#settings');
  await page.selectOption('#edition','short');
  await pick('original');
  await press('#preferences form button');
  for (const id of ['liberal', 'fascist']) {
    const selector = '[data-id="' + id + '"]';
    for (let i=0; i<2; i++) {
      await press(selector);
      await playing(id);
      if (i===0) await shot(id);
      await page.waitForSelector(selector + '[aria-pressed=false]');
    }
  }
  await press('#opening');
  await page.waitForFunction(() => document.querySelector('#caption').style.minHeight);
  const probe = await page.evaluate(async () => {
    const response = await fetch('../assets/secret-hitler/vote.mp3', {headers:{Range:'bytes=0-1'}});
    return [response.status, (await response.blob()).size];
  });
  assert.deepEqual(probe,[206,2]);
  if (!mobile) {
    await page.focus('input[value="5"]');
    await page.keyboard.press('ArrowRight');
    assert.equal(await page.inputValue('input:checked'),'6');
    await page.focus('#script');
    await page.keyboard.press('Enter');
    await page.keyboard.press('Escape');
    assert.ok(await page.locator('#script').evaluate(el => el === document.activeElement));
  }
  for (const [i, liberals] of [3,4,4,5,5,6].entries()) {
    const count = i + 5;
    await press(`input[value="${count}"]`);
    const fascists = count - liberals - 1;
    assert.deepEqual(await page.locator('#roles span').allTextContents(),
      [liberals+' Liberals',fascists+(fascists === 1 ? ' Fascist' : ' Fascists'),'1 Hitler']);
    await press('#script');
    assert.equal((await page.innerText('ol')).includes('Thumb up'), count >= 7);
    await press('#transcript button');
    if (count === 6 || count === 7) {
      await press('#check');
      await playing('sound-check');
      await press('#play');
      await playing(count === 6 ? 'five-six' : 'seven-ten');
      assert.ok(await page.isDisabled('#events'));
      assert.ok(await page.isDisabled('input:checked'));
      await press('#play');
      await page.waitForFunction(() => document.querySelector('#play').textContent.includes('Resume'));
      await press('#play');
      await playing(count === 6 ? 'five-six' : 'seven-ten');
      await page.evaluate(() => {document.querySelector('audio').currentTime = 8;});
      await page.waitForFunction(text => document.querySelector('#caption').textContent.includes(text),count === 6 ? 'Find each other' : 'Other Fascists');
      if (count === 6) {
        await press('#reset');
        assert.equal(await page.innerText('#elapsed'),'0:00');
      } else {
        await page.evaluate(() => {
          const audio = document.querySelector('audio');
          audio.currentTime = audio.duration - .3;
        });
        await page.waitForFunction(() => document.querySelector('#play').textContent.includes('Play again'));
      }
    }
  }
  await press('#settings');
  await shot('settings');
  await press('summary:has-text("Speed")');
  assert.ok(await page.isVisible('#spoken-language button[lang=de]'));
  await page.selectOption('#speed','0.85');
  await press('#guard');
  await press('summary:has-text("Install")');
  assert.equal(await page.locator('details[open]').count(),1);
  await press('#preferences form button');
  await page.reload();
  await page.waitForSelector('#opening:enabled');
  assert.equal(await page.inputValue('input:checked'),'10');
  await shot('soundboard');
  await press('#cues button');
  await playing('nominate');
  assert.ok(await page.isDisabled('#cues button:nth-child(2)'));
  assert.equal(await page.evaluate(() => document.querySelector('audio').playbackRate),0.85);
  await press('#cues button');
  await press('#settings');
  await press('summary:has-text("Speed")');
  await press('#guard');
  await press('#preferences form button');
  async function checkBoard(de) {
    let tested = 0;
    for (const group of groups) {
      await press('.groups button:text-is("' + (de ? group.deName : group.name) + '")');
      await fits();
      for (const event of group.events) {
        const selector = '[data-id="' + event.id + '"]';
        assert.equal(await page.locator(selector + ' svg path').count(),1);
        await press(selector);
        await playing((de ? 'de/' : '') + event.id);
        if (de && ['liberal', 'fascist'].includes(event.id)) await shot('de-'+event.id);
        assert.equal(await page.textContent(selector),de ? event.deLabel : event.label);
        assert.equal(await page.innerText('.announcement'),de ? event.deLine : event.line);
        assert.equal(await page.locator('.pads [aria-pressed=true]').count(),1);
        tested++;
      }
      await press('.pads [aria-pressed=true]');
      assert.equal(await page.evaluate(() => document.querySelector('audio').paused),true);
    }
    assert.equal(tested,22);
    if (mobile) {
      const original = page.viewportSize();
      for (const [width,height,size] of [[844,390,100],[384,724,100],[320,640,100],[320,640,200]]) {
        await page.setViewportSize({width,height});
        await page.evaluate(n => {document.documentElement.style.fontSize=n+'%';},size);
        await press('.groups button');
        await fits();
        if (size === 100) {
          const top = () => page.locator('[data-id="chaos"]').evaluate(el => el.getBoundingClientRect().top + scrollY);
          const initial = await top();
          await press('[data-id="chaos"]');
          await playing(de ? 'de/chaos' : 'chaos');
          assert.ok(Math.abs(await top() - initial) < 1, 'Caption moved controls at '+width);
          await press('[data-id="chaos"]');
        }
        if (de) await shot('de-board-'+width+'-'+size);
        await press('#settings');
        await fits();
        await shot((de ? 'de-' : '')+'settings-'+width+'-'+size);
        await press('#preferences form button');
        await press('#opening');
        await fits();
        await page.locator('#caption').evaluate(el => {
          el.textContent = 'Überprüft eure Parteizugehörigkeit und gebt die Präsidentschaftskandidatur weiter. Check your party membership card and pass the presidential placard.';
        });
        await fits();
        await press('#events');
      }
      await page.setViewportSize(original);
      await page.evaluate(() => {document.documentElement.style.fontSize = '';});
    }
  }

  const english = '#language button[lang="en"]';
  const german = '#language button[lang="de"]';
  assert.equal(await page.getAttribute(english,'aria-pressed'),'true');
  await checkBoard(false);
  await press('.groups button:last-child');
  await press(german);
  assert.equal(await page.textContent('.groups [aria-pressed=true]'),groups.at(-1).deName);
  await page.reload();
  await page.waitForSelector(german+'[aria-pressed=true]');
  assert.equal(await page.getAttribute('html','lang'),'de');
  assert.equal(await page.inputValue('input:checked'),'10');
  assert.equal(await page.inputValue('#speed'),'0.85');
  await page.waitForFunction(() => document.querySelector('#offline').textContent.startsWith('Offline verfügbar'));
  await shot('de-opening');
  await press('#settings');
  assert.equal(await page.textContent('#settings-title'),'Einstellungen');
  await shot('de-settings');
  await press('#preferences form button');
  await checkBoard(true);
  await press('#opening');
  await press('#check');
  await playing('de/sound-check');
  for (const count of [5,7]) {
    await press(`input[value="${count}"]`);
    assert.deepEqual(await page.locator('#roles span').allTextContents(),
      count === 5 ? ['3 Liberale','1 Faschist','1 Hitler'] : ['4 Liberale','2 Faschisten','1 Hitler']);
    await press('#script');
    assert.equal((await page.innerText('ol')).includes('Daumen'), count === 7);
    await press('#transcript button');
    await press('#play');
    await playing(count === 5 ? 'de/five-six' : 'de/seven-ten');
    assert.ok(await page.isDisabled(english));
    assert.equal(await page.innerText('#duration'), '0:20');
    assert.ok(Math.abs((await page.locator('audio').evaluate(a => a.duration)) - revealTrack(count,'de','short').seconds) < .1);
    await page.evaluate(() => {document.querySelector('audio').currentTime = 8;});
    await page.waitForFunction(text => document.querySelector('#caption').textContent.includes(text),count === 5 ? 'einander' : 'Daumen');
    await press('#play');
    await page.waitForFunction(() => document.querySelector('#play').textContent.includes('Fortsetzen'));
    assert.ok(await page.isDisabled(english));
    await shot('de-reveal-'+count);
    await press('#reset');
    assert.ok(await page.isEnabled(english));
  }
  await press('#events');
  await press('[data-id="liberal"]');
  await playing('de/liberal');
  await press(english);
  assert.equal(await page.evaluate(() => document.querySelector('audio').paused),true);
  assert.equal(await page.getAttribute('html','lang'),'en');
  assert.equal(await page.inputValue('input:checked'),'7');
  await press('[data-id="fascist"]');
  await playing('fascist');
  await page.goto(url+'settings.html');
  await page.waitForSelector('#preferences[open]');
  assert.equal(await page.getAttribute('#spoken-language [lang=en]','aria-pressed'),'true');
  await press('#spoken-language [lang=de]');
  assert.equal(await page.textContent('#settings-title'),'Einstellungen');
  await page.keyboard.press('Escape');
  await page.reload();
  await page.waitForSelector('#preferences[open] #spoken-language [lang=de][aria-pressed=true]');
  await context.close();
  console.log(profile, files, 'verified',paths.length,'media files, offline reveals, controls, settings, 22 cues in EN and DE PASS');
}

try {
  // Exercise the generated direct entry without a worker serving the cached index.
  const direct = await browser.newContext({viewport:{width:384,height:724},hasTouch:true,serviceWorkers:'block'});
  await direct.addInitScript(silenceBrowserAudio);
  const page = await direct.newPage();
  page.on('pageerror', e => errors.push(e.message));
  assert.equal((await page.goto(url+'settings.html')).status(),200);
  await page.waitForSelector('#preferences[open] #spoken-language [lang=en][aria-pressed=true]');
  await page.tap('#spoken-language [lang=de]');
  assert.equal(await page.textContent('#settings-title'),'Einstellungen');
  assert.equal(await page.textContent('[data-id=liberal]'),'Liberales Gesetz');
  await page.reload();
  await page.waitForSelector('#preferences[open] #spoken-language [lang=de][aria-pressed=true]');
  await page.tap('#preferences form button');
  await page.route('**/liberal.mp3', route => route.abort());
  await page.tap('[data-id="liberal"]');
  await page.waitForFunction(text => document.querySelector('#status').textContent.includes(text), broadcasts.liberal[1]);
  assert.equal(await page.locator('audio').evaluate(audio => audio.paused),true);
  await direct.close();
  await check(false);
  await check(true);
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
  await server?.close();
}
