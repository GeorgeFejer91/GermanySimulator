import {groups} from './events.js';
import {voices, validVoice, voicePicker, recordingPath, portrait, sayings} from './voices.js';
import {broadcasts, quickCheck} from './broadcasts.js';
import {revealTrack} from './timings.js';

const $ = selector => document.querySelector(selector);
const audio = $('audio');
const players = $('fieldset');
const play = $('#play');
const check = $('#check');
const reset = $('#reset');
const caption = $('#caption');
const intro = caption.textContent;
const deIntro = 'Seht euch heimlich eure Rolle an und startet dann die Ansage.';
const progress = $('progress');
const status = $('#status');
const time = seconds => Math.floor(seconds / 60) + ':' + String(Math.floor(seconds % 60)).padStart(2, '0');
let track, mode = 'idle', cue = null;
const pads = $('#cues');
const speed = $('#speed');
const captions = $('#captions');
const guard = $('#guard');
const settingsKey = 'secret-hitler.preferences';

const languageMenu = $('#spoken-language');
const languages = document.querySelectorAll('#language button, #spoken-language button');
const edition = $('#edition');
const editionSwitch = $('#edition-switch');
const target = $('#voice-target');
const voice = $('#voice');
const station = $('#station');
const portraits = $('#portraits');
const resetVoices = $('#reset-voices');
const pick = voicePicker();
const audition = voicePicker();
const events = groups.flatMap(group => group.events);
const targets = ['five-six', 'seven-ten', 'sound-check', ...events.map(e => e.id)];
let defaultVoice = 'guenther';
edition.value = 'radio';
const overrides = new Map();
let language = 'en';
const t = (en, de) => language === 'de' ? de : en;
const labelFor = event => t(event.label, event.deLabel);
const lineFor = event => edition.value === 'radio' ? t(...broadcasts[event.id]) : t(event.line, event.deLine);
const soundCheck = () => t(...(edition.value === 'radio' ? broadcasts['sound-check'] : quickCheck));

function savePreferences() {
  const values = {language, edition: edition.value, defaultVoice, overrides: Object.fromEntries(overrides),
    speed: speed.value, captions: captions.checked, guard: guard.checked, count: $('input:checked').value};
  try { localStorage.setItem(settingsKey, JSON.stringify(values)); } catch { /* Session only */ }
}
try {
  const saved = JSON.parse(localStorage.getItem(settingsKey) || '{}');
  if (saved.language === 'de') language = 'de';
  if (saved.edition === 'short') edition.value = 'short';
  if (validVoice(saved.defaultVoice)) defaultVoice = saved.defaultVoice;
  for (const id of targets) {
    if (validVoice(saved.overrides?.[id])) overrides.set(id, saved.overrides[id]);
  }
  if (['0.85', '1', '1.15'].includes(saved.speed)) speed.value = saved.speed;
  captions.checked = saved.captions !== false;
  guard.checked = saved.guard === true;
  const count = [...players.querySelectorAll('input')].find(input => input.value === saved.count);
  if (count) count.checked = true;
} catch { /* Default preferences */ }
const voiceName = key => key === 'random' ? t('Random', 'Zufall') : voices[key];
const selectedVoice = () => target.value ? overrides.get(target.value) || '' : defaultVoice;

function showVoices() {
  const choice = selectedVoice();
  const label = choice ? voiceName(choice) : t('Default', 'Standard') + ' · ' + voiceName(defaultVoice);
  voice.querySelector('img').src = portrait(choice);
  $('#voice-name').textContent = label;
  for (const menu of [edition, target]) menu.nextElementSibling.textContent = menu.selectedOptions[0].text;
  editionSwitch.setAttribute('aria-pressed', String(edition.value === 'radio'));
  editionSwitch.textContent = edition.value === 'radio' ? t('Cabaret', 'Kabarett') : t('Brief', 'Kurz');
  resetVoices.hidden = !overrides.size;
  $('#voice-note').textContent = (choice || defaultVoice) === 'random'
    ? t('Random changes the voice each time. Consecutive policies use different voices.',
        'Zufall wechselt die Stimme bei jeder Ansage. Zwei Gesetze in Folge haben verschiedene Stimmen.')
    : overrides.size
      ? t('Individual voice settings', 'Einzelne Stimmzuweisungen') + ' · ' + overrides.size
      : t('Tap the portrait to choose a voice. Pick an announcement to set its own.',
          'Porträt antippen und Stimme wählen. Jede Ansage kann einen eigenen Sprecher haben.');
}

