import React, { useState } from "react";
import { Search, Globe, ExternalLink, Shield } from "lucide-react";
import { SCHOOL_LINK_ORIGINS } from "@/lib/school-links";
import { SEARCH_ENGINES, type SearchEngine } from "@/lib/destinations";

interface ProxySearchProps {
  defaultUrl?: string;
}

function toUrl(input: string, engine: SearchEngine): string {
  try { return new URL(input).toString(); } catch {}
  try {
    const withProto = new URL("https://" + input);
    if (withProto.hostname.includes(".")) return withProto.toString();
  } catch {}
  return (SEARCH_ENGINES[engine] ?? SEARCH_ENGINES.bing)(input);
}

function randomProxy(): string {
  return SCHOOL_LINK_ORIGINS[Math.floor(Math.random() * SCHOOL_LINK_ORIGINS.length)] ?? SCHOOL_LINK_ORIGINS[0];
}

export default function ProxySearch({ defaultUrl = "" }: ProxySearchProps) {
  const [inputUrl, setInputUrl] = useState(defaultUrl);
  const [engine, setEngine] = useState<SearchEngine>("bing");
  const [proxyUrl, setProxyUrl] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const val = inputUrl.trim();
    if (!val) return;

    setIsLoading(true);
    const target = toUrl(val, engine);
    const origin = randomProxy();
    const url = `${origin}/?url=${encodeURIComponent(target)}`;
    setProxyUrl(url);
  };

  return (
    <div className="flex flex-col h-full w-full bg-[#090A0F] text-white p-4 gap-4 rounded-xl border border-neutral-800">
      {/* Search Bar */}
      <form
        onSubmit={handleSearch}
        className="flex items-center gap-2 bg-[#12131A] p-2 rounded-xl border border-neutral-800 shadow-md"
      >
        <div className="flex items-center pl-2 text-neutral-400">
          <Globe className="w-4 h-4" />
        </div>

        <select
          value={engine}
          onChange={(e) => setEngine(e.target.value as SearchEngine)}
          className="bg-[#1c1d24] text-xs text-white border border-neutral-700 rounded-lg px-2 py-1.5 outline-none cursor-pointer hover:border-neutral-500"
          title="Search Engine"
        >
          <option value="bing">Bing</option>
          <option value="brave">Brave</option>
          <option value="duckduckgo">DuckDuckGo</option>
          <option value="google">Google</option>
        </select>

        <div className="relative flex-1">
          <input
            type="text"
            value={inputUrl}
            onChange={(e) => setInputUrl(e.target.value)}
            placeholder={`Search or enter a URL (e.g. crazygames.com)...`}
            className="w-full bg-[#090A0F] text-sm text-neutral-200 placeholder-neutral-500 px-3 py-1.5 rounded-lg border border-neutral-800 focus:outline-none focus:border-neutral-500 transition"
          />
        </div>

        <button
          type="submit"
          className="flex items-center gap-1.5 bg-white hover:bg-neutral-200 px-3.5 py-1.5 rounded-lg text-xs font-semibold text-black transition active:scale-95 cursor-pointer"
        >
          <Search className="w-3.5 h-3.5" /> Go
        </button>

        {proxyUrl && (
          <div className="flex items-center gap-2 pr-1 border-l border-neutral-800 pl-2">
            <a
              href={proxyUrl}
              target="_blank"
              rel="noreferrer"
              className="text-neutral-400 hover:text-white transition"
              title="Open in new tab"
            >
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </div>
        )}
      </form>

      <p className="text-[11px] text-neutral-500 m-0">Route: Epoxy (client-side TLS)</p>

      {/* Embed Display */}
      <div className="relative flex-1 min-h-[600px] w-full bg-[#050508] rounded-xl border border-neutral-800 overflow-hidden">
        {isLoading && !proxyUrl && (
          <div className="absolute inset-0 bg-[#090A0F]/90 backdrop-blur-sm z-10 flex flex-col items-center justify-center gap-3">
            <div className="w-8 h-8 border-3 border-white border-t-transparent rounded-full animate-spin" />
            <span className="text-xs text-neutral-400 font-mono">Connecting...</span>
          </div>
        )}

        {proxyUrl ? (
          <iframe
            src={proxyUrl}
            title="Proxy Window"
            className="w-full h-full border-0 bg-white"
            onLoad={() => setIsLoading(false)}
            sandbox="allow-scripts allow-same-origin allow-forms allow-popups allow-pointer-lock allow-downloads"
            allow="fullscreen; gamepad; autoplay"
          />
        ) : (
          <div className="flex flex-col items-center justify-center h-full text-center p-6 text-neutral-500 gap-2">
            <Shield className="w-10 h-10 text-neutral-700" />
            <p className="text-sm">Enter a URL or search term above to browse through Epoxy proxy.</p>
          </div>
        )}
      </div>
    </div>
  );
}
