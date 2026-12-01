import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { approvedDestination } from "@/lib/destinations";

/** Reports whether an approved URL can be shown in an iframe. Unapproved hosts are never fetched. */
export const checkFrame = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) => z.object({ url: z.string().url().max(2000).refine((u) => /^https?:\/\//i.test(u)) }).parse(d))
  .handler(async ({ data }) => {
    const destination = approvedDestination(data.url);
    if (!destination) return { frameable: false };
    const ctrl = new AbortController();
    const t = setTimeout(() => ctrl.abort(), 6000);
    try {
      // Do not follow redirects: an approved host must not bounce the server to
      // an arbitrary destination.
      const res = await fetch(destination, { method: "GET", redirect: "manual", signal: ctrl.signal });
      res.body?.cancel().catch(() => {});
      if (res.status >= 300) return { frameable: false };
      const xfo = (res.headers.get("x-frame-options") ?? "").toLowerCase();
      if (xfo.includes("deny") || xfo.includes("sameorigin")) return { frameable: false };
      const csp = (res.headers.get("content-security-policy") ?? "").toLowerCase();
      const fa = csp.split(";").map((s) => s.trim()).find((s) => s.startsWith("frame-ancestors"));
      if (fa && !/\s\*(\s|$)/.test(fa)) return { frameable: false };
      return { frameable: true };
    } catch {
      return { frameable: false };
    } finally {
      clearTimeout(t);
    }
  });
