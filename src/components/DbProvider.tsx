"use client";

import { useEffect, useState } from "react";
import { ensureSeeded } from "@/lib/seed";

export function DbProvider({ children }: { children: React.ReactNode }) {
  const [ready, setReady] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    const timeout = window.setTimeout(() => {
      if (!cancelled && !ready) {
        setError("Database is taking too long to load. Try refreshing.");
        setReady(true);
      }
    }, 12_000);

    ensureSeeded()
      .then(() => {
        if (!cancelled) setReady(true);
      })
      .catch((err) => {
        console.error("Failed to seed database", err);
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "Failed to load data");
          setReady(true);
        }
      })
      .finally(() => {
        window.clearTimeout(timeout);
      });

    return () => {
      cancelled = true;
      window.clearTimeout(timeout);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- mount-only bootstrap
  }, []);

  if (!ready) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center">
        <p className="font-display text-lg tracking-wide text-[var(--muted)]">
          Loading…
        </p>
      </div>
    );
  }

  return (
    <>
      {error && (
        <div className="mx-auto w-full max-w-lg px-4 pt-4">
          <p className="rounded-lg bg-[var(--accent-soft)] px-3 py-2 text-sm text-[var(--danger)]">
            {error}
          </p>
        </div>
      )}
      {children}
    </>
  );
}
