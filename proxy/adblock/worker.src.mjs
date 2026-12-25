// Ad blocking for the Ultraviolet service worker. Built into /uv/adblock.js by build.mjs.
// Engine: @ghostery/adblocker (MPL-2.0). Filters: uBlock Origin + EasyList (see /uv/adblock-licenses.txt).
import { FiltersEngine, Request as FilterRequest } from "@ghostery/adblocker";
import { parse } from "tldts-experimental";

const BIN = "/uv/adblock-" + __VER__ + ".bin", CACHE = "mathspot-ab-" + __VER__, STATE = "mathspot-ab-state";
const API = "/__ab/";
let engine = null, loading = null, state = { on: true, off: [] }, uvx = null;
const clientHost = new Map(), parentOf = new Map(), allowOnce = new Set(), counts = new Map();
const channel = "BroadcastChannel" in self ? new BroadcastChannel("mathspot-ab") : null;
const sleep = ms => new Promise(r => setTimeout(r, ms));
const site = h => parse(h).domain || h;

const stateReady = (async () => {
  try { const r = await (await caches.open(STATE)).match("/uv/ab-state"); if (r) state = Object.assign(state, await r.json()); } catch (e) {}
})();
async function setState(s) {
  await stateReady;
  state = { on: s.on !== false, off: Array.isArray(s.off) ? s.off.filter(x => typeof x === "string").slice(0, 500) : [] };
  if (state.on) load();
  try { await (await caches.open(STATE)).put("/uv/ab-state", new Response(JSON.stringify(state))); } catch (e) {}
}
// The filter file is downloaded once, unpacked, and kept on the device; later starts just read it back.
function load() {
  if (engine) return Promise.resolve();
  return loading = loading || (async () => {
    let buf = null, c = null;
    try { c = await caches.open(CACHE); const r = await c.match(BIN); if (r) buf = await r.arrayBuffer(); } catch (e) {}
    if (!buf) {
      const r = await fetch(BIN);
      if (!r.ok) throw new Error("filters " + r.status);
      buf = await new Response(r.body.pipeThrough(new DecompressionStream("gzip"))).arrayBuffer();
      try {
        await c.put(BIN, new Response(buf.slice(0)));
        for (const k of await caches.keys()) if (k.startsWith("mathspot-ab-") && k !== CACHE && k !== STATE) await caches.delete(k);
      } catch (e) {}
    }
    engine = FiltersEngine.deserialize(new Uint8Array(buf));
  })().catch(e => { loading = null; console.warn("Ad blocker unavailable:", e); });
}

const TYPES = { script: "script", style: "stylesheet", image: "image", font: "font", audio: "media", video: "media", track: "media", iframe: "sub_frame", frame: "sub_frame", document: "sub_frame", object: "object", embed: "object", worker: "script", sharedworker: "script" };
function decode(u) { // a proxied address back to the real one
  try { if (!u || !u.startsWith(location.origin + __uv$config.prefix)) return null; if (!uvx) { uvx = new Ultraviolet(__uv$config); uvx.meta.origin = location.origin; } const r = uvx.sourceUrl(u); return /^https?:/i.test(r) ? r : null; } catch (e) { return null; }
}
const hostOf = u => { try { return new URL(u).hostname; } catch (e) { return ""; } };
async function sourceOf(event) {
  const id = event.clientId;
  if (id) {
    if (clientHost.has(id)) return clientHost.get(id);
    const c = await self.clients.get(id).catch(() => null), u = c && decode(c.url);
    if (u) { if (clientHost.size > 400) clientHost.clear(); clientHost.set(id, u); return u; }
  }
  return decode(event.request.referrer);
}
// Follow embedded frames up to the page they sit in, so turning the blocker off covers everything on that page.
function topHost(h) { for (let i = 0; i < 5 && parentOf.has(h); i++) h = parentOf.get(h); return h; }
const isOff = h => !state.on || state.off.includes(site(h)) || state.off.includes(site(topHost(h)));
let bcT = 0;
function count(h) {
  const k = site(topHost(h)); counts.set(k, (counts.get(k) || 0) + 1);
  if (channel && !bcT) bcT = setTimeout(() => { bcT = 0; channel.postMessage({ counts: Object.fromEntries(counts) }); }, 350);
}

