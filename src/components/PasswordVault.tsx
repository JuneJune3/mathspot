import { useEffect, useRef, useState, type FormEvent } from "react";
import { Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useQuery } from "@tanstack/react-query";
import { Check, Copy, Eye, EyeOff, KeyRound, LoaderCircle, Pencil, Plus, RefreshCw, ShieldCheck, Trash2, X } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { vaultAdd, vaultList, vaultRemove, vaultReveal, vaultUpdate } from "@/lib/vault.functions";
import { makePassword, type VaultCredential, type VaultSummary } from "@/lib/vault-schema";

const empty: VaultCredential = { siteName: "", siteUrl: "", username: "", password: "", notes: "" };
const field = "bg-site-import-background border-site-import-card text-site-import-foreground placeholder:text-site-import-muted-foreground focus-visible:ring-site-import-primary";
const control = "border-site-import-card text-site-import-foreground bg-site-import-background hover:bg-site-import-border hover:text-site-import-foreground";

export function PasswordVault() {
  const { user, ready } = useAuth();
  if (!ready) return <p role="status" className="text-site-import-muted-foreground">Loading vault…</p>;
  if (!user) return <section className="py-8 text-center text-site-import-foreground">
    <KeyRound className="mx-auto mb-4 size-8" />
    <h2 className="mb-2 text-xl font-semibold">Password vault</h2>
    <p className="mb-5 text-sm text-site-import-muted-foreground">Sign in to keep your logins in your account.</p>
    <Button asChild variant="outline" className={control}><Link to="/auth">Sign in</Link></Button>
  </section>;
  return <MemberVault key={user.id} userId={user.id} />;
}