voice.onclick = () => {
  $('#radio-target').textContent = target.selectedOptions[0].text;
  $('#air-name').textContent = $('#voice-name').textContent;
  $('#saying').textContent = t('Tap a portrait to select and hear it.', 'Ein Porträt antippen zum Auswählen und Anhören.');
  const keys = [...Object.keys(voices), 'random'];
  if (target.value) keys.push('');
  portraits.replaceChildren(...keys.map(key => {
    const button = document.createElement('button');
    button.type = 'button';
    button.dataset.voice = key;
    button.title = key ? voiceName(key) : t('Use default', 'Standard übernehmen');
    button.setAttribute('aria-label', button.title);
    button.setAttribute('aria-pressed', String(key === selectedVoice()));
    const image = new Image(76,76);
    image.alt = '';
    image.src = portrait(key);
    button.append(image);
    button.onclick = () => {
      if (!target.value) defaultVoice = key;
      else if (key) overrides.set(target.value, key);
      else overrides.delete(target.value);
      for (const option of portraits.children) option.setAttribute('aria-pressed', String(option === button));
      showVoices();
      savePreferences();
      start('preview');
    };
    return button;
  }));
  station.showModal();
  portraits.querySelector('[aria-pressed=true]').focus({preventScroll:true});
};
station.onclose = () => {
  if (mode === 'preview') clear();
  voice.focus({preventScroll:true});
};

function showTargets() {
  const id = target.value;
  const labels = [
    t('Default for all', 'Standard für alle'),
    t('Reveal · 5–6 players', 'Rollenrunde · 5–6 Spieler'),
    t('Reveal · 7–10 players', 'Rollenrunde · 7–10 Spieler'),
    t('Sound check', 'Tontest'), ...events.map(labelFor)
  ];
  target.replaceChildren(...['', ...targets].map((key, i) => new Option(labels[i], key)));
  target.value = id;
  showVoices();
}

$('#preferences').onchange = ({target: menu}) => {
  if (menu === edition) {
    showVoices();
    selectPlayers();
  }
  if (menu === target) showVoices();
  audio.defaultPlaybackRate = audio.playbackRate = Number(speed.value);
  update();
  savePreferences();
};
editionSwitch.onclick = () => {
  edition.value = edition.value === 'radio' ? 'short' : 'radio';
  edition.dispatchEvent(new Event('change', {bubbles:true}));
};
resetVoices.onclick = () => {
  if (mode === 'preview') clear();
  overrides.clear();
  showVoices();
  savePreferences();
  voice.focus();
};

function selectPlayers() {
  const count = Number($('input:checked').value);
  const fascists = Math.floor((count - 3) / 2);
  track = revealTrack(count, language, edition.value);
  const roles = [
    `${count - fascists - 1} ${t('Liberals', 'Liberale')}`,
    fascists === 1 ? t('1 Fascist', '1 Faschist') : `${fascists} ${t('Fascists', 'Faschisten')}`,
    '1 Hitler'
  ];
  $('#roles').replaceChildren(...roles.map(role => {
    const span = document.createElement('span');
    span.textContent = role;
    return span;
  }));
  $('#script-count').textContent = count + t(' players', ' Spieler');
  progress.max = track.seconds;
  clear();
}

function showScript() {
  $('ol').replaceChildren(...track.cues.map(([, text, pause]) => {
    const li = document.createElement('li');
    li.textContent = text;
    if (pause) {
      const note = document.createElement('small');
      const seconds = (pause / Number(speed.value)).toLocaleString(language, {maximumFractionDigits: 1});
      note.textContent = `Pause · ${seconds} s`;
      li.append(note);
    }
    return li;
  }));
  $('#transcript').showModal();
}

