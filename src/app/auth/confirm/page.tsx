"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import type { EmailOtpType } from "@supabase/supabase-js";
import { getSupabase } from "@/lib/supabase";
import { RECOVERY_FLAG_KEY } from "@/lib/auth-flags";

/**
 * Handles Supabase email links that land on:
 * /auth/confirm?token_hash=...&type=recovery|email&next=/account
 */
export default function AuthConfirmPage() {
  const router = useRouter();
  const [message, setMessage] = useState("Confirming…");

  useEffect(() => {
    let cancelled = false;

    async function run() {
      const supabase = getSupabase();
      if (!supabase) {
        setMessage("Cloud sync is not configured.");
        return;
      }

      const params = new URLSearchParams(window.location.search);
      const tokenHash = params.get("token_hash");
      const type = params.get("type") as EmailOtpType | null;
      const next = params.get("next") || "/account";
      const code = params.get("code");

      try {
        if (tokenHash && type) {
          const { error } = await supabase.auth.verifyOtp({
            type,
            token_hash: tokenHash,
          });
          if (error) throw error;
          if (type === "recovery") {
            sessionStorage.setItem(RECOVERY_FLAG_KEY, "1");
          }
        } else if (code) {
          const { error } = await supabase.auth.exchangeCodeForSession(code);
          if (error) throw error;
          // Recovery emails often include type=recovery alongside code.
          if (params.get("type") === "recovery") {
            sessionStorage.setItem(RECOVERY_FLAG_KEY, "1");
          }
        } else {
          // Hash-based implicit flow: let detectSessionInUrl finish, then continue.
          await new Promise((r) => setTimeout(r, 250));
          const hash = new URLSearchParams(window.location.hash.replace(/^#/, ""));
          if (hash.get("type") === "recovery") {
            sessionStorage.setItem(RECOVERY_FLAG_KEY, "1");
          }
        }

        if (cancelled) return;
        const target =
          sessionStorage.getItem(RECOVERY_FLAG_KEY) === "1"
            ? "/account"
            : next.startsWith("/")
              ? next
              : "/account";
        router.replace(target);
      } catch (err) {
        if (cancelled) return;
        const text =
          err instanceof Error ? err.message : "Could not confirm this link.";
        setMessage(text);
      }
    }

    void run();
    return () => {
      cancelled = true;
    };
  }, [router]);

  return (
    <div className="flex min-h-[40vh] flex-col items-center justify-center gap-3 text-center">
      <p className="font-display text-xl tracking-tight">Account</p>
      <p className="max-w-sm text-sm text-[var(--muted)]">{message}</p>
    </div>
  );
}
