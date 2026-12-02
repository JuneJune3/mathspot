import { useState, type FormEvent } from "react";

const CLOUDFLARE_ORIGIN = "https://mathspot-class.junejuneeditz.workers.dev";
// Enable only after the owner approves provisioning and the redirect is verified live.
const CLOUDFLARE_READY = false;

export function buildSiteLink(origin: string, path: string) {
  const clean = path.trim().replace(/^https?:\/\/[^/]+/i, "").replace(/^\/+/, "");
  return `${origin.replace(/\/$/, "")}/${clean}`;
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
  const cleanPath = path.trim().replace(/^https?:\/\/[^/]+/i, "").replace(/^\/+/, "");
  if (cleanPath) link.searchParams.set("page", cleanPath);
  return link.toString();
}

export default function LinkGenerator() {
  const [path, setPath] = useState("");
  const [ending, setEnding] = useState("homework-help");
  const [link, setLink] = useState("");
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState("");

  const generate = (e: FormEvent) => {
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
    setLink(buildCloudflareLink(path, cleanEnding));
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
          Cloudflare link setup is awaiting the owner's approval.
        </p>
      )}
      <form onSubmit={generate} className="space-y-4">
        <label className="block">
          <span className="mb-1 block text-sm text-site-import-muted-foreground">
            MathSpot page (optional)
          </span>
          <input
            value={path}
            onChange={(e) => setPath(e.target.value)}
            placeholder="games"
            className="w-full rounded-lg border border-site-import-card bg-site-import-border px-3 py-2 text-site-import-foreground outline-none"
            aria-label="Page"
          />
        </label>
        <label className="block">
          <span className="mb-1 block text-sm text-site-import-muted-foreground">
            Custom link ending
          </span>
          <div className="flex items-center rounded-lg border border-site-import-card bg-site-import-border">
            <span className="pl-3 text-sm text-site-import-muted-foreground">workers.dev/</span>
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
          disabled={!CLOUDFLARE_READY}
          className="w-full rounded-lg bg-site-import-foreground py-2 font-semibold text-site-import-background cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
        >
          Create Cloudflare Link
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
