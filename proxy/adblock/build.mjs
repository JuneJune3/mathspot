// Rebuilds the ad blocker with today's filter lists:  cd proxy/adblock && npm install && node build.mjs
import { FiltersEngine } from "@ghostery/adblocker";
import { build } from "esbuild";
import { gzipSync } from "node:zlib";
import { readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";

const UV = new URL("../public/uv/", import.meta.url).pathname, HERE = new URL("./", import.meta.url).pathname;
const RAW = "https://raw.githubusercontent.com/", CDN = RAW + "uBlockOrigin/uAssetsCDN/main/";
const LISTS = ["filters/filters.min.txt", "filters/badware.txt", "filters/privacy.txt", "filters/unbreak.txt", "filters/quick-fixes.txt", "thirdparties/easylist.txt", "thirdparties/easyprivacy.txt"];
const get = async u => { const r = await fetch(u); if (!r.ok) throw new Error(u + " " + r.status); return r.text(); };

const text = (await Promise.all(LISTS.map(l => get(CDN + l)))).join("\n");
const engine = FiltersEngine.parse(text, { loadPreprocessors: true, enableOptimizations: true, enableHtmlFiltering: false, loadExtendedSelectors: false });
engine.updateEnv(new Map([["ext_ublock", true], ["env_chromium", true], ["cap_user_stylesheet", true]]));
engine.updateResources(await get(RAW + "ghostery/adblocker/master/packages/adblocker/assets/ublock-origin/resources.json"), "1");
const ver = new Date().toISOString().slice(0, 16).replace(/\D/g, "");
for (const f of readdirSync(UV)) if (/^adblock-\d+\.bin$/.test(f)) rmSync(UV + f);
const raw = engine.serialize(), bin = gzipSync(raw, { level: 9 });
writeFileSync(`${UV}adblock-${ver}.bin`, bin);
await build({ entryPoints: [HERE + "worker.src.mjs"], bundle: true, minify: true, format: "iife", target: "chrome90", outfile: UV + "adblock.js", define: { __VER__: JSON.stringify(ver) }, legalComments: "none" });
writeFileSync(UV + "sw.js", readFileSync(UV + "sw.js", "utf8").replace(/adblock\.js\?v=\d+/, "adblock.js?v=" + ver));
console.log({ ver, raw: raw.length, gz: bin.length, js: readFileSync(UV + "adblock.js").length });
