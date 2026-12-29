/* Офлайн-оболочка. Трогает только свои кэши priemka-*: на домене живут и другие приложения */
const CACHE = 'priemka-29.12-1543', SHELL = ['./', './index.html', './manifest.webmanifest', './icon-180.png', './icon-192.png', './icon-512.png'];
const fill = async () => { const c = await caches.open(CACHE); await Promise.all(SHELL.map(async u => { if (!(await c.match(u))) { const r = await fetch(u, { cache: 'no-cache' }); if (r.ok) await c.put(u, r); } })); };
/* skipWaiting после закачки: вызванный в начале, иногда терялся, и новая сборка оставалась ждать */
self.addEventListener('install', e => e.waitUntil(fill().then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('priemka-') && x !== CACHE).map(x => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('message', e => { if (e.data === 'go') self.skipWaiting(); });
/* Браузер не включает новый воркер, пока старый считает себя занятым: оборванная загрузка держит его до пяти минут. Поэтому страницу берём из самой новой целиком скачанной сборки. Чужой кэш priemka-* при живом старом воркере всегда новее: включаясь, воркер удаляет все остальные */
const newer = async () => { for (const k of await caches.keys()) if (k.startsWith('priemka-') && k !== CACHE) { const c = await caches.open(k), all = await Promise.all(SHELL.map(u => c.match(u))); if (all.every(Boolean)) return all[1]; } };
self.addEventListener('fetch', e => { const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  e.respondWith(caches.open(CACHE).then(async c => { if (e.request.mode === 'navigate') { const n = await newer().catch(() => 0); if (n) return n; } const hit = await c.match(e.request, { ignoreSearch: true }); if (hit) return hit; try { const r = await fetch(e.request); if (r.ok && r.type === 'basic') c.put(e.request, r.clone()); return r; } catch (x) { return (e.request.mode === 'navigate' && await c.match('./index.html')) || Response.error(); } })); });
