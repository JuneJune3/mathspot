import { describe, expect, it } from "vitest";
import { proxyRelayUrl } from "@/lib/proxy-relay";

describe("proxy relay addresses", () => {
  it("keeps authenticated relay addresses slash-terminated", () => {
    const url = proxyRelayUrl("https://mathspot.lovable.app", "session.expiry.signature");
    expect(url).toBe("wss://mathspot.lovable.app/wisp/session.expiry.signature/");
    expect(new URL(url).search).toBe("");
  });
  it("uses local websockets for local development", () => {
    expect(proxyRelayUrl("http://localhost:8080", "proof")).toBe("ws://localhost:8080/wisp/proof/");
  });
});