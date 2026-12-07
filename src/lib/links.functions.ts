import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { SCHOOL_LINK_ORIGINS } from "@/lib/school-links";

export const shortenSchoolLink = createServerFn({ method: "POST" })
  .inputValidator((input: { url: string }) => z.object({ url: z.string().url().max(1000) }).parse(input))
  .handler(async ({ data }) => {
    const target = new URL(data.url);
    if (target.protocol !== "https:" || !SCHOOL_LINK_ORIGINS.includes(target.origin as typeof SCHOOL_LINK_ORIGINS[number])) {
      throw new Error("Only MathSpot school links can be shortened.");
    }
    const response = await fetch(`https://tinyurl.com/api-create.php?url=${encodeURIComponent(target.toString())}`, { redirect: "manual" });
    if (!response.ok) throw new Error(`TinyURL could not shorten this link (${response.status}).`);
    const shortUrl = (await response.text()).trim();
    if (!/^https:\/\/tinyurl\.com\/[a-zA-Z0-9_-]+$/.test(shortUrl)) throw new Error("TinyURL returned an invalid link.");
    return { url: shortUrl };
  });
