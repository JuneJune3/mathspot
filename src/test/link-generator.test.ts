import { describe, it, expect } from "vitest";
import {
  buildCloudflareLink,
  buildSiteLink,
  normalizeLinkEnding,
} from "@/components/LinkGenerator";
import { SLOT_CAPS } from "@/lib/hyperbrowser.functions";

describe("site-only links", () => {
  it("always points at the current site even if another site is pasted", () => {
    expect(buildSiteLink("https://mathspot.lovable.app", "https://evil.com/proxy")).toBe(
      "https://mathspot.lovable.app/proxy",
    );
  });

  it("opens the real Games screen instead of a missing page", () => {
    expect(buildSiteLink("https://mathspot.lovable.app", "games")).toBe(
      "https://mathspot.lovable.app/?view=gaming",
    );
  });

  it("follows a custom site address when it changes", () => {
    expect(buildSiteLink("https://new-mathspot.app", "")).toBe("https://new-mathspot.app/");
  });
});

describe("custom Cloudflare school links", () => {
  it("turns a friendly name into a simple lowercase ending", () => {
    expect(normalizeLinkEnding("Math Class 101!")).toBe("math-class-101");
  });

  it("uses a school-related Cloudflare address without an account subdomain", () => {
    const link = buildCloudflareLink("games", "Homework Help");
    expect(link).toBe("https://mathspot-class.pages.dev/homework-help?page=%3Fview%3Dgaming");
    expect(link).not.toContain("junejuneeditz");
    expect(link).not.toContain("id-preview");
    expect(link).not.toContain("lovable");
  });

  it("keeps the destination on MathSpot even if another site is pasted as the page", () => {
    const link = new URL(buildCloudflareLink("https://evil.com/games", "study-room"));
    expect(link.searchParams.get("page")).toBe("?view=gaming");
  });
});

describe("browser slots", () => {
  it("Hyperbrowser allows 1 session at a time", () => {
    expect(SLOT_CAPS.hyperbrowser).toBe(1);
  });
});
