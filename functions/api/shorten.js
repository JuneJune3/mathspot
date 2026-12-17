// Cloudflare Pages Function for mathspot-proxy: shortens a generated link with TinyURL.
// Runs server-side so the browser never hits TinyURL's CORS limits.
// Only links to our own *.pages.dev frontends are accepted, so this can't be used as an open shortener.

const json = (body, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json", "cache-control": "no-store" },
  });

export async function onRequestGet({ request }) {
  const target = new URL(request.url).searchParams.get("url") || "";
  let parsed;
  try {
    parsed = new URL(target);
  } catch {
    return json({ error: "invalid url" }, 400);
  }
  if (parsed.protocol !== "https:" || !parsed.hostname.endsWith(".pages.dev")) {
    return json({ error: "url not allowed" }, 400);
  }

  const services = [
    `https://tinyurl.com/api-create.php?url=${encodeURIComponent(target)}`,
    `https://is.gd/create.php?format=simple&url=${encodeURIComponent(target)}`,
  ];
  for (const api of services) {
    try {
      const res = await fetch(api, { headers: { "user-agent": "mathspot-link-gen" } });
      const text = (await res.text()).trim();
      if (res.ok && /^https:\/\/\S+$/.test(text)) return json({ short: text });
    } catch {
      // try the next service
    }
  }
  return json({ error: "shortener unavailable" }, 502);
}
