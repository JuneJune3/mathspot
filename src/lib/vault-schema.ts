import { z } from "zod";

export const vaultItemInput = z.object({
  siteName: z.string().trim().min(1).max(80),
  siteUrl: z.string().trim().max(400).default(""),
  username: z.string().trim().max(200).default(""),
  password: z.string().min(1).max(400),
  notes: z.string().trim().max(1000).default(""),
});
export type VaultCredential = z.infer<typeof vaultItemInput>;
export type VaultSummary = Omit<VaultCredential, "password"> & { id: string; createdAt: string };

const groups = ["ABCDEFGHJKLMNPQRSTUVWXYZ", "abcdefghijkmnopqrstuvwxyz", "23456789", "!@#$%&*?"];
function randomIndex(size: number): number {
  const cutoff = 256 - (256 % size);
  const bytes = new Uint8Array(1);
  do { crypto.getRandomValues(bytes); } while ((bytes[0] ?? 256) >= cutoff);
  return (bytes[0] ?? 0) % size;
}
/** Rejection sampling avoids modulo bias; every password includes all four groups. */
export function makePassword(length = 20): string {
  if (!Number.isInteger(length) || length < 12 || length > 64) throw new Error("Choose 12–64 characters.");
  const alphabet = groups.join("");
  const chars = groups.map((group) => group.charAt(randomIndex(group.length)));
  while (chars.length < length) chars.push(alphabet.charAt(randomIndex(alphabet.length)));
  for (let i = chars.length - 1; i > 0; i--) {
    const j = randomIndex(i + 1);
    const a = chars[i];
    const b = chars[j];
    if (a === undefined || b === undefined) throw new Error("Could not generate password.");
    chars[i] = b; chars[j] = a;
  }
  return chars.join("");
}
