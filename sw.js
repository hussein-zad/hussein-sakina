/* سكينة — service worker */
const VERSION = 'sakina-v2';
const CORE = [
  './', './index.html', './manifest.json',
  './css/app.css',
  './js/app.js', './js/reader.js', './js/data-tracks.js', './js/data-program.js',
  './js/data-dbt.js', './js/data-more.js', './js/data-books.js',
  './vendor/pdf.min.js', './vendor/pdf.worker.min.js',
  './img/logo.jpg', './img/photo.jpg', './img/icon-192.png', './img/icon-512.png'
];
const BOOKS = [
  './books/adhkar.pdf', './books/breaking-cycle.pdf', './books/divorce-study.pdf',
  './books/dopamine.pdf', './books/feed-good-wolf.pdf', './books/grow-mind.pdf',
  './books/parents-guide.pdf', './books/porn-children-dialogue.pdf', './books/porn-cycle-90.pdf',
  './books/protect-young-minds.pdf', './books/quit-forever.pdf', './books/recovered-stories.pdf',
  './books/recovery-path.pdf', './books/reflections.pdf', './books/seven-steps.pdf',
  './books/stop-habit.pdf', './books/visual-cocaine.pdf'
];

self.addEventListener('install', function (e) {
  e.waitUntil((async function () {
    const c = await caches.open(VERSION);
    await c.addAll(CORE).catch(function () {});
    // الكتب تُخزَّن واحدة واحدة حتى لا يُفسد ملف واحد التثبيت كله
    for (const b of BOOKS) {
      try { await c.add(b); } catch (err) {}
    }
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', function (e) {
  e.waitUntil((async function () {
    const ks = await caches.keys();
    await Promise.all(ks.filter(function (k) { return k.indexOf('sakina-') === 0 && k !== VERSION; }).map(function (k) { return caches.delete(k); }));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', function (e) {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  e.respondWith(caches.match(e.request).then(function (hit) {
    if (hit) return hit;
    return fetch(e.request).then(function (res) {
      const copy = res.clone();
      caches.open(VERSION).then(function (c) { c.put(e.request, copy); }).catch(function () {});
      return res;
    }).catch(function () { return caches.match('./index.html'); });
  }));
});
