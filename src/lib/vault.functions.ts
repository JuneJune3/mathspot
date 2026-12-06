import { createServerFn } from "@tanstack/react-start";
import { setResponseHeader } from "@tanstack/react-start/server";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { vaultItemInput, type VaultSummary } from "./vault-schema";

export { makePassword } from "./vault-schema";
const entryInput = z.object({ id: z.string().uuid() });

export const vaultAdd = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input) => vaultItemInput.parse(input))
  .handler(async ({ data, context }) => {
    setResponseHeader("Cache-Control", "no-store");
    const secret = process.env['VAULT_ENCRYPTION_KEY'];
    if (!secret) throw new Error("Password vault is temporarily unavailable.");
    const { encryptCredential } = await import("./vault-crypto.server");
    const id = crypto.randomUUID();
    const encrypted = await encryptCredential(data, secret, context.userId, id);
    const { error } = await context.supabase.from("vault_items").insert({
      id, user_id: context.userId, encrypted_payload: encrypted,
      site_name: "Encrypted login", site_url: "", username: "", password: "", notes: "",
    });
    if (error) throw new Error("Could not save that login. Please try again.");
    return { ok: true, id };
  });

export const vaultList = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    setResponseHeader("Cache-Control", "no-store");
    const secret = process.env['VAULT_ENCRYPTION_KEY'];
    if (!secret) throw new Error("Password vault is temporarily unavailable.");
    const { data, error } = await context.supabase.from("vault_items")
      .select("id,encrypted_payload,created_at").eq("user_id", context.userId).order("created_at");
    if (error) throw new Error("Could not load your vault. Please try again.");
    const { decryptCredential } = await import("./vault-crypto.server");
    const rows: VaultSummary[] = await Promise.all((data ?? []).map(async (row) => {
      const item = await decryptCredential(row.encrypted_payload, secret, context.userId, row.id);
      return { id: row.id, siteName: item.siteName, siteUrl: item.siteUrl, username: item.username, notes: item.notes, createdAt: row.created_at };
    }));
    rows.sort((a, b) => a.siteName.localeCompare(b.siteName));
    return { rows };
  });

export const vaultReveal = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input) => entryInput.parse(input))
  .handler(async ({ data, context }) => {
    setResponseHeader("Cache-Control", "no-store");
    const secret = process.env['VAULT_ENCRYPTION_KEY'];
    if (!secret) throw new Error("Password vault is temporarily unavailable.");
    const { data: row, error } = await context.supabase.from("vault_items")
      .select("encrypted_payload").eq("id", data.id).eq("user_id", context.userId).maybeSingle();
    if (error || !row) throw new Error("That entry is not in your vault.");
    const { decryptCredential } = await import("./vault-crypto.server");
    const item = await decryptCredential(row.encrypted_payload, secret, context.userId, data.id);
    return { password: item.password };
  });

export const vaultUpdate = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input) => vaultItemInput.extend({ id: z.string().uuid() }).parse(input))
  .handler(async ({ data, context }) => {
    setResponseHeader("Cache-Control", "no-store");
    const secret = process.env['VAULT_ENCRYPTION_KEY'];
    if (!secret) throw new Error("Password vault is temporarily unavailable.");
    const { encryptCredential } = await import("./vault-crypto.server");
    const encrypted = await encryptCredential(data, secret, context.userId, data.id);
    const { data: row, error } = await context.supabase.from("vault_items")
      .update({ encrypted_payload: encrypted, updated_at: new Date().toISOString() })
      .eq("id", data.id).eq("user_id", context.userId).select("id").maybeSingle();
    if (error || !row) throw new Error("Could not update that login.");
    return { ok: true };
  });

export const vaultRemove = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input) => entryInput.parse(input))
  .handler(async ({ data, context }) => {
    setResponseHeader("Cache-Control", "no-store");
    const { data: row, error } = await context.supabase.from("vault_items").delete()
      .eq("id", data.id).eq("user_id", context.userId).select("id").maybeSingle();
    if (error || !row) throw new Error("Could not delete that entry.");
    return { ok: true };
  });
