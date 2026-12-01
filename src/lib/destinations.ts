import { GAMES } from "@/lib/games";

const SEARCH_AND_MEDIA_HOSTS = [
  "google.com",
  "bing.com",
  "duckduckgo.com",
  "youtube.com",
  "spotify.com",
  "apple.com",
];

const APPROVED_HOSTS = new Set(
  [...GAMES.map((game) => game.url), ...SEARCH_AND_MEDIA_HOSTS].map((value) => {
    try {
      return new URL(value.includes("://") ? value : `https://${value}`).hostname.toLowerCase();
    } catch {
      return "";
    }
  }),
);
APPROVED_HOSTS.delete("");

export function toUrl(input: string): string {
  const query = input.trim();
  if (/^https?:\/\//i.test(query)) return query;
  if (/^[^\s]+\.[a-z]{2,}(\/.*)?$/i.test(query)) return `https://${query}`;
  return `https://www.google.com/search?q=${encodeURIComponent(query)}`;
}

/**
 * Returns a canonical URL only for destinations approved for server-side
 * fetching and metered cloud browsers. Subdomains of approved sites are allowed;
 * lookalike hosts, credentials, and non-HTTP protocols are rejected.
 */
export function approvedDestination(input: string): string | null {
  try {
    const url = new URL(toUrl(input));
    if (url.protocol !== "https:" && url.protocol !== "http:") return null;
    if (url.username || url.password) return null;
    const hostname = url.hostname.toLowerCase().replace(/\.$/, "");
    for (const approved of APPROVED_HOSTS) {
      if (hostname === approved || hostname.endsWith(`.${approved}`)) return url.toString();
    }
    return null;
  } catch {
    return null;
  }
}