function update() {
  const active = mode === 'narration';
  const finished = mode === 'ended';
  const playing = active && !audio.paused;
  players.disabled = active;
  for (const button of languages) button.disabled = active;
  for (const control of [edition, editionSwitch, target, voice, resetVoices]) control.disabled = active;
  voice.disabled = active || (!!cue && guard.checked);
  $('#events').disabled = active;
  check.hidden = active;
  reset.hidden = !active;
  check.querySelector('span').textContent = mode === 'test' ? t('Stop test', 'Test stoppen') : t('Test sound', 'Tontest');
  play.querySelector('span').textContent = playing ? 'Pause' : active ? t('Resume', 'Fortsetzen')
    : finished ? t('Play again', 'Wiederholen') : t('Start narration', 'Ansage starten');
  play.querySelector('path').setAttribute('d', playing ? 'M5 3h5v18H5zM14 3h5v18h-5z' : 'M5 3 21 12 5 21Z');
  const seconds = active ? audio.currentTime : finished ? track.seconds : 0;
  progress.value = seconds;
  const rate = Number(speed.value);
  const duration = time(Math.ceil(track.seconds / rate));
  $('#duration').textContent = duration;
  $('#elapsed').textContent = finished ? duration : time(seconds / rate);
  const line = active ? track.cues.findLast(([start]) => start <= seconds)[1]
    : mode === 'test' ? soundCheck() : finished ? t('Begin nominations.', 'Jetzt nominieren!') : t(intro, deIntro);
  const revealText = !captions.checked && (active || mode === 'test') ? t('Listen to the narrator.', 'Hört auf die Ansage.') : line;
  if (caption.textContent !== revealText) caption.textContent = revealText;
  if (!$('#board').hidden) {
    for (const tab of $('.groups').children) tab.disabled = !!cue && guard.checked;
    for (const button of document.querySelectorAll('.pads button')) {
      const current = cue?.id === button.dataset.id;
      button.setAttribute('aria-pressed', String(current));
      button.disabled = !!cue && !current && guard.checked;
    }
    const message = cue ? (captions.checked ? lineFor(cue) : labelFor(cue)) : '';
    if ($('.announcement').textContent !== message) $('.announcement').textContent = message;
  }
}

function clear() {
  mode = 'idle';
  cue = null;
  $('#on-air').hidden = true;
  audio.pause();
  audio.removeAttribute('src');
  audio.load();
  status.textContent = '';
  update();
}

async function start(next, event = null) {
  if (mode !== next || event || next === 'preview') {
    clear();
    mode = next;
    cue = event;
    const id = cue?.id || (mode === 'narration' ? track.file : mode === 'preview' ? 'preview' : 'sound-check');
    const speaker = mode === 'preview'
      ? audition(selectedVoice() || defaultVoice, id)
      : pick(overrides.get(id) || defaultVoice, id);
    if (mode === 'preview') {
      const selected = selectedVoice();
      $('#air-name').textContent = (selected === 'random' ? t('Random · ', 'Zufall · ') :
        !selected ? t('Default · ', 'Standard · ') : '') + voices[speaker];
      $('#saying').textContent = t(...sayings[speaker]);
    }
    $('#on-air').textContent = voices[speaker];
    $('#on-air').hidden = mode === 'preview';
    audio.src = recordingPath(speaker, language, id, mode === 'preview' ? 'short' : edition.value);
    audio.defaultPlaybackRate = audio.playbackRate = Number(speed.value);
  }
  try {
    const attempt = audio.play();
    update();
    await attempt;
  } catch (error) {
    if (error.name !== 'AbortError' && mode === next && cue === event) playbackError();
  }
}

function playbackError() {
  if (mode === 'idle') return;
  if (mode === 'preview') {
    clear();
    $('#saying').textContent = t('Voice unavailable. Reconnect and try again.', 'Stimme nicht verfügbar. Bitte Internetverbindung prüfen.');
    return;
  }
  const fallback = cue ? lineFor(cue) : t('Open View script to read the cues aloud.', 'Öffnet „Text ansehen“ und lest die Ansagen vor.');
  clear();
  status.textContent = t('Could not play audio. ', 'Wiedergabe fehlgeschlagen. ') + fallback;
}
audio.onerror = () => { if (audio.error) playbackError(); };

