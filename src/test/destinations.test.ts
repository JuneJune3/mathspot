import { describe, expect, it } from "vitest";
import { approvedDestination, toUrl } from "@/lib/destinations";

describe("server destination policy", () => {
  it("allows curated games and ordinary search queries", () => {
    expect(approvedDestination("crazygames.com/game/slope")).toBe(
      "https://crazygames.com/game/slope",
    );
    expect(approvedDestination("how do I solve 2+2")).toBe(
      "https://www.google.com/search?q=how%20do%20I%20solve%202%2B2",
    );
  });

  it("rejects unapproved and lookalike destinations", () => {
    expect(approvedDestination("https://example.com/private")).toBeNull();
    expect(approvedDestination("https://crazygames.com.example.com/game/slope")).toBeNull();
    expect(approvedDestination("https://crazygames.com@example.com/game/slope")).toBeNull();
    expect(approvedDestination("http://127.0.0.1/admin")).toBeNull();
  });

  it("keeps the existing smart-address behavior", () => {
    expect(toUrl("poki.com")).toBe("https://poki.com");
    expect(toUrl("two plus two")).toBe("https://www.google.com/search?q=two%20plus%20two");
  });
});
