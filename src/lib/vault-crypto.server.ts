import { vaultItemInput, type VaultCredential } from "./vault-schema";

function base64(bytes: Uint8Array): string {
  return btoa(Array.from(bytes, (byte) => String.fromCharCode(byte)).join(""));
}
function fromBase64(value: string): Uint8Array<ArrayBuffer> {
  return Uint8Array.from(atob(value), (char) => char.charCodeAt(0));
}
async function encryptionKey(secret: string) {
  if (!secret) throw new Error("Password vault is temporarily unavailable.");
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(secret));
  return crypto.subtle.importKey("raw", digest, "AES-GCM", false, ["encrypt", "decrypt"]);
}
function binding(userId: string, entryId: string) {
  return new TextEncoder().encode(`mathspot-vault:v1:${userId}:${entryId}`);
}
export async function encryptCredential(item: VaultCredential, secret: string, userId: string, entryId: string) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const ciphertext = await crypto.subtle.encrypt(
    { name: "AES-GCM", iv, additionalData: binding(userId, entryId) },
    await encryptionKey(secret), new TextEncoder().encode(JSON.stringify(vaultItemInput.parse(item))),
  );
  return `v1.${base64(iv)}.${base64(new Uint8Array(ciphertext))}`;
}
export async function decryptCredential(payload: string | null, secret: string, userId: string, entryId: string): Promise<VaultCredential> {
  try {
    const [version, iv, data, extra] = (payload ?? "").split(".");
    if (version !== "v1" || !iv || !data || extra !== undefined) throw new Error("Invalid envelope");
    const decoded = await crypto.subtle.decrypt(
      { name: "AES-GCM", iv: fromBase64(iv), additionalData: binding(userId, entryId) },
      await encryptionKey(secret), fromBase64(data),
    );
    return vaultItemInput.parse(JSON.parse(new TextDecoder().decode(decoded)));
  } catch {
    throw new Error("That login could not be opened. Please try again.");
  }
}