play.onclick = () => {
  if (mode === 'narration' && !audio.paused) audio.pause();
  else start('narration');
};
check.onclick = () => mode === 'test' ? clear() : start('test');
reset.onclick = () => { clear(); play.focus(); };
audio.onended = () => {
  if (!audio.ended) return;
  $('#on-air').hidden = true;
  if (mode !== 'narration') clear();
  else {
    mode = 'ended';
    update();
  }
};
audio.onpause = audio.onplay = audio.ontimeupdate = update;
players.onchange = () => { selectPlayers(); savePreferences(); };
$('#script').onclick = showScript;
function openSettings() {
  const menu = $('#preferences');
  menu.showModal();
  menu.scrollTop = 0;
}
$('#settings').onclick = openSettings;

function showBoard(visible) {
  if (visible === !$('#board').hidden) return;
  clear();
  $('main').classList.toggle('soundboard', visible);
  $('#board').hidden = !visible;
  $('#reveal').hidden = visible;
  $('#opening').hidden = !visible;
  $('#events').hidden = visible;
  $(visible ? '#opening' : '#events').focus({preventScroll:true});
  update();
}
$('#opening').onclick = () => showBoard(false);
$('#events').onclick = () => showBoard(true);

const red = ['fascist', 'red-win', 'chancellor', 'rejected', 'deny', 'execute', 'chaos'];
const teal = ['liberal', 'blue-win', 'out', 'elected', 'accept'];
let currentGroup = groups[0];
function showCategory(group) {
  if (cue) clear();
  currentGroup = group;
  for (const [i, button] of [...$('.groups').children].entries()) {
    button.setAttribute('aria-pressed', String(groups[i] === group));
  }
  pads.replaceChildren(...group.events.filter(event => !isPolicy(event)).map(makePad));
}

function isPolicy(event) {
  return event.id === 'liberal' || event.id === 'fascist';
}

function makePad(event) {
  const button = document.createElement('button');
  button.dataset.id = event.id;
  button.dataset.tone = red.includes(event.id) ? 'red' : teal.includes(event.id) ? 'teal' : '';
  button.setAttribute('aria-pressed', 'false');
  button.innerHTML = `<svg viewBox="0 0 32 32" aria-hidden="true"><path d="${event.icon}"/></svg><span></span>`;
  button.querySelector('span').textContent = labelFor(event);
  button.onclick = () => {
    if (cue === event) clear();
    else start('event', event);
  };
  return button;
}
const titles = [document.title, 'Secret Hitler · Audiobegleiter | Germany Simulator'];
const texts = [...document.querySelectorAll('[data-de]')].map(el => [el, el.textContent]);
const ariaLabels = [...document.querySelectorAll('[data-de-label]')].map(el => [el, el.getAttribute('aria-label')]);
let offlineMessage = [$('#offline').textContent, 'Offlinezugriff wird geprüft …'];
let isInstalled = false;

function renderLanguage() {
  document.documentElement.lang = language;
  document.title = t(...titles);
  for (const [el, en] of texts) el.textContent = t(en, el.dataset.de);
  for (const [el, en] of ariaLabels) el.setAttribute('aria-label', t(en, el.dataset.deLabel));
  $('#settings').title = $('#settings').getAttribute('aria-label');
  $('#offline').textContent = t(...offlineMessage);
  if (isInstalled) installed();
  for (const button of languages) button.setAttribute('aria-pressed', String(button.lang === language));
  showTargets();
  $('#policies').replaceChildren(...events.filter(isPolicy).map(makePad));
  $('.groups').replaceChildren(...groups.map(group => {
    const button = document.createElement('button');
    button.textContent = t(group.name, group.deName);
    button.onclick = () => showCategory(group);
    return button;
  }));
  selectPlayers();
  showCategory(currentGroup);
}

function changeLanguage(next) {
  if (next === language || mode === 'narration') return;
  language = next;
  renderLanguage();
  savePreferences();
}
for (const button of languages) button.onclick = () => changeLanguage(button.lang);
window.addEventListener('pagehide', clear);
renderLanguage();
play.disabled = false;
if (location.pathname.endsWith('/settings.html')) openSettings();

