/* Offline support: every file the app needs is cached on the device.
   App files are fetched fresh when online (so updates arrive) and come from
   the cache when offline. Your financial data is NOT stored here — it lives in
   the browser's local storage (and your Firebase database when signed in). */
const CACHE = 'financetracker-v5';
const FILES = [
    './',
    './index.html',
    './app.js',
    './style.css',
    './seed.js',
    './cloud.js',
    './firebase-config.js',
    './manifest.webmanifest',
    './icons/icon.svg',
    './icons/icon-192.png',
    './icons/icon-512.png',
    './icons/icon-maskable-512.png',
    './icons/apple-touch-icon.png',
    './vendor/inter/inter.css',
    './vendor/inter/inter-latin.woff2',
    './vendor/inter/inter-latin-ext.woff2',
    './vendor/inter/inter-cyrillic.woff2',
    './vendor/inter/inter-cyrillic-ext.woff2',
    './vendor/fa/css/all.min.css',
    './vendor/fa/webfonts/fa-solid-900.woff2',
    './vendor/fa/webfonts/fa-regular-400.woff2',
    './vendor/fa/webfonts/fa-brands-400.woff2',
    './vendor/fa/webfonts/fa-v4compatibility.woff2',
    './vendor/exceljs.min.js',
    './vendor/firebase/firebase-app-compat.js',
    './vendor/firebase/firebase-auth-compat.js',
    './vendor/firebase/firebase-firestore-compat.js'
];

self.addEventListener('install', event => {
    event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(FILES)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', event => {
    event.waitUntil(
        caches.keys()
            .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
            .then(() => self.clients.claim())
    );
});

self.addEventListener('fetch', event => {
    const req = event.request;
    if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;
    const isVendor = req.url.includes('/vendor/') || req.url.includes('/icons/');
    if (isVendor) {
        // Libraries and fonts never change: cache first
        event.respondWith(caches.match(req).then(hit => hit || fetch(req)));
        return;
    }
    // App files: network first so updates arrive, cache when offline
    event.respondWith(
        fetch(req)
            .then(res => {
                if (res.ok) {
                    const copy = res.clone();
                    caches.open(CACHE).then(cache => cache.put(req, copy));
                }
                return res;
            })
            .catch(() => caches.match(req, { ignoreSearch: true }).then(hit => hit || caches.match('./index.html')))
    );
});
