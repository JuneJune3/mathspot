import React, { useEffect, useRef, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { closeSite, openSite, type Live } from "@/lib/hyperbrowser.functions";
import { ScramjetBrowser } from "@/components/ScramjetBrowser";
import { checkFrame } from "@/lib/frame-check.functions";
import { cloudOptIn, KEYS, read } from "@/lib/stealth";
import { usePrefs } from "@/lib/prefs";
import { Search, Globe, RefreshCw, ExternalLink, Shield } from "lucide-react";
import { SEARCH_ENGINES, type SearchEngine } from "@/lib/destinations";

interface ProxySearchProps {
  defaultUrl?: string;
}

export default function ProxySearch({
  defaultUrl = "https://www.crazygames.com",
}: ProxySearchProps) {
  const [inputUrl, setInputUrl] = useState(defaultUrl);
  const [activeUrl, setActiveUrl] = useState(defaultUrl);
  const [engine, setEngine] = useState<SearchEngine>("bing");
  const [isLoading, setIsLoading] = useState(false);
  const [cloudError, setCloudError] = useState("");
  const [tier, setTier] = useState<"Direct" | "Proxy" | "Cloud" | "Scramjet">("Direct");
  const prefs = usePrefs();
  const open = useServerFn(openSite);
  const close = useServerFn(closeSite);
  const check = useServerFn(checkFrame);
  const [scramjetLive, setScramjetLive] = useState<Live | null>(null);
  const scramjetRef = useRef<Live | null>(null);
  const closeRef = useRef(close);
  closeRef.current = close;

  useEffect(() => {
    scramjetRef.current = scramjetLive;
  }, [scramjetLive]);

  useEffect(
    () => () => {
      const active = scramjetRef.current;
      if (active) {
        void closeRef
          .current({
            data: {
              sessionId: active.sessionId,
              provider: "scramjet",
              ...(active.scramjetToken ? { scramjetToken: active.scramjetToken } : {}),
            },
          })
          .catch((error) => {
            console.error("Could not close the Scramjet proxy session.", error);
          });
      }
    },
    [],
  );

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputUrl.trim()) return;
    const previous = scramjetRef.current;
    if (previous) {
      scramjetRef.current = null;
      void close({
        data: {
          sessionId: previous.sessionId,
          provider: "scramjet",
          ...(previous.scramjetToken ? { scramjetToken: previous.scramjetToken } : {}),
        },
      }).catch((error) => {
        console.error("Could not close the previous Scramjet proxy session.", error);
      });
    }
    setScramjetLive(null);

    let target = inputUrl.trim();

    if (!target.startsWith("http://") && !target.startsWith("https://")) {
      if (target.includes(".") && !target.includes(" ")) {
        target = "https://" + target;
      } else {
        target = (SEARCH_ENGINES[engine] ?? SEARCH_ENGINES.bing)(target);
      }
    }

    setIsLoading(true);
    setCloudError("");
    void route(target);
  };

  const route = async (target: string) => {
    const forceCloud = cloudOptIn(read(KEYS.cloudKernel));
    if (!forceCloud) {
      const direct = await check({ data: { url: target } }).catch(() => ({ frameable: false }));
      if (direct.frameable) {
        setTier("Direct");
        setActiveUrl(target);
        return;
      }
    }
    try {
      const live = await open({
        data: { query: target, provider: prefs.provider, cloud: forceCloud },
      });
      if (live.provider === "scramjet") {
        setTier("Scramjet");
        setActiveUrl("");
        setScramjetLive(live);
      } else {
        setTier("Cloud");
        setActiveUrl(live.liveUrl);
      }
    } catch (err) {
      setCloudError(
        (err as Error)?.message || "Every route failed. Try opening the site in a new tab.",
      );
      setTier("Direct");
      setActiveUrl(target);
    }
  };

  return (
    <div className="flex flex-col h-full w-full bg-[#090A0F] text-white p-4 gap-4 rounded-xl border border-neutral-800">
      {/* Search Bar & Engine Selector */}
      <form
        onSubmit={handleSearch}
        className="flex items-center gap-2 bg-[#12131A] p-2 rounded-xl border border-neutral-800 shadow-md"
      >
        <div className="flex items-center pl-2 text-neutral-400">
          <Globe className="w-4 h-4" />
        </div>

        {/* Engine Picker */}
        <select
          value={engine}
          onChange={(e) => setEngine(e.target.value as SearchEngine)}
          className="bg-[#1c1d24] text-xs text-white border border-neutral-700 rounded-lg px-2 py-1.5 outline-none cursor-pointer hover:border-neutral-500"
          title="Search Engine"
        >
          <option value="bing">Bing (No CAPTCHA)</option>
          <option value="brave">Brave (Slider)</option>
          <option value="duckduckgo">DuckDuckGo</option>
          <option value="google">Google (Strict)</option>
        </select>

        <div className="relative flex-1">
          <input
            type="text"
            value={inputUrl}
            onChange={(e) => setInputUrl(e.target.value)}
            placeholder={`Search ${engine.toUpperCase()} or enter a URL (e.g. crazygames.com)...`}
            className="w-full bg-[#090A0F] text-sm text-neutral-200 placeholder-neutral-500 px-3 py-1.5 rounded-lg border border-neutral-800 focus:outline-none focus:border-neutral-500 transition"
          />
        </div>

        <button
          type="submit"
          className="flex items-center gap-1.5 bg-white hover:bg-neutral-200 px-3.5 py-1.5 rounded-lg text-xs font-semibold text-black transition active:scale-95 cursor-pointer"
        >
          <Search className="w-3.5 h-3.5" /> Go
        </button>

        {activeUrl && (
          <div className="flex items-center gap-2 pr-1 border-l border-neutral-800 pl-2">
            <button
              type="button"
              onClick={() => {
                setIsLoading(true);
                const current = activeUrl;
                setActiveUrl("");
                setTimeout(() => setActiveUrl(current), 50);
              }}
              className="text-neutral-400 hover:text-white transition cursor-pointer"
              title="Reload Frame"
            >
              <RefreshCw className="w-3.5 h-3.5" />
            </button>
            <a
              href={activeUrl}
              target="_blank"
              rel="noreferrer"
              className="text-neutral-400 hover:text-white transition"
              title="Open in Direct Tab"
            >
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </div>
        )}
      </form>

      <p className="text-[11px] text-neutral-500 m-0">Route: {tier}</p>
      {cloudError && (
        <p role="status" className="text-xs text-red-400 m-0">
          {cloudError}
        </p>
      )}

      {/* Embed Display Container */}
      <div className="relative flex-1 min-h-[600px] w-full bg-[#050508] rounded-xl border border-neutral-800 overflow-hidden">
        {isLoading && (
          <div className="absolute inset-0 bg-[#090A0F]/90 backdrop-blur-sm z-10 flex flex-col items-center justify-center gap-3">
            <div className="w-8 h-8 border-3 border-white border-t-transparent rounded-full animate-spin" />
            <span className="text-xs text-neutral-400 font-mono">
              Routing through secure stream...
            </span>
          </div>
        )}

        {scramjetLive?.scramjetToken ? (
          <ScramjetBrowser
            key={scramjetLive.sessionId}
            url={scramjetLive.url}
            sessionId={scramjetLive.sessionId}
            token={scramjetLive.scramjetToken}
            onLoad={() => setIsLoading(false)}
            onError={(message) => {
              setCloudError(message);
              setIsLoading(false);
            }}
          />
        ) : scramjetLive ? (
          <p role="alert" className="grid h-full place-items-center text-center text-sm text-neutral-400">
            Scramjet could not start because its session token is missing.
          </p>
        ) : activeUrl ? (
          <iframe
            src={activeUrl}
            title="Proxy Window"
            className="w-full h-full border-0 bg-white"
            onLoad={() => setIsLoading(false)}
            sandbox="allow-scripts allow-same-origin allow-forms allow-popups allow-pointer-lock allow-downloads"
            allow="fullscreen; gamepad; autoplay"
          />
        ) : (
          <div className="flex flex-col items-center justify-center h-full text-center p-6 text-neutral-500 gap-2">
            <Shield className="w-10 h-10 text-neutral-700" />
            <p className="text-sm">
              Enter a search term or target URL above to initialize browsing.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
