import { beforeEach, afterEach, describe, expect, it, vi } from "vitest";

const state = vi.hoisted(() => ({
  caller: "owner" as string | null,
  admin: true,
  approved: true,
  fileOwner: "owner",
  sessionOwner: "owner" as string | null,
  roomHost: "owner",
  filters: [] as [string, unknown][],
  updates: vi.fn(),
  inserts: vi.fn(),
  deletes: vi.fn(),
  file: vi.fn().mockResolvedValue("data:text/html;base64,SGVsbG8="),
  proof: null as { sessionId: string; expiresAt: number } | null,
  revoke: vi.fn(),
}));

vi.mock("@tanstack/react-start", () => ({
  createServerFn: () => {
    const builder = {
      middleware: () => builder,
      inputValidator: () => builder,
      handler: (handler: (args: any) => unknown) => handler,
    };
    return builder;
  },
}));
vi.mock("@tanstack/react-start/server", () => ({
  getRequest: () => ({ headers: new Headers(state.caller ? { authorization: "Bearer a.b.c" } : {}) }),
}));
vi.mock("@/integrations/supabase/auth-middleware", () => ({ requireSupabaseAuth: {} }));
vi.mock("@/lib/game-files.server", () => ({ readAuthorizedGameFile: state.file }));
vi.mock("@/lib/scramjet-token.mjs", () => ({
  verifyScramjetToken: () => state.proof,
  revokeScramjetSession: state.revoke,
}));

function client() {
  return { from: (table: string) => {
    const filters: [string, unknown][] = [];
    const builder = {
      select: () => builder,
      insert: (value: unknown) => { state.inserts(value); return Promise.resolve({ error: null }); },
      update: (value: unknown) => { state.updates(value); return builder; },
      delete: () => { state.deletes(); return builder; },
      eq: (column: string, value: unknown) => { filters.push([column, value]); state.filters.push([column, value]); return builder; },
      limit: () => builder,
      maybeSingle: async () => ({ error: null, data:
        table === "user_roles" ? (state.admin ? { id: "admin" } : null) :
        table === "game_submissions" ? (state.approved ? { id: "approved", submitted_by: state.fileOwner } : null) :
        table === "browser_sessions" ? { user_id: state.sessionOwner } :
        filters.some(([column, value]) => column === "host_id" && value !== state.roomHost) ? null :
        { id: "room", code: "ABC234", name: "Room", host_id: state.roomHost },
      }),
    };
    return builder;
  }, auth: { getClaims: async () => ({ error: null, data: { claims: { sub: state.caller } } }) } };
}
vi.mock("@/integrations/supabase/client.server", () => ({ supabaseAdmin: client() }));
vi.mock("@supabase/supabase-js", () => ({ createClient: client }));

import { callJoin, callKeepAlive } from "@/lib/calls.functions";
import { closeSite, openSite } from "@/lib/hyperbrowser.functions";
import { gameFileLink, getGameFile, reviewSubmission, submitGame } from "@/lib/games.functions";
import { movieSearchInput } from "@/lib/movies.functions";

// Invoke the real handler with a verified middleware context; no provider calls.
function invoke(fn: unknown, data: unknown, userId = "owner") {
  return (fn as (args: unknown) => Promise<any>)({ data, context: { userId, supabase: client() } });
}

