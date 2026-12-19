// Ultraviolet service worker — all files are self-hosted (no CDN) so it starts fast and works when CDNs are slow or blocked.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (event) => event.waitUntil(self.clients.claim()));

importScripts('/uv/uv.bundle.js');
importScripts('/uv/uv.config.js');
importScripts('/uv/uv.sw.js');

const uv = new UVServiceWorker();

self.addEventListener('fetch', (event) => {
  if (uv.route(event)) event.respondWith(uv.fetch(event));
});
