import { describe, expect, it } from "vitest";
import { cloudOptIn } from "@/lib/stealth";
import { openInput } from "@/lib/hyperbrowser.functions";

describe("cloud browser opt-in", () => {
  it("is off when no preference has been saved", () => {
    expect(cloudOptIn(null)).toBe(false);
    expect(cloudOptIn("false")).toBe(false);
  });

  it("is on only after an explicit enable", () => {
    expect(cloudOptIn("true")).toBe(true);
  });

  it("defaults the server request to the built-in proxy", () => {
    expect(openInput.parse({ query: "example.com" }).cloud).toBe(false);
    expect(openInput.parse({ query: "example.com", cloud: true }).cloud).toBe(true);
  });
});
