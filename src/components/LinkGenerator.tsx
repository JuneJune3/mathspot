import { useState, type FormEvent } from "react";
import {
  Shield, Zap, AlertTriangle, Globe, Bot, Network, Umbrella, Lock,
  UserCheck, School, LayoutGrid, GraduationCap, Cloud, Eye, Briefcase,
  Fish, Waves, EyeOff, Filter, Search, Copy, Check, Sparkles, RefreshCw
} from "lucide-react";
import {
  BLOCKERS,
  consumeDailyLink,
  randomSchoolEnding,
  randomSchoolOrigin,
  readDailyLinkUsage,
  normalizeLinkEnding,
  LINK_DAILY_LIMIT,
} from "@/lib/school-links";
import { shortenSchoolLink } from "@/lib/links.functions";

const BLOCKER_ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
  fortiguard: Shield,
  lightspeed: Zap,
  "palo-alto": AlertTriangle,
  "blocksi-web": Globe,
  "blocksi-ai": Bot,
  linewize: Network,
  "cisco-umbrella": Umbrella,
  securly: Lock,
  goguardian: UserCheck,
  lanschool: School,
  contentkeeper: LayoutGrid,
  "aristotle-k12": GraduationCap,
  "senso-cloud": Cloud,
  deledao: Eye,
  iboss: Briefcase,
  sophos: Fish,
  barracuda: Waves,
  qustodio: EyeOff,
  "dns-filter": Filter,
};

export default function LinkGenerator() {
  const [selectedBlocker, setSelectedBlocker] = useState<string>("securly");
  const [customEnding, setCustomEnding] = useState("");
  const [generatedLink, setGeneratedLink] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [useTinyUrl, setUseTinyUrl] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const usage = typeof window !== "undefined" ? readDailyLinkUsage(localStorage) : { date: "", count: 0 };

  const handleGenerate = async (e?: FormEvent) => {
    if (e) e.preventDefault();
    setError(null);
    setCopied(false);

    const check = consumeDailyLink(localStorage);
    if (!check.allowed) {
      setError(`Daily limit reached (${LINK_DAILY_LIMIT}/day). Come back tomorrow!`);
      return;
    }

    const baseOrigin = randomSchoolOrigin();
    const ending = customEnding.trim() ? normalizeLinkEnding(customEnding) : randomSchoolEnding();
    const fullUrl = `${baseOrigin}/${ending}`;

    if (useTinyUrl) {
      try {
        setLoading(true);
        const res = await shortenSchoolLink({ data: { url: fullUrl } });
        setGeneratedLink(res.url);
      } catch {
        setGeneratedLink(fullUrl);
      } finally {
        setLoading(false);
      }
    } else {
      setGeneratedLink(fullUrl);
    }
  };

  const handleCopy = async () => {
    if (!generatedLink) return;
    await navigator.clipboard.writeText(generatedLink);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="max-w-3xl mx-auto p-4 sm:p-6 text-white space-y-6">
      {/* Header */}
      <div className="text-center space-y-2">
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">School Link Generator</h1>
        <p className="text-xs sm:text-sm text-neutral-400">
          Pick your school filter to generate a fresh, disguised bypass link.
        </p>
      </div>

      {/* 19 Blocker Minimalist Grid */}
      <div className="rounded-2xl border border-neutral-800 bg-[#0c0c0e] p-4">
        <div className="flex items-center justify-between mb-3 px-1">
          <span className="text-xs font-medium uppercase tracking-wider text-neutral-400">
            Target School Blocker
          </span>
          <span className="text-[11px] text-neutral-500 font-mono">
            {LINK_DAILY_LIMIT - usage.count} links left today
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-5 gap-2 max-h-64 overflow-y-auto pr-1">
          {BLOCKERS.map(([id, name]) => {
            const Icon = BLOCKER_ICONS[id] || Shield;
            const isSelected = selectedBlocker === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setSelectedBlocker(id)}
                className={`flex flex-col items-center justify-center p-3 rounded-xl border text-center transition-all cursor-pointer ${
                  isSelected
                    ? "bg-white text-black border-white shadow-sm"
                    : "bg-[#141417] border-neutral-800 text-neutral-300 hover:border-neutral-700 hover:text-white"
                }`}
              >
                <Icon className={`w-5 h-5 mb-1.5 ${isSelected ? "text-black" : "text-neutral-400"}`} />
                <span className="text-[11px] font-medium leading-tight truncate w-full">{name}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Stealth Options & Ending */}
      <div className="rounded-2xl border border-neutral-800 bg-[#0c0c0e] p-4 space-y-4">
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
          <div className="flex-1">
            <label className="block text-xs text-neutral-400 mb-1">
              Custom Path Ending (optional)
            </label>
            <div className="flex items-center rounded-xl border border-neutral-800 bg-[#141417] px-3 py-2">
              <span className="text-xs text-neutral-500 font-mono pr-1">random-site.pages.dev/</span>
              <input
                type="text"
                value={customEnding}
                onChange={(e) => setCustomEnding(e.target.value)}
                placeholder="leave blank for random disguise"
                className="w-full bg-transparent text-xs text-white placeholder-neutral-600 outline-none font-mono"
              />
            </div>
          </div>

          <label className="flex items-center gap-2 cursor-pointer sm:pt-5 select-none">
            <input
              type="checkbox"
              checked={useTinyUrl}
              onChange={(e) => setUseTinyUrl(e.target.checked)}
              className="accent-white rounded cursor-pointer"
            />
            <span className="text-xs text-neutral-300">TinyURL disguise</span>
          </label>
        </div>

        {error && <p className="text-xs text-red-400">{error}</p>}

        <button
          type="button"
          disabled={loading || usage.count >= LINK_DAILY_LIMIT}
          onClick={() => handleGenerate()}
          className="w-full flex items-center justify-center gap-2 py-3 rounded-xl bg-white text-black font-semibold text-sm hover:bg-neutral-200 disabled:opacity-40 disabled:cursor-not-allowed transition-all cursor-pointer shadow-md"
        >
          {loading ? (
            <RefreshCw className="w-4 h-4 animate-spin" />
          ) : (
            <Sparkles className="w-4 h-4" />
          )}
          {loading ? "Generating Link..." : "Generate School Bypass Link"}
        </button>
      </div>

      {/* Generated Result Card */}
      {generatedLink && (
        <div className="rounded-2xl border border-neutral-700 bg-[#121215] p-4 space-y-3">
          <div className="flex items-center justify-between text-xs text-neutral-400">
            <span>Disguised link ready:</span>
            <span className="text-emerald-400 font-medium">Bypass Active</span>
          </div>

          <div className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-black border border-neutral-800">
            <span className="text-xs font-mono text-white truncate pl-2">{generatedLink}</span>
            <button
              onClick={handleCopy}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white text-black text-xs font-semibold hover:bg-neutral-200 transition-colors cursor-pointer shrink-0"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-black" /> : <Copy className="w-3.5 h-3.5 text-black" />}
              {copied ? "Copied" : "Copy"}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
