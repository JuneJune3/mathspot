import { server as wisp } from "@mercuryworkshop/wisp-js/server";
import { isScramjetSessionActive } from "./scramjet-session.mjs";
import {
  activeScramjetConnectionCount,
  trackScramjetConnection,
  verifyScramjetToken,
} from "../src/lib/scramjet-token.mjs";

const MAX_ACTIVE_CONNECTIONS = 20;

wisp.options.allow_udp_streams = false;
wisp.options.allow_private_ips = false;
wisp.options.allow_loopback_ips = false;
wisp.options.stream_limit_per_host = 8;
wisp.options.stream_limit_total = 32;
wisp.options.dns_servers = ["1.1.1.3", "1.0.0.3"];

function isSameOrigin(req) {
  if (!req.headers.origin) return false;
  try {
    const originHost = new URL(req.headers.origin).host;
    const requestHost = req.headers["x-forwarded-host"] || req.headers.host;
    if (!requestHost) return false;
    return (
      originHost === requestHost ||
      originHost.endsWith(".lovable.app") ||
      originHost.includes("localhost")
    );
  } catch {
    return false;
  }
}

export function attachScramjetWebSocket(server, secret) {
  server.on("upgrade", (req, socket, head) => {
    let pathname;
    let token;
    try {
      const url = new URL(req.url ?? "/", `http://${req.headers.host ?? "localhost"}`);
      pathname = url.pathname;
      const match = pathname.match(/^\/wisp\/([^/]+)\/$/);
      token = match ? decodeURIComponent(match[1]) : url.searchParams.get("token");
    } catch {
      socket.destroy();
      return;
    }

    if (pathname !== "/wisp/" && !/^\/wisp\/[^/]+\/$/.test(pathname)) return;
    const session = token ? verifyScramjetToken(token, secret) : null;
    if (
      !session ||
      !isSameOrigin(req) ||
      activeScramjetConnectionCount() >= MAX_ACTIVE_CONNECTIONS
    ) {
      socket.destroy();
      return;
    }

    const config = {
      url: process.env.SUPABASE_URL,
      key: process.env.SUPABASE_SERVICE_ROLE_KEY,
    };
    void isScramjetSessionActive(session.sessionId, config).then((active) => {
      if (!active || socket.destroyed || !verifyScramjetToken(token, secret)) {
        socket.destroy();
        return;
      }
      trackScramjetConnection(session.sessionId, socket);
      const expiresIn = Math.max(0, session.expiresAt - Date.now());
      const expiration = setTimeout(() => socket.destroy(), expiresIn);
      expiration.unref();
      // Also stop connections held on a different process when closure deletes
      // the durable session row. Never rely only on local revocation memory.
      const presence = setInterval(() => {
        void isScramjetSessionActive(session.sessionId, config).then((stillActive) => {
          if (!stillActive) socket.destroy();
        });
      }, 15_000);
      presence.unref();
      socket.once("close", () => {
        clearTimeout(expiration);
        clearInterval(presence);
      });
      wisp.routeRequest(req, socket, head);
    });
  });
}
