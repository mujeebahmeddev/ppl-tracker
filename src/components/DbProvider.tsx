"use client";

import { useEffect, useState } from "react";
import { ensureSeeded } from "@/lib/seed";

export function DbProvider({ children }: { children: React.ReactNode }) {
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let cancelled = false;
    ensureSeeded()
      .then(() => {
        if (!cancelled) setReady(true);
      })
      .catch((err) => {
        console.error("Failed to seed database", err);
        if (!cancelled) setReady(true);
      });
    return () => {
      cancelled = true;
    };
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

  return <>{children}</>;
}
