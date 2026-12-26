/* Офлайн-оболочка. Трогает только свои кэши priemka-*: на домене живут и другие приложения */
const CACHE = 'priemka-26.12-1731', SHELL = ['./', './index.html', './manifest.webmanifest', './icon-180.png', './icon-192.png', './icon-512.png'];
const fill = async () => { const c = await caches.open(CACHE); await Promise.all(SHELL.map(async u => { if (!(await c.match(u))) { const r = await fetch(u, { cache: 'no-cache' }); if (r.ok) await c.put(u, r); } })); };
/* skipWaiting после закачки: вызванный в начале, иногда терялся, и новая сборка оставалась ждать */
self.addEventListener('install', e => e.waitUntil(fill().then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('priemka-') && x !== CACHE).map(x => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('message', e => { if (e.data === 'go') self.skipWaiting(); });
self.addEventListener('fetch', e => { const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  e.respondWith(caches.open(CACHE).then(async c => { const hit = await c.match(e.request, { ignoreSearch: true }); if (hit) return hit; try { const r = await fetch(e.request); if (r.ok && r.type === 'basic') c.put(e.request, r.clone()); return r; } catch (x) { return (e.request.mode === 'navigate' && await c.match('./index.html')) || Response.error(); } })); });
