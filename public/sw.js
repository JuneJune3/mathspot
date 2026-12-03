importScripts("/scram/scramjet.all.js");

const { ScramjetServiceWorker } = $scramjetLoadWorker();
const scramjet = new ScramjetServiceWorker();

self.addEventListener("fetch", (event) => {
  // Ignore the app and asset requests; loading config for these can create
  // an empty database before the controller initializes its stores.
  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin ||
      (!url.pathname.startsWith("/scramjet/") && url.pathname !== "/scram/scramjet.wasm.wasm")) return;
  event.respondWith(
    (async () => {
      await scramjet.loadConfig();
      return scramjet.route(event) ? scramjet.fetch(event) : fetch(event.request);
    })(),
  );
});
