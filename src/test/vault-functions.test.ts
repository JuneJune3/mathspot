import { webcrypto } from "node:crypto";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
const state = vi.hoisted(() => ({ rows: [] as any[], insert: vi.fn(), filters: [] as [string, unknown][], error: false }));
vi.mock("@tanstack/react-start", () => ({ createServerFn: () => {
  let validate: (data: unknown) => unknown = (data) => data;
  const builder = { middleware: () => builder, inputValidator: (fn: typeof validate) => { validate = fn; return builder; },
    handler: (fn: (args: any) => unknown) => async (args: any) => {
      if (!args.context?.userId) throw new Error("Unauthorized");
      return fn({ ...args, data: validate(args.data) });
    } };
  return builder;
} }));
vi.mock("@tanstack/react-start/server", () => ({ setResponseHeader: vi.fn() }));
vi.mock("@/integrations/supabase/auth-middleware", () => ({ requireSupabaseAuth: {} }));
import { vaultAdd, vaultList, vaultRemove, vaultReveal, vaultUpdate } from "@/lib/vault.functions";
import { encryptCredential } from "@/lib/vault-crypto.server";
const id = "aabbccdd-1234-4567-8910-aabbccddeeff";
const otherId = "aabbccdd-1234-4567-8910-aabbccddee00";
const credential = { siteName: "Example", siteUrl: "", username: "member", password: "test-password!", notes: "" };
function client() {
  return { from: () => {
    let filters: [string, unknown][] = [];
    let operation = "select";
    let values: any;
    const result = () => {
      const rows = state.rows.filter((row) => filters.every(([k, v]) => row[k] === v));
      if (operation === "update") rows.forEach((row) => Object.assign(row, values));
      if (operation === "delete") state.rows = state.rows.filter((row) => !rows.includes(row));
      return { data: rows, error: state.error ? { message: "Database error" } : null };
    };
    const builder = {
      select: () => builder,
      insert: async (row: any) => { state.insert(row); state.rows.push({ ...row, created_at: "2026-12-06" }); return { error: null }; },
      eq: (column: string, value: unknown) => { filters.push([column, value]); state.filters.push([column, value]); return builder; },
      order: async () => result(),
      update: (value: unknown) => { operation = "update"; values = value; return builder; },
      delete: () => { operation = "delete"; return builder; },
      maybeSingle: async () => { const value = result(); return { ...value, data: value.data[0] ?? null }; },
    };
    return builder;
  } };
}
function call(fn: unknown, data?: unknown, userId: string | null = "owner") {
  return (fn as (args: any) => Promise<any>)({ data, context: { userId, supabase: client() } });
}
beforeEach(() => { state.rows = []; state.filters = []; state.error = false; vi.clearAllMocks(); vi.stubGlobal("crypto", webcrypto); vi.stubEnv("VAULT_ENCRYPTION_KEY", "test-key"); });
afterEach(() => { vi.unstubAllGlobals(); vi.unstubAllEnvs(); });
describe("authenticated vault actions", () => {
  it("requires a signed-in member for every action", async () => {
    for (const fn of [vaultAdd, vaultList, vaultReveal, vaultUpdate, vaultRemove]) await expect(call(fn, { id }, null)).rejects.toThrow("Unauthorized");
    expect(state.insert).not.toHaveBeenCalled();
  });
  it("saves encrypted credentials under the verified caller, never a supplied user ID", async () => {
    await call(vaultAdd, { ...credential, user_id: "other" });
    const row = state.insert.mock.calls[0]?.[0];
    expect(row?.user_id).toBe("owner"); expect(row?.password).toBe(""); expect(row?.username).toBe(""); expect(row?.notes).toBe("");
    expect(row?.encrypted_payload).toMatch(/^v1\./); expect(row?.encrypted_payload).not.toContain(credential.password);
  });
  it("lists only the caller's credentials without returning passwords", async () => {
    const payload = await encryptCredential(credential, "test-key", "owner", id);
    state.rows = [{ id, user_id: "owner", encrypted_payload: payload, created_at: "2026-12-06" }, { id: otherId, user_id: "other", encrypted_payload: "invalid" }];
    const result = await call(vaultList);
    expect(result.rows).toHaveLength(1); expect(result.rows[0].username).toBe("member"); expect(result.rows[0]).not.toHaveProperty("password");
    expect(state.filters).toContainEqual(["user_id", "owner"]);
  });
  it("blocks another member's reveal, edit, and delete even with a known entry ID", async () => {
    state.rows = [{ id, user_id: "other" }];
    await expect(call(vaultReveal, { id })).rejects.toThrow("not in your vault");
    await expect(call(vaultUpdate, { ...credential, id })).rejects.toThrow("Could not update");
    await expect(call(vaultRemove, { id })).rejects.toThrow("Could not delete");
    expect(state.rows).toHaveLength(1);
  });
  it("edits, reveals, and deletes the owner's saved login", async () => {
    const result = await call(vaultAdd, credential);
    await call(vaultUpdate, { ...credential, id: result.id, password: "new-test-password" });
    expect((await call(vaultReveal, { id: result.id })).password).toBe("new-test-password");
    await call(vaultRemove, { id: result.id }); expect((await call(vaultList)).rows).toEqual([]);
  });
  it("reports database failures instead of showing an empty successful vault", async () => {
    state.error = true;
    await expect(call(vaultList)).rejects.toThrow("Could not load");
  });
});
