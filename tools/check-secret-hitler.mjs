// Run after build-level-pages.mjs, or with --live after Pages deployment.
import assert from 'node:assert/strict';
import {mkdirSync} from 'node:fs';
import {installedPlaywright, chromiumExecutable, serveDirectory} from './browser-harness.mjs';
import {silenceBrowserAudio} from './browser-diagnostics.mjs';
import {groups} from '../secret-hitler/events.js';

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
  await page.waitForFunction(() => document.querySelector('#offline').textContent.startsWith('Ready offline'), null, {timeout:60000});
  assert.equal(await page.evaluate(() => navigator.serviceWorker.controller?.scriptURL), url + 'sw.js');
  const files = await page.evaluate(async () => {
    const key = (await caches.keys()).find(key => key.startsWith('gs-secret-hitler-'));
    const cache = await caches.open(key);
    const files = await cache.keys();
    const german = files.filter(f => f.url.includes('/secret-hitler/de/'));
    const bytes = async list => (await Promise.all(list.map(async f => (await (await cache.match(f)).blob()).size))).reduce((a,b)=>a+b,0);
    return {count:files.length, bytes:await bytes(files), deCount:german.length, deBytes:await bytes(german)};
  });
  assert.equal(files.deCount,25);
  assert.ok(files.bytes - files.deBytes < 4000000);
  assert.ok(files.deBytes < 2500000);
  assert.equal(await page.evaluate(() => document.querySelector('audio').currentSrc), '');
  const manifest = await page.evaluate(async () => (await fetch('app.webmanifest')).json());
  assert.equal(manifest.display, 'standalone');
  assert.equal(new URL(manifest.start_url, url).href, url);
  await shot('opening');
  // No network after the first visit, including the first time each clip plays.
  await context.setOffline(true);
  await page.reload();
  await page.waitForFunction(() => document.querySelector('#cues').style.getPropertyValue('--pad-size'));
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
    assert.equal((await page.innerText('ol')).includes('raise your thumb'), count >= 7);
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
      await page.evaluate(() => {document.querySelector('audio').currentTime = 13;});
      await page.waitForFunction(text => document.querySelector('#caption').textContent.includes(text),count === 6 ? 'eye contact' : 'fist');
      if (count === 6) {
        await press('#reset');
        assert.equal(await page.innerText('#elapsed'),'0:00');
      } else {
        await page.evaluate(() => {document.querySelector('audio').currentTime = 62.7;});
        await page.waitForFunction(() => document.querySelector('#play').textContent.includes('Play again'));
      }
    }
  }
  await press('#settings');
  await shot('settings');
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
      for (const [width,height,size] of [[844,390,100],[320,640,100],[320,640,200]]) {
        await page.setViewportSize({width,height});
        await page.evaluate(n => {document.documentElement.style.fontSize=n+'%';},size);
        await press('.groups button');
        await fits();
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
    assert.equal(await page.innerText('#duration'), count === 5 ? '0:47' : '1:10');
    await page.evaluate(time => {document.querySelector('audio').currentTime = time;},count === 5 ? 14 : 27);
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
  await context.close();
  console.log(profile, files, 'offline reveals, controls, settings, 22 cues in EN and DE PASS');
}

try {
  await check(false);
  await check(true);
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
  await server?.close();
}
