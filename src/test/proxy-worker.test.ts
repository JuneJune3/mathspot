import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import { describe, expect, it, vi } from "vitest";

function worker() {
  let listener: ((event: any) => void) | undefined;
  const loadConfig = vi.fn().mockResolvedValue(undefined);
  const proxyFetch = vi.fn().mockResolvedValue("proxied");
  const directFetch = vi.fn();
  runInNewContext(readFileSync("public/sw.js", "utf8"), {
    URL,
    importScripts: () => {},
    $scramjetLoadWorker: () => ({ ScramjetServiceWorker: class {
      loadConfig = loadConfig;
      route = () => true;
      fetch = proxyFetch;
    } }),
    fetch: directFetch,
    self: { location: { origin: "https://mathspot.lovable.app" },
      addEventListener: (_name: string, handler: (event: any) => void) => { listener = handler; } },
  });
  return { dispatch: (url: string, respondWith: (promise: Promise<unknown>) => void) => {
    if (!listener) throw new Error("Missing fetch handler");
    listener({ request: { url }, respondWith });
  }, loadConfig, proxyFetch };
}

describe("proxy worker initialization", () => {
  it("does not open proxy storage while loading the app", () => {
    const w = worker();
    const respond = vi.fn();
    w.dispatch("https://mathspot.lovable.app/", respond);
    w.dispatch("https://mathspot.lovable.app/baremux/index.js", respond);
    expect(respond).not.toHaveBeenCalled();
    expect(w.loadConfig).not.toHaveBeenCalled();
  });
  it("loads proxy configuration for actual proxy requests", async () => {
    const w = worker();
    let response: Promise<unknown> | undefined;
    w.dispatch("https://mathspot.lovable.app/scramjet/https%3A%2F%2Fexample.com", (promise) => { response = promise; });
    expect(await response).toBe("proxied");
    expect(w.loadConfig).toHaveBeenCalledOnce();
    expect(w.proxyFetch).toHaveBeenCalledOnce();
  });
});