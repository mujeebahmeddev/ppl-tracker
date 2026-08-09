"use client";

import { useEffect, useState } from "react";

type BeforeInstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
};

const DISMISS_KEY = "ppl-install-dismissed";

function readStandalone(): boolean {
  if (typeof window === "undefined") return false;
  return (
    window.matchMedia("(display-mode: standalone)").matches ||
    ("standalone" in navigator &&
      Boolean((navigator as Navigator & { standalone?: boolean }).standalone))
  );
}

function readDismissed(): boolean {
  if (typeof window === "undefined") return true;
  return localStorage.getItem(DISMISS_KEY) === "1" || readStandalone();
}

export function InstallPrompt() {
  const [deferred, setDeferred] = useState<BeforeInstallPromptEvent | null>(
    null,
  );
  const [dismissed, setDismissed] = useState(readDismissed);

  useEffect(() => {
    if (dismissed) return;

    const onPrompt = (e: Event) => {
      e.preventDefault();
      setDeferred(e as BeforeInstallPromptEvent);
    };

    window.addEventListener("beforeinstallprompt", onPrompt);
    return () => window.removeEventListener("beforeinstallprompt", onPrompt);
  }, [dismissed]);

  if (dismissed || !deferred) return null;

  async function install() {
    if (!deferred) return;
    await deferred.prompt();
    await deferred.userChoice;
    setDeferred(null);
  }

  function dismiss() {
    localStorage.setItem(DISMISS_KEY, "1");
    setDismissed(true);
  }

  return (
    <div className="fixed inset-x-0 bottom-[calc(4.25rem+env(safe-area-inset-bottom))] z-50 px-3 sm:bottom-20">
      <div className="mx-auto flex max-w-lg items-center gap-3 rounded-xl border border-[var(--line)] bg-[var(--surface)] p-3 shadow-lg animate-[sheetUp_220ms_ease-out]">
        <div className="min-w-0 flex-1">
          <p className="font-display text-base tracking-tight">
            Install PPL Tracker
          </p>
          <p className="text-xs text-[var(--muted)]">
            Add to your home screen for one-tap gym logging.
          </p>
        </div>
        <button
          type="button"
          onClick={dismiss}
          className="btn-ghost shrink-0 px-2 text-sm"
        >
          Not now
        </button>
        <button
          type="button"
          onClick={install}
          className="btn-primary shrink-0 px-3 text-sm"
        >
          Install
        </button>
      </div>
    </div>
  );
}
