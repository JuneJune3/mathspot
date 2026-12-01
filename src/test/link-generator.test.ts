import { describe, it, expect } from "vitest";
import {
  buildSiteLink,
  normalizeLinkEnding,
  publicSiteOrigin,
  tinyUrlCreateUrl,
} from "@/components/LinkGenerator";
import { SLOT_CAPS } from "@/lib/hyperbrowser.functions";

describe("site-only links", () => {
  it("always points at the current site even if another site is pasted", () => {
    expect(buildSiteLink("https://mathspot.lovable.app", "https://evil.com/games")).toBe(
      "https://mathspot.lovable.app/games",
    );
  });

  it("follows a custom site address when it changes", () => {
    expect(buildSiteLink("https://new-mathspot.app", "")).toBe("https://new-mathspot.app/");
  });

  it("never generates a local or id-preview destination", () => {
    expect(publicSiteOrigin("http://localhost:8080")).toBe("https://mathspot.lovable.app");
    expect(publicSiteOrigin("https://id-preview--example.lovable.app")).toBe(
      "https://mathspot.lovable.app",
    );
  });
});

describe("custom school short links", () => {
  it("turns a friendly name into a simple lowercase ending", () => {
    expect(normalizeLinkEnding("Math Class 101!")).toBe("math-class-101");
  });

  it("sends the custom ending and public MathSpot destination to TinyURL", () => {
    const request = new URL(tinyUrlCreateUrl("http://localhost:8080", "games", "Homework Help"));
    expect(request.searchParams.get("alias")).toBe("homework-help");
    expect(request.searchParams.get("url")).toBe("https://mathspot.lovable.app/games");
  });
});

describe("browser slots", () => {
  it("Hyperbrowser allows 1 session at a time", () => {
    expect(SLOT_CAPS.hyperbrowser).toBe(1);
  });
});
