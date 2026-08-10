"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { usePathname, useRouter } from "next/navigation";
import type { EmailOtpType, Session, User } from "@supabase/supabase-js";
import { RECOVERY_FLAG_KEY } from "@/lib/auth-flags";
import { getSupabase, isSupabaseConfigured } from "@/lib/supabase";
import {
  queueCloudSync,
  runCloudSync,
  subscribeSyncStatus,
  type SyncStatus,
} from "@/lib/sync";

type AuthContextValue = {
  configured: boolean;
  user: User | null;
  session: Session | null;
  loading: boolean;
  /** True after user opens a password-recovery email link. */
  recoveryMode: boolean;
  syncStatus: SyncStatus;
  syncMessage?: string;
  signUp: (email: string, password: string) => Promise<string | null>;
  signIn: (email: string, password: string) => Promise<string | null>;
  requestPasswordReset: (email: string) => Promise<string | null>;
  updatePassword: (password: string) => Promise<string | null>;
  clearRecoveryMode: () => void;
  signOut: () => Promise<void>;
  syncNow: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

function accountRedirectUrl(): string {
  if (typeof window === "undefined") return "";
  // Prefer the confirm route so token_hash links always have a handler.
  return `${window.location.origin}/auth/confirm?next=/account`;
}

function friendlyAuthError(message: string): string {
  const lower = message.toLowerCase();
  if (lower.includes("rate limit") || lower.includes("email rate")) {
    return "Email rate limit exceeded. Supabase’s free email service allows about 2 emails per hour. Wait a bit, or reset the password in Supabase → Authentication → Users.";
  }
  return message;
}

function readRecoveryFlag(): boolean {
  try {
    return sessionStorage.getItem(RECOVERY_FLAG_KEY) === "1";
  } catch {
    return false;
  }
}

function writeRecoveryFlag(on: boolean) {
  try {
    if (on) sessionStorage.setItem(RECOVERY_FLAG_KEY, "1");
    else sessionStorage.removeItem(RECOVERY_FLAG_KEY);
  } catch {
    /* ignore */
  }
}

function urlLooksLikeRecovery(): boolean {
  if (typeof window === "undefined") return false;
  const query = new URLSearchParams(window.location.search);
  const hash = new URLSearchParams(window.location.hash.replace(/^#/, ""));
  return (
    query.get("type") === "recovery" ||
    hash.get("type") === "recovery" ||
    query.get("recovery") === "1"
  );
}

async function consumeAuthParams(): Promise<boolean> {
  const supabase = getSupabase();
  if (!supabase || typeof window === "undefined") return false;

  const query = new URLSearchParams(window.location.search);
  const hash = new URLSearchParams(window.location.hash.replace(/^#/, ""));
  const tokenHash = query.get("token_hash") ?? hash.get("token_hash");
  const type = (query.get("type") ?? hash.get("type")) as EmailOtpType | null;
  const code = query.get("code");

  let isRecovery =
    type === "recovery" ||
    query.get("recovery") === "1" ||
    readRecoveryFlag();

  if (tokenHash && type) {
    const { error } = await supabase.auth.verifyOtp({
      type,
      token_hash: tokenHash,
    });
    if (error) throw error;
    if (type === "recovery") isRecovery = true;
    // Clean sensitive params from the address bar.
    window.history.replaceState({}, "", window.location.pathname);
  } else if (code && !window.location.pathname.startsWith("/auth/confirm")) {
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (error) throw error;
    if (type === "recovery") isRecovery = true;
    window.history.replaceState({}, "", window.location.pathname);
  } else if (hash.get("type") === "recovery" || hash.get("access_token")) {
    // detectSessionInUrl handles access_token hash; mark recovery if present.
    if (hash.get("type") === "recovery") isRecovery = true;
  }

  if (isRecovery) writeRecoveryFlag(true);
  return isRecovery;
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const configured = isSupabaseConfigured();
  const router = useRouter();
  const pathname = usePathname();
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(configured);
  const [recoveryMode, setRecoveryMode] = useState(false);
  const [syncStatus, setSyncStatus] = useState<SyncStatus>("idle");
  const [syncMessage, setSyncMessage] = useState<string | undefined>();

  const enterRecovery = useCallback(() => {
    writeRecoveryFlag(true);
    setRecoveryMode(true);
  }, []);

  const clearRecoveryMode = useCallback(() => {
    writeRecoveryFlag(false);
    setRecoveryMode(false);
  }, []);

  useEffect(() => subscribeSyncStatus((status, message) => {
    setSyncStatus(status);
    setSyncMessage(message);
  }), []);

  useEffect(() => {
    if (!configured) {
      setLoading(false);
      return;
    }
    const supabase = getSupabase();
    if (!supabase) {
      setLoading(false);
      return;
    }

    let cancelled = false;

    (async () => {
      try {
        const recovery = await consumeAuthParams();
        if (cancelled) return;
        if (recovery || readRecoveryFlag() || urlLooksLikeRecovery()) {
          enterRecovery();
        }
      } catch (err) {
        console.error("Auth link handling failed", err);
      }

      const { data } = await supabase.auth.getSession();
      if (cancelled) return;
      setSession(data.session);
      setUser(data.session?.user ?? null);
      if (readRecoveryFlag()) enterRecovery();
      setLoading(false);
      if (data.session?.user && !readRecoveryFlag()) queueCloudSync(200);
    })();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, next) => {
      setSession(next);
      setUser(next?.user ?? null);
      if (event === "PASSWORD_RECOVERY") {
        enterRecovery();
      }
      if (event === "SIGNED_OUT") {
        clearRecoveryMode();
      }
      if (next?.user && event !== "PASSWORD_RECOVERY" && !readRecoveryFlag()) {
        queueCloudSync(200);
      }
    });

    return () => {
      cancelled = true;
      subscription.unsubscribe();
    };
  }, [configured, enterRecovery, clearRecoveryMode]);

  // Keep the user on the reset form until they finish.
  useEffect(() => {
    if (!recoveryMode || loading) return;
    if (pathname === "/account" || pathname.startsWith("/auth/")) return;
    router.replace("/account");
  }, [recoveryMode, loading, pathname, router]);

  const signUp = useCallback(async (email: string, password: string) => {
    const supabase = getSupabase();
    if (!supabase) return "Cloud sync is not configured.";
    const { error } = await supabase.auth.signUp({
      email,
      password,
      options: { emailRedirectTo: accountRedirectUrl() },
    });
    return error ? friendlyAuthError(error.message) : null;
  }, []);

  const signIn = useCallback(async (email: string, password: string) => {
    const supabase = getSupabase();
    if (!supabase) return "Cloud sync is not configured.";
    const { error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });
    return error ? friendlyAuthError(error.message) : null;
  }, []);

  const requestPasswordReset = useCallback(async (email: string) => {
    const supabase = getSupabase();
    if (!supabase) return "Cloud sync is not configured.";
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/account`,
    });
    return error ? friendlyAuthError(error.message) : null;
  }, []);

  const updatePassword = useCallback(async (password: string) => {
    const supabase = getSupabase();
    if (!supabase) return "Cloud sync is not configured.";
    const { error } = await supabase.auth.updateUser({ password });
    if (!error) clearRecoveryMode();
    return error ? friendlyAuthError(error.message) : null;
  }, [clearRecoveryMode]);

  const signOut = useCallback(async () => {
    const supabase = getSupabase();
    if (!supabase) return;
    await supabase.auth.signOut();
    clearRecoveryMode();
  }, [clearRecoveryMode]);

  const syncNow = useCallback(async () => {
    await runCloudSync();
  }, []);

  const value = useMemo(
    () => ({
      configured,
      user,
      session,
      loading,
      recoveryMode,
      syncStatus,
      syncMessage,
      signUp,
      signIn,
      requestPasswordReset,
      updatePassword,
      clearRecoveryMode,
      signOut,
      syncNow,
    }),
    [
      configured,
      user,
      session,
      loading,
      recoveryMode,
      syncStatus,
      syncMessage,
      signUp,
      signIn,
      requestPasswordReset,
      updatePassword,
      clearRecoveryMode,
      signOut,
      syncNow,
    ],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used within AuthProvider");
  }
  return ctx;
}
