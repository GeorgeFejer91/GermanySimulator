import {groups} from './events.js';

const opening = 'Good evening, players. You should all know your secret roles by now.';
const closeEyes = 'Everyone, close your eyes.';
const ending = 'You may all open your eyes now. If anything went wrong, tell the table before the first election.';
const nominate = 'Let the nominations begin.';
const soundCheck = 'This is a sound check. Can everyone at the table hear me?';

// Seconds on the recording's own clock. Each file includes the pauses so
// the table can finish the reveal even when the screen goes to sleep.
const small = {
  file: 'five-six', seconds: 43,
  cues: [
    [0, opening],
    [5.5, closeEyes, 4],
    [12.5, 'The Fascist and Hitler, open your eyes and make eye contact with each other.', 8],
    [25.5, closeEyes, 3],
    [31.5, ending],
    [39.5, nominate]
  ]
};
const large = {
  file: 'seven-ten', seconds: 63,
  cues: [
    [0, opening],
    [5.5, 'Everyone, close your eyes and hold out one hand in a fist.', 4],
    [15, 'Only the Fascists, excluding Hitler, may now open their eyes. Find each other.', 3],
    [24.5, 'Hitler, keep your eyes shut and raise your thumb.', 3],
    [31.5, 'Fascists, look for the raised thumb. That player is Hitler.', 7],
    [43.5, 'Everyone, close your eyes and lower your hands.', 4],
    [51.5, ending],
    [59.5, nominate]
  ]
};

const deOpening = 'Guten Abend. Ihr solltet jetzt alle eure geheimen Rollen kennen.';
const deCloseEyes = 'Alle schließen die Augen.';
const deEnding = 'Jetzt dürfen alle die Augen öffnen. Falls etwas schiefgegangen ist, sagt bitte vor der ersten Wahl Bescheid.';
const deNominate = 'Die Nominierungen können beginnen.';
const deSoundCheck = 'Das ist ein Tontest. Können mich alle am Tisch gut hören?';
const deSmall = {
  file: 'five-six', seconds: 47,
  cues: [
    [0, deOpening],
    [6, deCloseEyes, 4],
    [13, 'Der Faschist und Hitler öffnen jetzt die Augen und sehen einander an.', 8],
    [27, deCloseEyes, 3],
    [33, deEnding],
    [43, deNominate]
  ]
};
const deLarge = {
  file: 'seven-ten', seconds: 70,
  cues: [
    [0, deOpening],
    [6, 'Alle schließen die Augen und strecken eine Hand als Faust nach vorne.', 4],
    [16, 'Nur die Faschisten, außer Hitler, öffnen jetzt die Augen. Seht euch gegenseitig an.', 3],
    [26, 'Hitler, lass die Augen geschlossen und strecke den Daumen nach oben.', 3],
    [35, 'Faschisten, achtet auf den erhobenen Daumen. Diese Person ist Hitler.', 7],
    [48, 'Alle schließen die Augen und nehmen die Hände zurück.', 4],
    [56, deEnding],
    [66, deNominate]
  ]
};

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

const languages = document.querySelectorAll('#language button');
let language = 'en';
const t = (en, de) => language === 'de' ? de : en;
const labelFor = event => t(event.label, event.deLabel);
const lineFor = event => t(event.line, event.deLine);

function savePreferences() {
  const values = {language, speed: speed.value, captions: captions.checked, guard: guard.checked, count: $('input:checked').value};
  try { localStorage.setItem(settingsKey, JSON.stringify(values)); } catch { /* Session only */ }
}
try {
  const saved = JSON.parse(localStorage.getItem(settingsKey) || '{}');
  if (saved.language === 'de') language = 'de';
  if (['0.85', '1', '1.15'].includes(saved.speed)) speed.value = saved.speed;
  captions.checked = saved.captions !== false;
  guard.checked = saved.guard === true;
  const count = [...players.querySelectorAll('input')].find(input => input.value === saved.count);
  if (count) count.checked = true;
} catch { /* Default preferences */ }
$('#preferences').onchange = () => {
  audio.defaultPlaybackRate = audio.playbackRate = Number(speed.value);
  update();
  savePreferences();
};

function selectPlayers() {
  const count = Number($('input:checked').value);
  const fascists = Math.floor((count - 3) / 2);
  track = count < 7 ? t(small, deSmall) : t(large, deLarge);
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
  $('ol').replaceChildren(...track.cues.map(([, text, pause]) => {
    const li = document.createElement('li');
    li.textContent = text;
    if (pause) {
      const note = document.createElement('small');
      note.textContent = t(`Pause for ${pause} seconds.`, `${pause} Sekunden Pause.`);
      li.append(note);
    }
    return li;
  }));
  progress.max = track.seconds;
  $('#duration').textContent = time(track.seconds);
  clear();
}