const GIF = Uint8Array.from(atob("R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7"), c => c.charCodeAt(0));
const FRAME_PAGE = `<!doctype html><meta charset="utf-8"><title>Ad blocked</title><style>body{margin:0;height:100vh;display:grid;place-items:center;background:#0e0e16;color:#eaeaef;font:14px system-ui}button{margin-top:12px;height:34px;padding:0 14px;border:0;border-radius:8px;background:#7c6aef;color:#fff;font:inherit;font-weight:600}</style><body><div id="m" hidden style="text-align:center">Pop-up ad blocked<br><button id="b">Open it anyway</button></div><script>
(function(){var nested=false,go=function(){fetch(location.origin+"${API}allow",{method:"POST",body:location.href}).then(function(){location.reload()})};
try{nested=parent!==self&&parent.location.pathname.indexOf("/service/")===0}catch(e){}
if(nested){try{frameElement.style.setProperty("display","none","important")}catch(e){}return}
if(parent!==self){go();return}
document.getElementById("m").hidden=false;document.getElementById("b").onclick=go;try{window.close()}catch(e){}})();
<\/script>`;
function blocked(type, url, redirect) {
  if (type === "sub_frame") return new Response(FRAME_PAGE, { headers: { "content-type": "text/html; charset=utf-8" } });
  if (!redirect && type === "script" && /\/ima3(_debug)?\.js/.test(url)) redirect = ima(); // lets video and game players carry on without an ad
  if (redirect) { const b64 = /^data:[^,]*;base64,/.exec(redirect.dataUrl || ""); return new Response(b64 ? Uint8Array.from(atob(redirect.dataUrl.slice(b64[0].length)), c => c.charCodeAt(0)) : redirect.body, { headers: { "content-type": redirect.contentType.split(";")[0], "access-control-allow-origin": "*" } }); }
  if (type === "image") return new Response(GIF, { headers: { "content-type": "image/gif" } });
  return Response.error();
}
function ima() { try { return engine.resources.getResource("google-ima.js"); } catch (e) { return null; } }

async function handle(event, uv) {
  try {
    const req = event.request, url = decode(req.url);
    if (!url) return uv.fetch(event);
    await stateReady;
    if (!state.on) return uv.fetch(event);
    const nav = req.mode === "navigate";
    if (!engine) { load(); await Promise.race([loading, sleep(nav ? 1500 : 250)]); }
    if (!engine) return uv.fetch(event);
    const src = nav ? decode(req.referrer) : await sourceOf(event);
    if (!src) return uv.fetch(event); // opened from the portal itself
    const h = hostOf(url), sh = hostOf(src);
    if (nav && req.destination !== "document" && h !== sh) { if (parentOf.size > 400) parentOf.clear(); if (topHost(sh) !== h) parentOf.set(h, sh); }
    if (isOff(sh)) return uv.fetch(event);
    if (nav && allowOnce.delete(req.url)) return uv.fetch(event);
    const type = TYPES[req.destination] || (req.mode === "no-cors" ? "ping" : "xmlhttprequest");
    const r = engine.match(FilterRequest.fromRawDetails({ url, sourceUrl: src, type }));
    if (r.match) { count(sh); return blocked(type, url, r.redirect); }
  } catch (e) { console.warn("Ad blocker skipped a request:", e); }
  return uv.fetch(event);
}

