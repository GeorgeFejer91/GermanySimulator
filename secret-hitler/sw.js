import {groups} from './events.js';
import {voices, recordingPath, portrait} from './voices.js';

// Bump on changes to this companion or to its shared fonts and Pretext.
const prefix = 'gs-secret-hitler-';
const cacheName = prefix + '5';
const base = self.registration.scope;
const clips = ['sound-check', 'five-six', 'seven-ten', ...groups.flatMap(g => g.events.map(e => e.id))];
const files = [
  './', 'companion.css', 'companion.js', 'events.js', 'voices.js', 'broadcasts.js', 'timings.js', 'app.webmanifest',
  '../assets/vendor/unifrakturcook/25/UnifrakturCook-700.woff2',
  '../assets/secret-hitler/broadcast.webp', '../assets/secret-hitler/icon-192.png',
  '../assets/secret-hitler/icon-512.png', '../assets/fonts/grenze/Grenze.ttf',
  '../assets/fonts/roboto-condensed/RobotoCondensed.ttf',
  ...[...Object.keys(voices), 'random', 'default'].map(portrait),
  ...Object.keys(voices).flatMap(voice => ['en', 'de'].map(lang => recordingPath(voice, lang, 'preview'))),
  ...['short', 'radio'].flatMap(edition => Object.keys(voices).flatMap(voice =>
    ['en', 'de'].flatMap(lang => clips.map(id => recordingPath(voice, lang, id, edition))))),
  ...['layout', 'analysis', 'bidi', 'line-break', 'line-text', 'measurement', 'generated/bidi-data']
    .map(name => '../assets/vendor/pretext/dist/' + name + '.js')
].map(path => new URL(path, base).href);

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(cacheName);
    // This menu-only update keeps every version 4 recording byte for byte.
    // Avoid another 105 MB download for phones that already have the cast.
    const previous = await caches.has(prefix + '4') ? await caches.open(prefix + '4') : null;
    // Keep requests bounded on phones and leave the installed version intact on failure.
    const queue = files.values();
    let failed = false;
    let completed = 0;
    async function save(url) {
      // An interrupted download resumes from this version's cache on the next visit.
      if (await cache.match(url)) return;
      if (previous && url.endsWith('.mp3')) {
        const recording = await previous.match(url);
        if (recording) return cache.put(url, recording);
      }
      for (let attempt = 0; ; attempt++) {
        try {
          await cache.add(new Request(url, {cache: 'reload'}));
          return;
        } catch (error) {
          if (attempt === 2 || error.name === 'QuotaExceededError') {
            failed = true;
            throw error;
          }
          await new Promise(resolve => setTimeout(resolve, 600 * (attempt + 1)));
        }
      }
    }
    await Promise.all(Array.from({length: 8}, async () => {
      for (const url of queue) {
        if (failed) break;
        await save(url);
        if (++completed % 32 === 0) {
          const windows = await self.clients.matchAll({includeUncontrolled:true, type:'window'});
          for (const client of windows) {
            if (client.url.startsWith(base)) client.postMessage({type:'radio-cache', completed, total:files.length});
          }
        }
      }
    }));
    await self.skipWaiting();
  })());
});
self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    for (const key of await caches.keys()) {
      if (key.startsWith(prefix) && key !== cacheName) await caches.delete(key);
    }
    await self.clients.claim();
  })());
});

// Mobile media players request partial responses, including an initial
// two-byte probe. Only slice the small, complete, same-origin recordings.
async function recording(response, range) {
  const blob = await response.blob();
  const match = /^bytes=(\d*)-(\d*)$/.exec(range);
  const start = match?.[1] ? Number(match[1]) : Math.max(0, blob.size - Number(match?.[2]));
  const end = match?.[1] && match[2] ? Math.min(blob.size - 1, Number(match[2])) : blob.size - 1;
  if (!match || start > end) {
    return new Response(null, {status: 416, headers: {'Content-Range': 'bytes */' + blob.size}});
  }
  return new Response(blob.slice(start, end + 1), {status: 206, headers: {
    'Accept-Ranges': 'bytes', 'Content-Type': 'audio/mpeg',
    'Content-Length': String(end - start + 1),
    'Content-Range': `bytes ${start}-${end}/${blob.size}`
  }});
}

self.addEventListener('fetch', event => {
  const {request} = event;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  const path = url.origin + url.pathname;
  const key = path === base + 'index.html' || path === base + 'settings.html' ? base : path;
  if (!files.includes(key)) return;
  event.respondWith((async () => {
    const cache = await caches.open(cacheName);
    const response = await cache.match(key);
    if (!response) return fetch(request);
    const range = request.headers.get('Range');
    return range && key.endsWith('.mp3') ? recording(response, range) : response;
  })());
});
