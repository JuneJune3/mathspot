import { describe, expect, it } from "vitest";
import { cloudOptIn } from "@/lib/stealth";

describe("cloud browser opt-in", () => {
  it("is off when no preference has been saved", () => {
    expect(cloudOptIn(null)).toBe(false);
    expect(cloudOptIn("false")).toBe(false);
  });

  it("is on only after an explicit enable", () => {
    expect(cloudOptIn("true")).toBe(true);
  });
});
