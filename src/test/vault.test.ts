import { webcrypto } from "node:crypto";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { makePassword, vaultItemInput } from "@/lib/vault-schema";
import { decryptCredential, encryptCredential } from "@/lib/vault-crypto.server";

const credential = { siteName: "Example", siteUrl: "https://example.com", username: "member@example.com", password: "Only-a-test-password!", notes: "Test note" };
beforeEach(() => vi.stubGlobal("crypto", webcrypto));
afterEach(() => vi.unstubAllGlobals());
describe("vault credential encryption", () => {
  const key = "test-only-encryption-key";
  it("encrypts all credentials and restores them for the owning entry", async () => {
    const stored = await encryptCredential(credential, key, "owner", "entry");
    for (const value of Object.values(credential)) expect(stored).not.toContain(value);
    expect(await decryptCredential(stored, key, "owner", "entry")).toEqual(credential);
  });
  it("uses fresh randomness for every save", async () => {
    expect(await encryptCredential(credential, key, "owner", "entry")).not.toBe(await encryptCredential(credential, key, "owner", "entry"));
  });
  it("cannot decrypt another member's copied ciphertext", async () => {
    const stored = await encryptCredential(credential, key, "owner", "entry");
    await expect(decryptCredential(stored, key, "other", "entry")).rejects.toThrow();
  });
  it("cannot swap ciphertext between entries", async () => {
    const stored = await encryptCredential(credential, key, "owner", "entry");
    await expect(decryptCredential(stored, key, "owner", "other-entry")).rejects.toThrow();
  });
  it("rejects a wrong key and tampered ciphertext", async () => {
    const stored = await encryptCredential(credential, key, "owner", "entry");
    await expect(decryptCredential(stored, "wrong-key", "owner", "entry")).rejects.toThrow();
    const parts = stored.split(".");
    const data = parts[2];
    if (!data) throw new Error("Missing ciphertext");
    parts[2] = (data.startsWith("A") ? "B" : "A") + data.slice(1);
    await expect(decryptCredential(parts.join("."), key, "owner", "entry")).rejects.toThrow();
  });
});
describe("member password generator", () => {
  it("generates 20 characters by default including upper, lower, numbers and symbols", () => {
    const password = makePassword();
    expect(password).toHaveLength(20);
    expect(password).toMatch(/[A-Z]/); expect(password).toMatch(/[a-z]/);
    expect(password).toMatch(/[0-9]/); expect(password).toMatch(/[!@#$%&*?]/);
  });
  it("honors the selected length between 12 and 64", () => {
    expect(makePassword(12)).toHaveLength(12); expect(makePassword(64)).toHaveLength(64);
    expect(() => makePassword(11)).toThrow(); expect(() => makePassword(65)).toThrow(); expect(() => makePassword(12.5)).toThrow();
  });
  it("requires a site and password while preserving password whitespace", () => {
    expect(vaultItemInput.safeParse({ ...credential, password: "" }).success).toBe(false);
    expect(vaultItemInput.safeParse({ ...credential, siteName: " " }).success).toBe(false);
    expect(vaultItemInput.parse({ ...credential, password: " space " }).password).toBe(" space ");
  });
});
