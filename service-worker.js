const CACHE_NAME = 'tehos-we-shell-v1-4-matrix-screensaver-fix';
const APP_SHELL = [
    './',
    './index.html',
    './manifest.webmanifest',
    './assets/tehos-icon.svg',
    './styles/main.css',
    './styles/screensaver.css',
    './styles/tehscript.css',
    './styles/apps/calculator.css',
    './styles/apps/focus.css',
    './styles/apps/music.css',
    './styles/apps/paint.css',
    './styles/apps/snake.css',
    './styles/apps/terminal.css',
    './styles/apps/system.css',
    './styles/apps/productivity.css',
    './styles/apps/backup.css',
    './scripts/expression.js',
    './scripts/core.js',
    './scripts/screensaver.js',
    './scripts/tehscript.js',
    './scripts/apps/calculator.js',
    './scripts/apps/focus.js',
    './scripts/apps/music.js',
    './scripts/apps/paint.js',
    './scripts/apps/snake.js',
    './scripts/apps/terminal.js',
    './scripts/apps/system.js',
    './scripts/apps/file-manager.js',
    './scripts/apps/productivity.js',
    './scripts/apps/backup.js',
    './scripts/pwa.js'
];

self.addEventListener('install', event => {
    event.waitUntil(caches.open(CACHE_NAME).then(cache => cache.addAll(APP_SHELL)));
    self.skipWaiting();
});

self.addEventListener('activate', event => {
    event.waitUntil(
        caches.keys().then(keys => Promise.all(keys.filter(key => key.startsWith('tehos-we-shell-') && key !== CACHE_NAME).map(key => caches.delete(key))))
            .then(() => self.clients.claim())
    );
});

self.addEventListener('fetch', event => {
    if (event.request.method !== 'GET') return;
    const requestUrl = new URL(event.request.url);
    if (requestUrl.origin !== self.location.origin) return;

    if (event.request.mode === 'navigate') {
        event.respondWith(fetch(event.request).then(response => {
            const copy = response.clone();
            caches.open(CACHE_NAME).then(cache => cache.put('./index.html', copy));
            return response;
        }).catch(() => caches.match('./index.html')));
        return;
    }

    event.respondWith(caches.match(event.request).then(cached => cached || fetch(event.request).then(response => {
        if (response.ok) {
            const copy = response.clone();
            caches.open(CACHE_NAME).then(cache => cache.put(event.request, copy));
        }
        return response;
    })));
});