function update() {
  const active = mode === 'narration';
  const finished = mode === 'ended';
  const playing = active && !audio.paused;
  players.disabled = active;
  for (const button of languages) button.disabled = active;
  $('#events').disabled = active;
  check.hidden = active;
  reset.hidden = !active;
  check.querySelector('span').textContent = mode === 'test' ? t('Stop test', 'Test stoppen') : t('Test sound', 'Tontest');
  play.querySelector('span').textContent = playing ? 'Pause' : active ? t('Resume', 'Fortsetzen')
    : finished ? t('Play again', 'Wiederholen') : t('Start narration', 'Ansage starten');
  play.querySelector('path').setAttribute('d', playing ? 'M5 3h5v18H5zM14 3h5v18h-5z' : 'M5 3 21 12 5 21Z');
  const seconds = active ? audio.currentTime : finished ? track.seconds : 0;
  progress.value = seconds;
  $('#elapsed').textContent = time(seconds);
  const line = active ? track.cues.findLast(([start]) => start <= seconds)[1]
    : mode === 'test' ? t(soundCheck, deSoundCheck) : finished ? t(nominate, deNominate) : t(intro, deIntro);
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
  audio.pause();
  audio.removeAttribute('src');
  audio.load();
  status.textContent = '';
  update();
}

async function start(next, event = null) {
  if (mode !== next || event) {
    clear();
    mode = next;
    cue = event;
    const id = cue?.id || (mode === 'test' ? 'sound-check' : track.file);
    audio.src = '../assets/secret-hitler/' + t('', 'de/') + id + '.mp3';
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
  if (mode === 'test' || mode === 'event') clear();
  else {
    mode = 'ended';
    update();
  }
};
audio.onpause = audio.onplay = audio.ontimeupdate = update;
players.onchange = () => { selectPlayers(); savePreferences(); };
$('#script').onclick = () => $('#transcript').showModal();
$('#settings').onclick = () => $('#preferences').showModal();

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
const events = groups.flatMap(group => group.events);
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

for (const button of languages) {
  button.onclick = () => {
    if (button.lang === language || mode === 'narration') return;
    language = button.lang;
    renderLanguage();
    savePreferences();
  };
}
window.addEventListener('pagehide', clear);
renderLanguage();
play.disabled = false;

// Keep the controls still when captions change. Text remains free to grow
// on narrow screens, at large text sizes, or if measurement is unavailable.
async function reserveCaptionSpace() {
  const {prepare, layout, measureNaturalWidth} = await import('../assets/vendor/pretext/dist/layout.js');
  await document.fonts.ready;
  const lines = [intro, deIntro, soundCheck, deSoundCheck,
    ...small.cues.concat(large.cues, deSmall.cues, deLarge.cues).map(cue => cue[1])];
  new ResizeObserver(() => {
    if (!caption.clientWidth) return;
    const style = getComputedStyle(caption);
    const font = style.fontWeight + ' ' + style.fontSize + ' ' + style.fontFamily;
    const heights = lines.map(text => layout(prepare(text, font), caption.clientWidth, parseFloat(style.lineHeight)).height);
    caption.style.minHeight = Math.ceil(Math.max(...heights)) + 'px';
  }).observe(caption);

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
      const font = style.fontWeight + ' ' + size + 'px ' + style.fontFamily;
      if (labels.every(label => measureNaturalWidth(prepare(label, font)) <= inner - 1)) break;
      size -= .5;
    }
    pads.style.setProperty('--pad-size', (size < rem ? preferred : size) + 'px');
  }
  new ResizeObserver(fitPads).observe(pads);
  window.addEventListener('resize', fitPads);
}
reserveCaptionSpace().catch(() => { /* Natural paragraph height is the fallback. */ });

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
  navigator.serviceWorker.register('./sw.js', {type: 'module'}).then(registration => {
    const worker = registration.installing;
    worker?.addEventListener('statechange', () => {
      if (worker.state === 'redundant' && !registration.active) setOffline('Offline download failed. Reload while connected.', 'Download fehlgeschlagen. Bitte online neu laden.');
    });
    return navigator.serviceWorker.ready;
  }).then(() => {
    setOffline('Ready offline • English and German saved.', 'Offline verfügbar • Deutsch und Englisch gespeichert.');
  }).catch(() => { setOffline('Offline access unavailable. Keep this page connected.', 'Kein Offlinezugriff. Bitte online bleiben.'); });
} else setOffline('This browser needs an internet connection to play audio.', 'Dieser Browser braucht zum Abspielen eine Internetverbindung.');
