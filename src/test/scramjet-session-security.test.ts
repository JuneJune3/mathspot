import { describe, expect, it, vi } from "vitest";
import { isScramjetSessionActive } from "../../scripts/scramjet-session.mjs";
import { createScramjetToken, verifyScramjetToken } from "@/lib/scramjet-token.mjs";

const config = { url: "https://example.invalid", key: "sb_secret_test" };
const sessionId = "bb567b81-9263-4c0d-83d2-dd17691f1b52";

describe("durable Scramjet closure", () => {
  it("rejects a closed session even when its signature remains valid after restart", async () => {
    const secret = "test-session-secret-with-at-least-32-characters";
    const token = createScramjetToken(sessionId, Date.now() + 60_000, secret);
    expect(verifyScramjetToken(token, secret)?.sessionId).toBe(sessionId);
    const request = vi.fn<typeof fetch>().mockResolvedValue(new Response("[]"));
    expect(await isScramjetSessionActive(sessionId, config, request)).toBe(false);
  });
  it("allows only a matching durable active session", async () => {
    const request = vi.fn<typeof fetch>().mockResolvedValue(new Response(JSON.stringify([{ session_id: sessionId }])));
    expect(await isScramjetSessionActive(sessionId, config, request)).toBe(true);
    const input = request.mock.calls[0]?.[0];
    expect(input).toBeInstanceOf(URL);
    if (!(input instanceof URL)) throw new Error("Missing session lookup");
    expect(input.searchParams.get("session_id")).toBe(`eq.${sessionId}`);
    expect(input.searchParams.get("provider")).toBe("eq.scramjet");
    request.mockResolvedValue(new Response(JSON.stringify([{ session_id: "other" }])));
    expect(await isScramjetSessionActive(sessionId, config, request)).toBe(false);
  });
  it("fails closed if the session store cannot be checked", async () => {
    const request = vi.fn<typeof fetch>().mockRejectedValue(new Error("Unavailable"));
    expect(await isScramjetSessionActive(sessionId, config, request)).toBe(false);
    expect(await isScramjetSessionActive(sessionId, {}, request)).toBe(false);
  });
});