function MemberVault({ userId }: { userId: string }) {
  const list = useServerFn(vaultList);
  const add = useServerFn(vaultAdd);
  const update = useServerFn(vaultUpdate);
  const remove = useServerFn(vaultRemove);
  const reveal = useServerFn(vaultReveal);
  const query = useQuery({ queryKey: ["password-vault", userId], queryFn: () => list(), gcTime: 0, retry: false });
  const [form, setForm] = useState<VaultCredential>({ ...empty });
  const [editing, setEditing] = useState<string | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [showFormPassword, setShowFormPassword] = useState(false);
  const [length, setLength] = useState(20);
  const [visible, setVisible] = useState<{ id: string; password: string } | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [status, setStatus] = useState("");
  const [copied, setCopied] = useState<string | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const active = useRef(true);
  useEffect(() => { active.current = true; return () => { active.current = false; }; }, []);
  useEffect(() => {
    const hide = () => {
      if (document.visibilityState === "hidden") { setVisible(null); setShowFormPassword(false); }
    };
    document.addEventListener("visibilitychange", hide);
    return () => document.removeEventListener("visibilitychange", hide);
  }, []);
  useEffect(() => {
    if (!visible) return;
    const timer = setTimeout(() => setVisible(null), 30_000);
    return () => clearTimeout(timer);
  }, [visible]);
  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(null), 2000);
    return () => clearTimeout(timer);
  }, [copied]);
  const change = (key: keyof VaultCredential, value: string) => setForm((old) => ({ ...old, [key]: value }));
  const reset = () => { setForm({ ...empty }); setEditing(null); setFormOpen(false); setShowFormPassword(false); };
  const report = () => setError("Your request could not be completed. Please try again.");
  const save = async (event: FormEvent) => {
    event.preventDefault();
    if (busy) return;
    setBusy("save"); setError(""); setStatus("");
    try {
      if (editing) await update({ data: { ...form, id: editing } });
      else await add({ data: form });
      if (!active.current) return;
      reset(); setVisible(null); setStatus("Login saved to your account."); await query.refetch();
    } catch { if (active.current) report(); }
    finally { if (active.current) setBusy(null); }
  };
  const show = async (id: string) => {
    if (visible?.id === id) { setVisible(null); return; }
    setBusy(id); setError(""); setVisible(null);
    try {
      const result = await reveal({ data: { id } });
      if (active.current && document.visibilityState === "visible") setVisible({ id, password: result.password });
    } catch { if (active.current) report(); }
    finally { if (active.current) setBusy(null); }
  };
  const copy = async (entry: VaultSummary, kind: "username" | "password") => {
    setBusy(entry.id); setError("");
    try {
      const text = kind === "username" ? entry.username : (await reveal({ data: { id: entry.id } })).password;
      if (!active.current || document.visibilityState !== "visible") return;
      await navigator.clipboard.writeText(text);
      setCopied(`${entry.id}-${kind}`);
    } catch { if (active.current) setError("Copy was blocked by your browser. You can reveal the password and copy it manually."); }
    finally { if (active.current) setBusy(null); }
  };
  const edit = async (entry: VaultSummary) => {
    setBusy(entry.id); setError("");
    try {
      const result = await reveal({ data: { id: entry.id } });
      if (!active.current) return;
      setForm({ siteName: entry.siteName, siteUrl: entry.siteUrl, username: entry.username, notes: entry.notes, password: result.password });
      setEditing(entry.id); setFormOpen(true); setShowFormPassword(false); setVisible(null);
    } catch { if (active.current) report(); }
    finally { if (active.current) setBusy(null); }
  };
  const erase = async (id: string) => {
    setBusy(id); setError("");
    try {
      await remove({ data: { id } });
      if (!active.current) return;
      setDeleteId(null); setVisible(null);
      if (editing === id) reset();
      setStatus("Login deleted."); await query.refetch();
    } catch { if (active.current) report(); }
    finally { if (active.current) setBusy(null); }
  };
  const rows = query.data?.rows ?? [];
  return <section aria-label="Password vault" className="text-site-import-foreground">
    <header className="mb-6 flex flex-wrap items-center justify-between gap-3 border-b border-site-import-border pb-5">
      <div><h2 className="flex items-center gap-2 text-xl font-semibold"><KeyRound className="size-5" />Password vault</h2>
        <p className="mt-2 flex items-center gap-2 text-xs text-site-import-muted-foreground"><ShieldCheck className="size-4" />Encrypted · Private to your account</p></div>
      <div className="flex gap-2">
        <Button variant="outline" size="icon" className={control} title="Refresh vault" aria-label="Refresh vault" disabled={query.isFetching || Boolean(busy)} onClick={() => void query.refetch()}><RefreshCw /></Button>
        <Button variant="outline" className={control} disabled={Boolean(busy)} onClick={() => { reset(); setFormOpen(true); setStatus(""); }}><Plus />Add login</Button>
      </div>
    </header>
    {error && <p role="alert" className="mb-4 text-sm text-site-import-foreground">{error}</p>}
    {status && <p role="status" className="mb-4 text-sm text-site-import-muted-foreground">{status}</p>}
    {formOpen && <form onSubmit={save} className="mb-8 space-y-4 border-b border-site-import-border pb-6">
      <div className="flex items-center justify-between"><h3 className="font-semibold">{editing ? "Edit login" : "New login"}</h3><Button type="button" variant="ghost" size="icon" className={control} aria-label="Cancel login" title="Cancel" disabled={Boolean(busy)} onClick={reset}><X /></Button></div>
      <fieldset disabled={Boolean(busy)} className="grid min-w-0 gap-4 sm:grid-cols-2">
        <label className="space-y-1.5 text-sm">Website or service<Input className={field} required maxLength={80} autoComplete="off" value={form.siteName} onChange={(e) => change("siteName", e.target.value)} /></label>
        <label className="space-y-1.5 text-sm">Website address (optional)<Input className={field} maxLength={400} autoComplete="off" value={form.siteUrl} onChange={(e) => change("siteUrl", e.target.value)} /></label>
        <label className="space-y-1.5 text-sm sm:col-span-2">Username or email<Input className={field} maxLength={200} autoComplete="off" value={form.username} onChange={(e) => change("username", e.target.value)} /></label>
        <div className="sm:col-span-2"><label htmlFor="vault-password" className="mb-1.5 block text-sm">Password</label><div className="flex gap-2"><Input id="vault-password" className={field + " min-w-0 flex-1"} required maxLength={400} autoComplete="new-password" type={showFormPassword ? "text" : "password"} value={form.password} onChange={(e) => change("password", e.target.value)} /><Button type="button" variant="outline" size="icon" className={control + " shrink-0"} aria-label={showFormPassword ? "Hide new password" : "Show new password"} title={showFormPassword ? "Hide password" : "Show password"} onClick={() => setShowFormPassword((v) => !v)}>{showFormPassword ? <EyeOff /> : <Eye />}</Button></div></div>
        <div className="flex flex-wrap items-end gap-3 sm:col-span-2"><label className="space-y-1.5 text-sm">Characters<Input aria-label="Password length" className={field + " w-24"} type="number" min={12} max={64} value={length} onChange={(e) => setLength(Number(e.target.value))} /></label><Button type="button" variant="outline" className={control} onClick={() => { try { change("password", makePassword(length)); setError(""); } catch { setError("Choose 12–64 characters."); } }}><RefreshCw />Generate password</Button></div>
        <label className="space-y-1.5 text-sm sm:col-span-2">Notes (optional)<textarea className={field + " w-full rounded-md border px-3 py-2 outline-none"} maxLength={1000} rows={2} value={form.notes} onChange={(e) => change("notes", e.target.value)} /></label>
      </fieldset>
      <Button variant="outline" className={control} type="submit" disabled={Boolean(busy) || !form.siteName.trim() || !form.password}>{busy === "save" ? <LoaderCircle className="animate-spin" /> : <Check />}Save login</Button>
    </form>}
    {query.isPending ? <p role="status" className="py-6 text-sm text-site-import-muted-foreground">Loading your logins…</p> : query.isError ? <div role="alert" className="py-6 text-sm"><p>Could not load your vault.</p><Button variant="outline" className={control + " mt-3"} onClick={() => void query.refetch()}>Try again</Button></div> : rows.length === 0 ? <div className="py-8 text-center"><KeyRound className="mx-auto mb-3 size-6 text-site-import-muted-foreground" /><p className="text-sm text-site-import-muted-foreground">No saved logins yet.</p></div> : <ul className="space-y-3">
      {rows.map((entry) => <li key={entry.id} className="min-w-0 rounded-lg border border-site-import-card bg-site-import-border p-4">
        <div className="flex flex-wrap items-start justify-between gap-3"><div className="min-w-0 flex-1"><h3 className="break-words font-semibold">{entry.siteName}</h3>{entry.siteUrl && <p className="mt-1 break-all text-xs text-site-import-muted-foreground">{entry.siteUrl}</p>}</div><div className="flex shrink-0 gap-1"><Button variant="ghost" size="icon" className={control} title="Edit login" aria-label={`Edit ${entry.siteName}`} disabled={Boolean(busy)} onClick={() => void edit(entry)}><Pencil /></Button><Button variant="ghost" size="icon" className={control} title="Delete login" aria-label={`Delete ${entry.siteName}`} disabled={Boolean(busy)} onClick={() => setDeleteId(entry.id)}><Trash2 /></Button></div></div>
        <div className="mt-3 flex items-center gap-2"><span className="min-w-0 flex-1 break-all text-sm">{entry.username || "No username"}</span><Button variant="ghost" size="icon" className={control + " shrink-0"} title="Copy username" aria-label={`Copy username for ${entry.siteName}`} disabled={Boolean(busy) || !entry.username} onClick={() => void copy(entry, "username")}>{copied === `${entry.id}-username` ? <Check /> : <Copy />}</Button></div>
        <div className="flex items-center gap-2"><span aria-label={`Password for ${entry.siteName}`} className="min-w-0 flex-1 select-text break-all font-mono text-sm">{visible?.id === entry.id ? visible.password : "••••••••••••"}</span><Button variant="ghost" size="icon" className={control + " shrink-0"} title={visible?.id === entry.id ? "Hide password" : "Show password"} aria-label={`${visible?.id === entry.id ? "Hide" : "Show"} password for ${entry.siteName}`} disabled={Boolean(busy)} onClick={() => void show(entry.id)}>{visible?.id === entry.id ? <EyeOff /> : <Eye />}</Button><Button variant="ghost" size="icon" className={control + " shrink-0"} title="Copy password" aria-label={`Copy password for ${entry.siteName}`} disabled={Boolean(busy)} onClick={() => void copy(entry, "password")}>{copied === `${entry.id}-password` ? <Check /> : <Copy />}</Button></div>
        {entry.notes && <p className="mt-2 whitespace-pre-wrap break-words text-xs text-site-import-muted-foreground">{entry.notes}</p>}
        {deleteId === entry.id && <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-site-import-card pt-3"><span className="mr-auto text-sm">Delete this login?</span><Button variant="outline" size="sm" className={control} disabled={Boolean(busy)} onClick={() => setDeleteId(null)}>Cancel</Button><Button variant="outline" size="sm" className={control} disabled={Boolean(busy)} onClick={() => void erase(entry.id)}>Delete login</Button></div>}
      </li>)}
    </ul>}
  </section>;
}
