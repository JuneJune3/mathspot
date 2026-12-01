import { useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { providerStatus } from "@/lib/hyperbrowser.functions";
import { PROVIDERS, setPrefs, usePrefs } from "@/lib/prefs";

/** Provider choice only: cloud sessions always use the owner's project keys. */
export function ProviderKeysSettings() {
  const prefs = usePrefs();
  const statusFn = useServerFn(providerStatus);
  const [status, setStatus] = useState<Awaited<ReturnType<typeof providerStatus>> | null>(null);

  useEffect(() => {
    let cancelled = false;
    statusFn()
      .then((value) => {
        if (!cancelled) setStatus(value);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [statusFn]);

  return (
    <>
      <p className="text-site-import-muted-foreground text-[13px] m-0 mb-4">
        Cloud sessions use MathSpot's saved project keys, never a visitor's key. They start only
        when Cloud browser is enabled; full or unavailable services cannot be selected.
      </p>
      <div className="grid grid-cols-3 gap-2">
        {PROVIDERS.map((provider) => {
          const slots = status?.slots[provider.id];
          const ready = Boolean(status?.available[provider.id]);
          const full = !slots || slots.free <= 0;
          const disabled = !ready || full;
          const selected = prefs.provider === provider.id;
          const state = !status
            ? "Checking…"
            : !ready || !slots
              ? "Unavailable"
              : slots.free <= 0
                ? "Full"
                : `${slots.free} of ${slots.cap} free`;
          return (
            <button
              key={provider.id}
              disabled={disabled}
              onClick={() => setPrefs({ provider: provider.id })}
              aria-pressed={selected}
              title={disabled ? `${provider.name}: ${state}` : `Use ${provider.name}`}
              className={`rounded-[.75rem] py-2.5 text-[13px] anim-press border border-site-import-card ${disabled ? "opacity-40 cursor-not-allowed text-site-import-muted-foreground bg-site-import-border" : selected ? "bg-site-import-foreground text-site-import-background cursor-pointer" : "text-site-import-foreground bg-site-import-border cursor-pointer hover:bg-site-import-card"}`}
            >
              {provider.name}
              <div className="text-[10px] tracking-[0.08em] uppercase opacity-70">{state}</div>
            </button>
          );
        })}
      </div>
    </>
  );
}