// Keep the controls still when captions change. Text remains free to grow
// on narrow screens, at large text sizes, or if measurement is unavailable.
async function reserveCaptionSpace() {
  const {prepareWithSegments, measureLineStats, measureNaturalWidth, setLocale} =
    await import('../assets/vendor/pretext/dist/layout.js');
  await document.fonts.ready;
  const prepared = new Map();
  function measure(text, style, size = style.fontSize) {
    const font = [style.fontStyle, style.fontWeight, size, style.fontFamily].join(' ');
    const letterSpacing = parseFloat(style.letterSpacing) || 0;
    const key = [language, text, font, letterSpacing].join('|');
    if (!prepared.has(key)) {
      if (prepared.size > 400) prepared.clear();
      prepared.set(key, prepareWithSegments(text, font, {letterSpacing}));
    }
    return prepared.get(key);
  }
  const lines = [intro, deIntro, ...quickCheck, ...broadcasts['sound-check']];
  for (const count of [5, 7]) for (const lang of ['en', 'de']) for (const style of ['short', 'radio']) {
    lines.push(...revealTrack(count, lang, style).cues.map(cue => cue[1]));
  }
  function fitCaption() {
    if (!caption.clientWidth) return;
    const style = getComputedStyle(caption);
    const heights = lines.map(text => measureLineStats(measure(text, style), caption.clientWidth - 2).lineCount * parseFloat(style.lineHeight));
    caption.style.minHeight = Math.ceil(Math.max(...heights)) + 'px';
  }
  new ResizeObserver(fitCaption).observe(caption);

  // Reserve the longest possible broadcast before a tap, including the
  // announcer's name. Let the panel grow naturally if font metrics differ.
  const art = $('.art');
  const messages = events.flatMap(e => [e.line, e.deLine, ...broadcasts[e.id]]);
  function fitAirSpace() {
    if (!art.clientWidth) return;
    function height(selector, texts) {
      const style = getComputedStyle($(selector));
      const inset = side => parseFloat(style['padding' + side]) + parseFloat(style['border' + side + 'Width']);
      const width = Math.max(1, art.clientWidth - inset('Left') - inset('Right') - 2);
      const lines = texts.map(text => measureLineStats(measure(text, style), width).lineCount);
      return Math.ceil(Math.max(...lines) * parseFloat(style.lineHeight) + inset('Top') + inset('Bottom'));
    }
    const heightNeeded = height('#on-air', Object.values(voices)) + height('.announcement', messages);
    art.style.setProperty('--air-space', (heightNeeded + 2) + 'px');
  }
  new ResizeObserver(fitAirSpace).observe(art);

  // Size the event grid as a set. Keep the preferred size when even the
  // minimum would wrap, and allow rows to grow for zoomed or long labels.
  const labels = events.flatMap(event => [event.label, event.deLabel]);
  function fitPads() {
    if (!pads.clientWidth) return;
    const button = pads.firstElementChild;
    const style = getComputedStyle(button);
    const inner = button.clientWidth - 2 * parseFloat(style.paddingLeft);
    const rem = parseFloat(getComputedStyle(document.documentElement).fontSize);
    const preferred = Math.max(rem, Math.min(1.15 * rem, inner / 8, innerHeight / 43));
    let size = preferred;
    while (size >= rem) {
      if (labels.every(label => measureNaturalWidth(measure(label, style, size + 'px')) <= inner - 1)) break;
      size -= .5;
    }
    pads.style.setProperty('--pad-size', (size < rem ? preferred : size) + 'px');
  }
  new ResizeObserver(fitPads).observe(pads);
  // Budget both flags for a check mark, even before a language is selected.
  // Always test the two-column width so wider windows can undo a stack.
  function fitLanguages() {
    if (!languageMenu.clientWidth) return;
    const column = (languageMenu.clientWidth - parseFloat(getComputedStyle(languageMenu).columnGap)) / 2;
    const tick = languageMenu.querySelector('[aria-pressed=true] .tick').getBoundingClientRect().width;
    const stack = [...languageMenu.children].some(button => {
      const style = getComputedStyle(button);
      const width = column - 2 * (parseFloat(style.paddingLeft) + parseFloat(style.borderLeftWidth) +
        parseFloat(style.columnGap)) - button.querySelector('.flag').getBoundingClientRect().width - tick;
      const label = measure(button.querySelector('span').textContent, style);
      return width < 1 || measureNaturalWidth(label) > width - 1 || measureLineStats(label, width).lineCount !== 1 ||
        parseFloat(style.lineHeight) > button.clientHeight - 2 * parseFloat(style.paddingTop);
    });
    languageMenu.toggleAttribute('data-stack', stack);
  }
  new ResizeObserver(fitLanguages).observe(languageMenu);
  const choices = [...document.querySelectorAll('.choice')];
  function fitChoices() {
    if (!voice.clientWidth) return;
    const results = choices.map(box => {
      const menu = box.querySelector('select');
      const style = getComputedStyle(menu);
      const width = menu.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight) - 28;
      const item = measure(menu.selectedOptions[0].text, style);
      return measureNaturalWidth(item) > width || measureLineStats(item, width).lineCount !== 1 ||
        parseFloat(style.lineHeight) > menu.clientHeight || parseFloat(style.wordSpacing) > 0;
    });
    choices.forEach((box, i) => box.toggleAttribute('data-wrap', results[i]));
  }
  const observer = new ResizeObserver(fitChoices);
  choices.forEach(box => observer.observe(box));
  new MutationObserver(fitChoices).observe(target, {childList:true});
  $('#preferences').addEventListener('change', fitChoices);
  function fitAll() {
    setLocale(language);
    fitCaption();
    fitAirSpace();
    fitPads();
    fitLanguages();
    fitChoices();
  }
  new MutationObserver(fitAll).observe(document.documentElement, {attributeFilter:['lang','style']});
  window.addEventListener('resize', fitAll);
  fitAll();
  document.documentElement.dataset.textMeasurement = 'ready';
}
reserveCaptionSpace().catch(() => {
  document.documentElement.dataset.textMeasurement = 'unavailable';
  document.querySelectorAll('.choice').forEach(box => box.setAttribute('data-wrap', ''));
});

