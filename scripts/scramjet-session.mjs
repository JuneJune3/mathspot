/** Check durable session state, failing closed on unavailable storage. */
export async function isScramjetSessionActive(sessionId, config, request = fetch) {
  if (!config.url || !config.key) return false;
  try {
    const url = new URL("/rest/v1/browser_sessions", config.url);
    url.searchParams.set("select", "session_id");
    url.searchParams.set("provider", "eq.scramjet");
    url.searchParams.set("session_id", `eq.${sessionId}`);
    url.searchParams.set("last_seen_at", `gte.${new Date(Date.now() - 30 * 60 * 1000).toISOString()}`);
    url.searchParams.set("limit", "1");
    const headers = { apikey: config.key };
    if (!config.key.startsWith("sb_")) headers.Authorization = `Bearer ${config.key}`;
    const response = await request(url, {
      headers, cache: "no-store", signal: AbortSignal.timeout(5000), redirect: "manual",
    });
    if (!response.ok) return false;
    const rows = await response.json();
    return Array.isArray(rows) && rows.length === 1 && rows[0]?.session_id === sessionId;
  } catch {
    return false;
  }
}