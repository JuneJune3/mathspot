export const PUBLISHED_MATHSPOT_ORIGIN = "https://mathspot.lovable.app";
export const LINK_DAILY_LIMIT = 5;
export const SCHOOL_LINK_ORIGINS = [
  "https://ap-biology-review.pages.dev",
  "https://chem-lab-notes.pages.dev",
  "https://english-lit-guide.pages.dev",
  "https://world-history-hub.pages.dev",
  "https://algebra-practice.pages.dev",
  "https://physics-study-aid.pages.dev",
  "https://geography-atlas.pages.dev",
  "https://spanish-vocab-quiz-di7.pages.dev",
  "https://cs-homework-help.pages.dev",
  "https://econ-review-sheet.pages.dev",
  "https://psych-flashcards.pages.dev",
  "https://stats-problem-set.pages.dev",
] as const;

export const BLOCKERS = [
  ["fortiguard", "FortiGuard"], ["lightspeed", "Lightspeed"], ["palo-alto", "Palo Alto"],
  ["blocksi-web", "Blocksi Web"], ["blocksi-ai", "Blocksi AI"], ["linewize", "Linewize"],
  ["cisco-umbrella", "Cisco Umbrella"], ["securly", "Securly"], ["goguardian", "GoGuardian"],
  ["lanschool", "LanSchool"], ["contentkeeper", "ContentKeeper"], ["aristotle-k12", "AristotleK12"],
  ["senso-cloud", "Senso Cloud"], ["deledao", "Deledao"], ["iboss", "iBoss"],
  ["sophos", "Sophos"], ["barracuda", "Barracuda"], ["qustodio", "Qustodio"], ["dns-filter", "DNS Filter"],
] as const;

const PAGE_PATHS: Record<string, string> = {
  "": "", home: "", games: "?view=gaming", gaming: "?view=gaming", chat: "?view=chat",
  music: "music", proxy: "proxy", account: "?view=profile", profile: "?view=profile",
  settings: "?view=settings", links: "?view=links", "link-generator": "?view=links", auth: "auth",
};

export function normalizeMathSpotPage(path: string): string {
  const clean = path.trim().replace(/^https?:\/\/[^/]+/i, "").replace(/^\/+/, "");
  return PAGE_PATHS[clean.toLowerCase()] ?? "";
}

export function buildSiteLink(_origin: string, path: string): string {
  return `${PUBLISHED_MATHSPOT_ORIGIN}/${normalizeMathSpotPage(path)}`;
}

export function normalizeLinkEnding(value: string): string {
  return value.trim().toLowerCase().replace(/[^a-z0-9-]+/g, "-").replace(/-+/g, "-").replace(/^-|-$/g, "").slice(0, 30);
}

export function buildCloudflareLink(path: string, ending: string, origin: string = SCHOOL_LINK_ORIGINS[0]): string {
  const cleanEnding = normalizeLinkEnding(ending);
  const link = new URL(`/${cleanEnding}`, origin);
  const cleanPath = normalizeMathSpotPage(path);
  if (cleanPath) link.searchParams.set("page", cleanPath);
  return link.toString();
}

const ENDINGS = ["class-notes", "study-planner", "lesson-resources", "assignment-portal", "course-materials", "homework-folder"];
export function randomSchoolEnding(random: () => number = Math.random): string {
  const phrase = ENDINGS[Math.floor(random() * ENDINGS.length)] ?? ENDINGS[0];
  const suffix = Math.floor(random() * 46655).toString(36).padStart(3, "0");
  return `${phrase}-${suffix}`;
}

export function randomSchoolOrigin(random: () => number = Math.random): string {
  return SCHOOL_LINK_ORIGINS[Math.floor(random() * SCHOOL_LINK_ORIGINS.length)] ?? SCHOOL_LINK_ORIGINS[0];
}

type LinkStorage = Pick<Storage, "getItem" | "setItem">;
type Usage = { date: string; count: number };
const USAGE_KEY = "mathspot_link_usage";

function usageDate(now: Date): string { return now.toISOString().slice(0, 10); }
export function readDailyLinkUsage(storage: LinkStorage, now = new Date()): Usage {
  try {
    const parsed = JSON.parse(storage.getItem(USAGE_KEY) ?? "null") as Partial<Usage> | null;
    if (parsed?.date === usageDate(now) && Number.isInteger(parsed.count) && Number(parsed.count) >= 0) {
      return { date: parsed.date, count: Math.min(Number(parsed.count), LINK_DAILY_LIMIT) };
    }
  } catch { /* Reset malformed local usage. */ }
  return { date: usageDate(now), count: 0 };
}

export function consumeDailyLink(storage: LinkStorage, now = new Date()): Usage & { allowed: boolean } {
  const usage = readDailyLinkUsage(storage, now);
  if (usage.count >= LINK_DAILY_LIMIT) return { ...usage, allowed: false };
  const next = { ...usage, count: usage.count + 1 };
  storage.setItem(USAGE_KEY, JSON.stringify(next));
  return { ...next, allowed: true };
}