// ── Hiding empty ad boxes, and the page-side helpers uBlock Origin's filters call for ──
function pageScript() {
  // Runs first thing in the page, before Ultraviolet's own scripts, so it keeps clean copies of what it needs.
  return `(function(){var s=document.currentScript;if(s)s.remove();var F=window.fetch.bind(window),O=location.origin,seen=new Set(),sent=new Set(),timer=0,busy=false,MO=window.MutationObserver,SS=window.CSSStyleSheet,p=Promise,ST=window.setTimeout.bind(window);
var top=true;try{top=parent===self||parent.location.pathname.indexOf("/service/")!==0}catch(e){}
F(O+"${API}hello",{method:"POST",body:top?"top":""}).catch(function(){});
var QA=Document.prototype.querySelectorAll,GA=Element.prototype.getAttribute;
function scan(){timer=0;if(busy||document.hidden)return again();var c=[],i=[],n=0,a=QA.call(document,"[class],[id]");
for(var k=0;k<a.length&&n<3000;k++){var e=a[k],d=GA.call(e,"id"),v=GA.call(e,"class");if(d&&!sent.has("#"+d)){sent.add("#"+d);i.push(d);n++}if(v&&!seen.has(v)){seen.add(v);v.split(/\\s+/).forEach(function(x){if(x&&!sent.has(x)){sent.add(x);c.push(x);n++}})}}
if(!c.length&&!i.length)return;busy=true;
F(O+"${API}css",{method:"POST",body:JSON.stringify({c:c,i:i})}).then(function(r){return r.text()}).then(function(t){busy=false;if(t){var x=new SS();x.replaceSync(t);document.adoptedStyleSheets=[].concat(Array.from(document.adoptedStyleSheets),[x])}},function(){busy=false})}
function again(){if(!timer)timer=ST(scan,document.readyState==="complete"?900:350)}
function start(){again();new MO(again).observe(document.documentElement,{childList:true,subtree:true})}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",start);else start()})();`;
}
const safeTag = s => s.replace(/<\/(script)/gi, "<\\/$1");
function onResponse(ev) {
  try {
    const r = ev.data, req = r.request && r.request.request;
    if (!engine || !req || typeof r.body !== "string" || !["document", "iframe"].includes(req.destination)) return;
    if (!/text\/html/i.test(String(r.headers["content-type"] || ""))) return;
    const u = r.request.url, h = u.hostname;
    if (isOff(h)) return;
    const c = engine.getCosmeticsFilters({ url: u.href, hostname: h, domain: site(h), getBaseRules: true, getInjectionRules: true, getExtendedRules: false, getRulesFromDOM: false, getRulesFromHostname: true });
    if (!c.active) return;
    const head = /<head[^>]*>/i.exec(r.body), at = head ? head.index + head[0].length : 0;
    let html = r.body.slice(0, at) + `<script>${safeTag(pageScript())}</script>` + (c.styles ? `<style>${c.styles.replace(/<\//g, "<\\/")}</style>` : "");
    let rest = r.body.slice(at);
    if (c.scripts.length) {
      // after Ultraviolet's scripts, so these wrap the page's own fetch and timers
      const tag = `<script>document.currentScript.remove();${safeTag(c.scripts.map(s => `try{(function(){${s}\n})()}catch(e){}`).join("\n"))}</script>`;
      const j = rest.lastIndexOf(__uv$config.handler), k = j < 0 ? -1 : rest.indexOf("</script>", j);
      rest = k < 0 ? tag + rest : rest.slice(0, k + 9) + tag + rest.slice(k + 9);
    }
    r.body = html + rest;
  } catch (e) { console.warn("Ad blocker left this page alone:", e); }
}
async function api(event) {
  const what = new URL(event.request.url).pathname.slice(API.length), text = () => event.request.text();
  const ok = (b = "") => new Response(b, { headers: { "content-type": "text/plain", "cache-control": "no-store" } });
  try {
    if (what === "allow") { const u = await text(); if (decode(u)) allowOnce.add(u); return ok(); }
    const src = await sourceOf(event);
    if (!src) return ok();
    const h = hostOf(src);
    if (what === "hello") { if (await text() === "top") parentOf.delete(h); return ok(); }
    if (what === "css") {
      await stateReady; if (!engine || isOff(h)) return ok();
      const q = JSON.parse(await text());
      return ok(engine.getCosmeticsFilters({ url: src, hostname: h, domain: site(h), classes: q.c, ids: q.i, hrefs: [], getBaseRules: false, getInjectionRules: false, getExtendedRules: false, getRulesFromDOM: true, getRulesFromHostname: false }).styles);
    }
  } catch (e) {}
  return ok();
}

self.addEventListener("message", e => { if (e.data && e.data.mathspotAdblock) e.waitUntil(setState(e.data.mathspotAdblock)); });
stateReady.then(() => { if (state.on) load(); });
self.MathspotAdblock = { API, handle, api, attach: uv => uv.on("response", onResponse) };
