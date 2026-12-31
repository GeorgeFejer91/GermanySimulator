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

const $ = selector => document.querySelector(selector);
const audio = $('audio');
const players = $('fieldset');
const play = $('#play');
const check = $('#check');
const reset = $('#reset');
const caption = $('#caption');
const intro = caption.textContent;
const progress = $('progress');
const status = $('#status');
const time = seconds => Math.floor(seconds / 60) + ':' + String(Math.floor(seconds % 60)).padStart(2, '0');
let track, mode = 'idle', cue = null;
const pads = $('#cues');
const speed = $('#speed');
const captions = $('#captions');
const guard = $('#guard');
const settingsKey = 'secret-hitler.preferences';

function savePreferences() {
  const values = {speed: speed.value, captions: captions.checked, guard: guard.checked, count: $('input:checked').value};
  try { localStorage.setItem(settingsKey, JSON.stringify(values)); } catch { /* Session only */ }
}
try {
  const saved = JSON.parse(localStorage.getItem(settingsKey) || '{}');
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
  track = count < 7 ? small : large;
  const roles = [`${count - fascists - 1} Liberals`, fascists === 1 ? '1 Fascist' : `${fascists} Fascists`, '1 Hitler'];
  $('#roles').replaceChildren(...roles.map(role => {
    const span = document.createElement('span');
    span.textContent = role;
    return span;
  }));
  $('#script-count').textContent = count + ' players';
  $('ol').replaceChildren(...track.cues.map(([, text, pause]) => {
    const li = document.createElement('li');
    li.textContent = text;
    if (pause) {
      const note = document.createElement('small');
      note.textContent = `Pause for ${pause} seconds.`;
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
  $('#events').disabled = active;
  check.hidden = active;
  reset.hidden = !active;
  check.querySelector('span').textContent = mode === 'test' ? 'Stop test' : 'Test sound';
  play.querySelector('span').textContent = playing ? 'Pause' : active ? 'Resume' : finished ? 'Play again' : 'Start narration';
  play.querySelector('path').setAttribute('d', playing ? 'M5 3h5v18H5zM14 3h5v18h-5z' : 'M5 3 21 12 5 21Z');
  const seconds = active ? audio.currentTime : finished ? track.seconds : 0;
  progress.value = seconds;
  $('#elapsed').textContent = time(seconds);
  const line = active ? track.cues.findLast(([start]) => start <= seconds)[1]
    : mode === 'test' ? soundCheck : finished ? nominate : intro;
  const revealText = !captions.checked && (active || mode === 'test') ? 'Listen to the narrator.' : line;
  if (caption.textContent !== revealText) caption.textContent = revealText;
  if (!$('#board').hidden) {
    for (const tab of $('.groups').children) tab.disabled = !!cue && guard.checked;
    for (const button of document.querySelectorAll('.pads button')) {
      const current = cue?.id === button.dataset.id;
      button.setAttribute('aria-pressed', String(current));
      button.disabled = !!cue && !current && guard.checked;
    }
    const message = cue ? (captions.checked ? cue.line : cue.label) : '';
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
    audio.src = '../assets/secret-hitler/' + id + '.mp3';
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
  const fallback = cue?.line || 'Open View script to read the cues aloud.';
  clear();
  status.textContent = 'Could not play audio. ' + fallback;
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
function showCategory(group) {
  clear();
  for (const button of $('.groups').children) {
    button.setAttribute('aria-pressed', String(button.textContent === group.name));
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
  button.querySelector('span').textContent = event.label;
  button.onclick = () => {
    if (cue === event) clear();
    else start('event', event);
  };
  return button;
}
const events = groups.flatMap(group => group.events);
$('#policies').replaceChildren(...events.filter(isPolicy).map(makePad));
for (const group of groups) {
  const button = document.createElement('button');
  button.textContent = group.name;
  button.onclick = () => showCategory(group);
  $('.groups').append(button);
}
showCategory(groups[0]);
window.addEventListener('pagehide', clear);
selectPlayers();
play.disabled = false;

// Keep the controls still when captions change. Text remains free to grow
// on narrow screens, at large text sizes, or if measurement is unavailable.
async function reserveCaptionSpace() {
  const {prepare, layout, measureNaturalWidth} = await import('../assets/vendor/pretext/dist/layout.js');
  await document.fonts.ready;
  const lines = [intro, soundCheck, ...small.cues.concat(large.cues).map(cue => cue[1])];
  new ResizeObserver(() => {
    if (!caption.clientWidth) return;
    const style = getComputedStyle(caption);
    const font = style.fontWeight + ' ' + style.fontSize + ' ' + style.fontFamily;
    const heights = lines.map(text => layout(prepare(text, font), caption.clientWidth, parseFloat(style.lineHeight)).height);
    caption.style.minHeight = Math.ceil(Math.max(...heights)) + 'px';
  }).observe(caption);

  // Size the event grid as a set. Keep the preferred size when even the
  // minimum would wrap, and allow rows to grow for zoomed or long labels.
  const labels = events.map(event => event.label);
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
  $('#install').hidden = true;
  $('#instructions').textContent = 'Installed on this device.';
}
if (matchMedia('(display-mode: standalone)').matches || navigator.standalone) installed();
window.addEventListener('appinstalled', installed);

const offline = $('#offline');
if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('./sw.js', {type: 'module'}).then(registration => {
    const worker = registration.installing;
    worker?.addEventListener('statechange', () => {
      if (worker.state === 'redundant' && !registration.active) offline.textContent = 'Offline download failed. Reload while connected.';
    });
    return navigator.serviceWorker.ready;
  }).then(() => {
    offline.textContent = 'Ready offline • Both reveals and all 22 events saved.';
  }).catch(() => { offline.textContent = 'Offline access unavailable. Keep this page connected.'; });
} else offline.textContent = 'This browser needs an internet connection to play audio.';
