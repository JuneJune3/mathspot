import { useEffect, useState, type FormEvent } from "react";

// Short links always point at MathSpot's public site, never a local or preview address.
const PUBLIC_ORIGIN = "https://mathspot.lovable.app";

export function buildSiteLink(origin: string, path: string) {
  const clean = path.trim().replace(/^https?:\/\/[^/]+/i, "").replace(/^\/+/, "");
  return `${origin.replace(/\/$/, "")}/${clean}`;
}

export function publicSiteOrigin(origin: string): string {
  const clean = origin.trim().replace(/\/$/, "");
  if (!clean || clean.includes("id-preview--") || /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(clean))
    return PUBLIC_ORIGIN;
  return clean;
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

export function tinyUrlCreateUrl(origin: string, path: string, ending: string): string {
  const params = new URLSearchParams({
    url: buildSiteLink(publicSiteOrigin(origin), path),
    alias: normalizeLinkEnding(ending),
  });
  return `https://tinyurl.com/api-create.php?${params.toString()}`;
}

export default function LinkGenerator() {
  const [origin, setOrigin] = useState("");
  const [path, setPath] = useState("");
  const [ending, setEnding] = useState("mathspot-class");
  const [link, setLink] = useState("");
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => setOrigin(publicSiteOrigin(window.location.origin)), []);

  const generate = async (e: FormEvent) => {
    e.preventDefault();
    const cleanEnding = normalizeLinkEnding(ending);
    setCopied(false);
    setLink("");
    setError("");
    if (cleanEnding.length < 5) {
      setError("Use at least 5 letters or numbers for the link ending.");
      return;
    }
    setBusy(true);
    try {
      const response = await fetch(tinyUrlCreateUrl(origin, path, cleanEnding));
      const result = (await response.text()).trim();
      if (!response.ok || !/^https:\/\/(www\.)?tinyurl\.com\//i.test(result)) {
        setError("That ending is taken or unavailable. Try another school-related ending.");
        return;
      }
      setLink(result);
    } catch {
      setError("Could not create the short link. Check your connection and try again.");
    } finally {
      setBusy(false);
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
        Create a custom school-friendly short link to MathSpot.
      </p>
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
            Custom short-link ending
          </span>
          <div className="flex items-center rounded-lg border border-site-import-card bg-site-import-border">
            <span className="pl-3 text-sm text-site-import-muted-foreground">tinyurl.com/</span>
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
            5–30 letters, numbers, or hyphens. Try mathspot-class or homework-help.
          </span>
        </label>
        {error && (
          <p role="alert" className="m-0 text-sm text-destructive">
            {error}
          </p>
        )}
        <button
          type="submit"
          disabled={busy || !origin}
          className="w-full rounded-lg bg-site-import-foreground py-2 font-semibold text-site-import-background cursor-pointer disabled:opacity-50"
        >
          {busy ? "Creating short link…" : "Create School Link"}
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
