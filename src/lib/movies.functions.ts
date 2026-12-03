import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { z } from "zod";

export const movieSearchInput = z.object({
  type: z.enum(["movie", "tv"]),
  query: z.string().trim().max(200).default(""),
});

export const searchMovies = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => movieSearchInput.parse(d))
  .handler(async ({ data }) => {
    const key = process.env["TMDB_API_KEY"];
    if (!key) throw new Error("Movie search is awaiting a new private catalog key.");
    const url = new URL(`https://api.themoviedb.org/3/${data.query ? `search/${data.type}` : `${data.type}/popular`}`);
    url.searchParams.set("api_key", key);
    if (data.query) url.searchParams.set("query", data.query);
    const response = await fetch(url, { signal: AbortSignal.timeout(10000) });
    if (!response.ok) throw new Error("Movie search is temporarily unavailable.");
    const body = await response.json() as { results?: { id: number; title?: string; name?: string; release_date?: string; first_air_date?: string; poster_path?: string }[] };
    return { items: (body.results ?? []).map((item) => ({
      id: item.id,
      title: item.title || item.name || "Untitled",
      year: (item.release_date || item.first_air_date || "").split("-")[0] || "N/A",
      poster: item.poster_path ? `https://image.tmdb.org/t/p/w500${item.poster_path}` : "",
      type: data.type,
    })) };
  });