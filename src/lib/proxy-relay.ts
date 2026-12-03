/** Libcurl requires the entire relay address to end in a slash. */
export function proxyRelayUrl(origin: string, token: string): string {
  const url = new URL(`/wisp/${encodeURIComponent(token)}/`, origin);
  url.protocol = url.protocol === "https:" ? "wss:" : "ws:";
  return url.href;
}