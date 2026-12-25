// Ultraviolet service worker — all files are self-hosted (no CDN) so it starts fast and works when CDNs are slow or blocked.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (event) => event.waitUntil(self.clients.claim()));

importScripts('/uv/uv.bundle.js');
importScripts('/uv/uv.config.js');
importScripts('/uv/uv.sw.js');
// Ad blocker. If it can't load, browsing carries on without it.
try { importScripts('/uv/adblock.js?v=202612251714'); } catch (e) { console.warn('Ad blocker missing', e); }

const uv = new UVServiceWorker();

// Sites that close quiet connections used to leave the next request hanging forever (blank page, endless loading).
// After a quiet spell, ask again on a fresh connection if the first try gets no answer.
const lastUsed = new Map(), staller = new Set(), QUIET = 3500;
const send = uv.bareClient.fetch.bind(uv.bareClient);
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
uv.bareClient.fetch = async (url, init = {}) => {
  let origin = '';
  try { origin = new URL(url).origin; } catch (e) {}
  if (!/^https?:/.test(origin)) return send(url, init);
  const quiet = lastUsed.has(origin) && Date.now() - lastUsed.get(origin) > QUIET;
  const done = (r) => { if (lastUsed.size > 500) lastUsed.clear(); lastUsed.set(origin, Date.now()); return r; };
  const safe = /^(GET|HEAD)$/i.test(init.method || 'GET') && !init.body;
  if (!quiet) return send(url, init).then(done);
  if (!safe) {
    // Never send a form or message twice: clear out a dead connection with a harmless request first.
    if (staller.has(origin)) await Promise.race([send(origin + '/', { method: 'HEAD' }).catch(() => {}), wait(700)]);
    return send(url, init).then(done);
  }
  return new Promise((resolve, reject) => {
    let open = 0, settled = false;
    const go = (n) => {
      open++;
      send(url, init).then((r) => { if (!settled) { settled = true; if (n) staller.add(origin); resolve(done(r)); } },
        (e) => { if (!--open && !settled) { settled = true; reject(e); } });
    };
    go(0);
    for (const [n, ms] of [[1, 900], [2, 2200], [3, 4000]]) setTimeout(() => { if (!settled) go(n); }, ms);
  });
};

const ab = self.MathspotAdblock;
if (ab) ab.attach(uv);

self.addEventListener('fetch', (event) => {
  if (ab && event.request.url.startsWith(location.origin + ab.API)) return event.respondWith(ab.api(event));
  if (uv.route(event)) event.respondWith(ab ? ab.handle(event, uv) : uv.fetch(event));
});
