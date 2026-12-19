// Cache-first: the whole app works offline after the first visit.
// Bump VERSION on every deploy, or phones keep the old files.
const VERSION = 'sudoku-v2';
const FILES = [
  './',
  'index.html',
  'manifest.webmanifest',
  'icons/apple-touch-icon.png',
  'icons/icon-192.png',
  'icons/icon-512.png',
  'icons/icon.svg',
  'src/engine/generator.js',
  'src/engine/grid.js',
  'src/engine/hint.js',
  'src/engine/rater.js',
  'src/engine/rng.js',
  'src/engine/solver.js',
  'src/engine/techniques/chains.js',
  'src/engine/techniques/coloring.js',
  'src/engine/techniques/fish.js',
  'src/engine/techniques/index.js',
  'src/engine/techniques/intersections.js',
  'src/engine/techniques/singles.js',
  'src/engine/techniques/subsets.js',
  'src/engine/techniques/uniqueness.js',
  'src/engine/techniques/util.js',
  'src/engine/techniques/wings.js',
  'src/engine/variant.js',
  'src/game/game.js',
  'src/game/storage.js',
  'src/styles/main.css',
  'src/ui/app.js',
  'src/ui/board.js',
  'src/ui/gen-worker.js',
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k !== VERSION).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  e.respondWith(caches.match(e.request, { ignoreSearch: true }).then(r => r || fetch(e.request)));
});