beforeEach(() => {
  vi.clearAllMocks();
  state.caller = "owner";
  state.admin = true;
  state.approved = true;
  state.fileOwner = "owner";
  state.sessionOwner = "owner";
  state.roomHost = "owner";
  state.filters = [];
  state.proof = null;
  vi.stubEnv("SUPABASE_URL", "https://example.invalid");
  vi.stubEnv("SUPABASE_PUBLISHABLE_KEY", "sb_publishable_test");
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

describe("selected security boundaries", () => {
  it("guests cannot start metered cloud browser sessions", async () => {
    state.caller = null;
    const fetchSpy = vi.spyOn(globalThis, "fetch");
    await expect(invoke(openSite, {
      query: "https://example.com",
      provider: "steel",
      cloud: true,
    })).rejects.toThrow("Sign in to use a cloud browser");
    expect(fetchSpy).not.toHaveBeenCalled();
    expect(state.inserts).not.toHaveBeenCalled();
  });
  it("member submissions always enter the pending review queue", async () => {
    await invoke(submitGame, { title: "Game", category: "Casual", description: "", kind: "url", gameUrl: "https://example.com" }, "member");
    expect(state.inserts).toHaveBeenCalledWith(expect.objectContaining({ status: "pending", submitted_by: "member" }));
  });
  it("the owner admin can approve uploads without a second admin", async () => {
    await expect(invoke(reviewSubmission, { id: "own-submission", decision: "approved", note: "" }))
      .resolves.toEqual({ ok: true });
    expect(state.updates).toHaveBeenCalledWith(expect.objectContaining({ status: "approved", reviewed_by: "owner" }));
  });
  it("ordinary members still cannot approve uploads", async () => {
    state.admin = false;
    await expect(invoke(reviewSubmission, { id: "submission", decision: "approved", note: "" }, "member"))
      .rejects.toThrow("Admins only");
    expect(state.updates).not.toHaveBeenCalled();
  });
  it("members cannot submit another member's file", async () => {
    await expect(invoke(submitGame, { title: "Game", kind: "file", filePath: "other/game.html" }, "member"))
      .rejects.toThrow("belong to your account");
    expect(state.inserts).not.toHaveBeenCalled();
  });
  it("legacy approved entries cannot expose another member's file", async () => {
    state.fileOwner = "other";
    await expect(invoke(getGameFile, { path: "owner/game.html" })).rejects.toThrow("not available");
    expect(state.file).not.toHaveBeenCalled();
  });
  it("review downloads reject mismatched file ownership", async () => {
    state.fileOwner = "other";
    await expect(invoke(gameFileLink, { path: "owner/game.html" })).rejects.toThrow("not available");
    expect(state.file).not.toHaveBeenCalled();
  });
  it("joining another host's call never extends its lifetime", async () => {
    await invoke(callJoin, { code: "ABC234" }, "visitor");
    expect(state.updates).not.toHaveBeenCalled();
  });
  it("only the host can refresh a call room", async () => {
    await expect(invoke(callKeepAlive, { code: "ABC234" }, "visitor")).rejects.toThrow();
    expect(state.filters).toContainEqual(["host_id", "visitor"]);
    state.filters = [];
    await expect(invoke(callKeepAlive, { code: "ABC234" })).resolves.toEqual({ ok: true });
    expect(state.filters).toContainEqual(["host_id", "owner"]);
  });
  it("another user cannot delete or stop a cloud session", async () => {
    state.caller = "visitor";
    await expect(invoke(closeSite, { sessionId: "session", provider: "steel" })).rejects.toThrow("owner");
    expect(state.deletes).not.toHaveBeenCalled();
  });
  it("a guest needs a valid proof matching the proxy session", async () => {
    state.caller = null;
    state.sessionOwner = null;
    await expect(invoke(closeSite, { sessionId: "session", provider: "scramjet" })).rejects.toThrow("owner");
    state.proof = { sessionId: "different", expiresAt: Date.now() + 1000 };
    await expect(invoke(closeSite, { sessionId: "session", provider: "scramjet", scramjetToken: "proof" })).rejects.toThrow("owner");
    expect(state.revoke).not.toHaveBeenCalled();
    state.proof = { sessionId: "session", expiresAt: Date.now() + 1000 };
    await expect(invoke(closeSite, { sessionId: "session", provider: "scramjet", scramjetToken: "proof" })).resolves.toEqual({ ok: true });
    expect(state.revoke).toHaveBeenCalledWith("session");
  });
  it("withdrawn approval blocks new downloads", async () => {
    state.approved = false;
    await expect(invoke(getGameFile, { path: "owner/game.html" })).rejects.toThrow("approved");
    expect(state.file).not.toHaveBeenCalled();
    expect(state.filters).toContainEqual(["status", "approved"]);
  });
  it("approved games return bytes without reusable storage links", async () => {
    expect((await invoke(getGameFile, { path: "owner/game.html" })).url).toMatch(/^data:text\/html;base64,/);
    expect(state.file).toHaveBeenCalledWith("owner/game.html");
  });
  it("a former admin cannot request review files", async () => {
    state.admin = false;
    await expect(invoke(gameFileLink, { path: "owner/game.html" })).rejects.toThrow("Admins only");
    expect(state.file).not.toHaveBeenCalled();
  });
  it("movie search only accepts the two supported catalog types", () => {
    expect(movieSearchInput.safeParse({ type: "../../account", query: "test" }).success).toBe(false);
    expect(movieSearchInput.parse({ type: "movie", query: "test" }).type).toBe("movie");
  });
});