import { useState, type FormEvent } from "react";
import { BLOCKERS } from "@/lib/school-links";
import { shortenSchoolLink } from "@/lib/links.functions";

const CLOUDFLARE_ORIGIN = "https://mathspot-class.pages.dev";
// The owner approved provisioning and the public redirect was verified live.
const CLOUDFLARE_READY = true;

const PAGE_OPTIONS = [
  ["", "MathSpot home"],
  ["games", "Games"],
  ["chat", "Chat"],
  ["music", "Music"],
  ["proxy", "Proxy"],
  ["account", "Account"],
  ["settings", "Settings"],
  ["links", "Link Generator"],
] as const;

const PAGE_PATHS: Record<string, string> = {
  "": "",
  home: "",
  games: "?view=gaming",
  gaming: "?view=gaming",
  chat: "?view=chat",
  music: "music",
  proxy: "proxy",
  account: "?view=profile",
  profile: "?view=profile",
  settings: "?view=settings",
  links: "?view=links",
  "link-generator": "?view=links",
  auth: "auth",
};

/** Maps friendly page names to real MathSpot screens and strips outside origins. */
export function normalizeMathSpotPage(path: string): string {
  const clean = path.trim().replace(/^https?:\/\/[^/]+/i, "").replace(/^\/+/, "");
  return PAGE_PATHS[clean.toLowerCase()] ?? "";
}

export function buildSiteLink(origin: string, path: string) {
  return `${origin.replace(/\/$/, "")}/${normalizeMathSpotPage(path)}`;
}

export function normalizeLinkEnding(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 30);
}

export function buildCloudflareLink(path: string, ending: string): string {
  const cleanEnding = normalizeLinkEnding(ending);
  const link = new URL(`/${cleanEnding}`, CLOUDFLARE_ORIGIN);
  const cleanPath = normalizeMathSpotPage(path);
  if (cleanPath) link.searchParams.set("page", cleanPath);
  return link.toString();
}

export default function LinkGenerator() {
  const [path, setPath] = useState("");
  const [ending, setEnding] = useState("homework-help");
  const [link, setLink] = useState("");
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState("");
  const [selectedBlocker, setSelectedBlocker] = useState("securly");
  const [useTinyUrl, setUseTinyUrl] = useState(false);
  const [loadingShort, setLoadingShort] = useState(false);

  const generate = async (e: FormEvent) => {
    e.preventDefault();
    if (!CLOUDFLARE_READY) return;
    const cleanEnding = normalizeLinkEnding(ending);
    setCopied(false);
    setLink("");
    setError("");
    if (cleanEnding.length < 5) {
      setError("Use at least 5 letters or numbers for the link ending.");
      return;
    }
    const fullUrl = buildCloudflareLink(path, cleanEnding);
    if (useTinyUrl) {
      try {
        setLoadingShort(true);
        const res = await shortenSchoolLink({ data: { url: fullUrl } });
        setLink(res.url);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to shorten link.");
      } finally {
        setLoadingShort(false);
      }
    } else {
      setLink(fullUrl);
    }
  };

  const copy = async () => {
    await navigator.clipboard.writeText(link);
    setCopied(true);
  };

  return (
    <div className="rounded-xl border border-site-import-card bg-site-import-background p-6 text-site-import-foreground">
      <h1 className="m-0 mb-2 text-2xl font-bold">School Link Generator</h1>
      <p className="m-0 mb-5 text-sm text-site-import-muted-foreground">
        Create a custom school-friendly Cloudflare link to MathSpot.
      </p>
      {!CLOUDFLARE_READY && (
        <p role="status" className="mb-4 text-sm text-site-import-muted-foreground">
          School address reserved. Redirect setup is not live yet.
        </p>
      )}
      <form onSubmit={generate} className="space-y-4">
        <label className="block">
          <span className="mb-1 block text-sm text-site-import-muted-foreground">
            MathSpot page
          </span>
          <select
            value={path}
            onChange={(e) => setPath(e.target.value)}
            className="w-full rounded-lg border border-site-import-card bg-site-import-border px-3 py-2 text-site-import-foreground outline-none"
            aria-label="Page"
          >
            {PAGE_OPTIONS.map(([value, label]) => (
              <option key={value || "home"} value={value}>{label}</option>
            ))}
          </select>
        </label>

        <div>
          <span className="mb-2 block text-xs font-semibold uppercase tracking-wider text-site-import-muted-foreground">
            Target Blocker
          </span>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 max-h-36 overflow-y-auto p-1 border border-site-import-card rounded-lg bg-site-import-border">
            {BLOCKERS.map(([id, name]) => (
              <button
                key={id}
                type="button"
                onClick={() => setSelectedBlocker(id)}
                className={`py-1 px-2 rounded text-[11px] font-medium truncate text-left cursor-pointer transition-colors ${
                  selectedBlocker === id
                    ? "bg-site-import-foreground text-site-import-background"
                    : "text-site-import-muted-foreground hover:text-site-import-foreground"
                }`}
              >
                {name}
              </button>
            ))}
          </div>
        </div>

        <label className="flex items-center gap-2 cursor-pointer pt-1">
          <input
            type="checkbox"
            checked={useTinyUrl}
            onChange={(e) => setUseTinyUrl(e.target.checked)}
            className="rounded border-site-import-card"
          />
          <span className="text-xs text-site-import-muted-foreground">
            Make it a TinyURL (extra stealth)
          </span>
        </label>

        <label className="block">
          <span className="mb-1 block text-sm text-site-import-muted-foreground">
            Custom link ending
          </span>
          <div className="flex items-center rounded-lg border border-site-import-card bg-site-import-border">
            <span className="pl-3 text-sm text-site-import-muted-foreground">pages.dev/</span>
            <input
              value={ending}
              onChange={(e) => setEnding(normalizeLinkEnding(e.target.value))}
              placeholder="homework-help"
              maxLength={30}
              required
              className="min-w-0 flex-1 bg-transparent px-1 py-2 text-site-import-foreground outline-none"
              aria-label="Custom link ending"
            />
          </div>
          <span className="mt-1 block text-xs text-site-import-muted-foreground">
            5–30 letters, numbers, or hyphens. Try homework-help or study-room.
          </span>
        </label>

        {error && (
          <p role="alert" className="m-0 text-sm text-destructive">
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={!CLOUDFLARE_READY || loadingShort}
          className="w-full rounded-lg bg-site-import-foreground py-2 font-semibold text-site-import-background cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {loadingShort ? "Shortening link..." : "Create Cloudflare Link"}
        </button>
      </form>

      {link && (
        <div className="mt-6 flex items-center justify-between gap-3 rounded-lg border border-site-import-card bg-site-import-border p-4">
          <a
            href={link}
            target="_blank"
            rel="noreferrer"
            className="min-w-0 flex-1 truncate text-sm text-site-import-foreground underline"
          >
            {link}
          </a>
          <button
            onClick={copy}
            className="shrink-0 rounded border border-site-import-card px-3 py-1 text-xs font-semibold text-site-import-foreground cursor-pointer"
          >
            {copied ? "Copied" : "Copy"}
          </button>
        </div>
      )}
    </div>
  );
}
