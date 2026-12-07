import { useState, type FormEvent } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";

export function accountPasswordError(password: string, confirmation: string): string {
  if (password.length < 10) return "Use at least 10 characters.";
  if (password !== confirmation) return "The passwords do not match.";
  return "";
}

export default function AccountPassword() {
  const { user } = useAuth();
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [currentPassword, setCurrentPassword] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  if (!user) return null;
  const providers = (Array.isArray(user.app_metadata.providers)
    ? user.app_metadata.providers
    : [user.app_metadata.provider]
  ).filter((provider): provider is string => typeof provider === "string");
  if (!providers.includes("google")) return null;
  const hasEmailPassword = providers.includes("email");

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setMessage("");
    setError(accountPasswordError(password, confirmation));
    if (accountPasswordError(password, confirmation)) return;
    setBusy(true);
    const { error: updateError } = await supabase.auth.updateUser(
      hasEmailPassword ? { password, current_password: currentPassword } : { password },
    );
    setBusy(false);
    if (updateError) {
      setError(updateError.message);
      return;
    }
    setPassword("");
    setConfirmation("");
    setCurrentPassword("");
    setMessage("Password saved. You can now sign in with your Google email and this password.");
  };

  const input = "w-full rounded-lg border border-site-import-card bg-site-import-background px-3 py-2 text-sm text-site-import-foreground outline-none";
  return (
    <form onSubmit={submit} className="mb-8 rounded-[1rem] border border-site-import-border bg-site-import-border p-5 space-y-3">
      <h2 className="m-0 text-sm font-semibold text-site-import-foreground">Add email sign-in</h2>
      <p className="m-0 text-xs text-site-import-muted-foreground">Set a password for your Google account's email address.</p>
      {hasEmailPassword && (
        <input type="password" autoComplete="current-password" value={currentPassword} onChange={(event) => setCurrentPassword(event.target.value)} placeholder="Current password" aria-label="Current password" className={input} required />
      )}
      <input type="password" autoComplete="new-password" value={password} onChange={(event) => setPassword(event.target.value)} placeholder="New password (10+ characters)" aria-label="New account password" className={input} minLength={10} required />
      <input type="password" autoComplete="new-password" value={confirmation} onChange={(event) => setConfirmation(event.target.value)} placeholder="Confirm new password" aria-label="Confirm new account password" className={input} minLength={10} required />
      {error && <p role="alert" className="m-0 text-xs text-destructive">{error}</p>}
      {message && <p role="status" className="m-0 text-xs text-site-import-foreground">{message}</p>}
      <button disabled={busy} className="rounded-lg bg-site-import-primary px-4 py-2 text-xs font-semibold text-site-import-primary-foreground disabled:opacity-50 cursor-pointer">{busy ? "Saving…" : "Save password"}</button>
    </form>
  );
}