let installPrompt;
window.addEventListener('beforeinstallprompt', event => {
  event.preventDefault();
  installPrompt = event;
  $('#install').hidden = false;
});
$('#install').onclick = async () => {
  const prompt = installPrompt;
  installPrompt = null;
  $('#install').hidden = true;
  if (prompt) await prompt.prompt();
};
function installed() {
  isInstalled = true;
  $('#install').hidden = true;
  $('#instructions').textContent = t('Installed on this device.', 'Auf diesem Gerät installiert.');
}
if (matchMedia('(display-mode: standalone)').matches || navigator.standalone) installed();
window.addEventListener('appinstalled', installed);

function setOffline(en, de) {
  offlineMessage = [en, de];
  $('#offline').textContent = t(en, de);
}
if ('serviceWorker' in navigator) {
  navigator.serviceWorker.addEventListener('message', ({data}) => {
    if (data?.type !== 'radio-cache' || data.completed >= data.total) return;
    const progress = Math.floor(100 * data.completed / data.total) + '%';
    setOffline('Saving for offline use · ' + progress, 'Offline speichern · ' + progress);
  });
  navigator.serviceWorker.register('./sw.js', {type: 'module'}).then(registration => {
    const worker = registration.installing;
    if (worker) return new Promise((resolve, reject) => {
      const state = () => {
        if (worker.state === 'activated') resolve();
        if (worker.state === 'redundant') reject(new Error('Offline download failed'));
      };
      worker.addEventListener('statechange', state);
      state();
    });
    return navigator.serviceWorker.ready;
  }).then(() => {
    setOffline('Ready offline • All voices saved in English and German.', 'Offline verfügbar • Alle Stimmen auf Deutsch und Englisch gespeichert.');
  }).catch(() => { setOffline('Offline download failed. Reload while connected.', 'Download fehlgeschlagen. Bitte online neu laden.'); });
} else setOffline('This browser needs an internet connection to play audio.', 'Dieser Browser braucht zum Abspielen eine Internetverbindung.');
