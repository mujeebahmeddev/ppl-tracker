"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import type { Session, User } from "@supabase/supabase-js";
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
  return `${window.location.origin}/account`;
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const configured = isSupabaseConfigured();
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(configured);
  const [recoveryMode, setRecoveryMode] = useState(false);
  const [syncStatus, setSyncStatus] = useState<SyncStatus>("idle");
  const [syncMessage, setSyncMessage] = useState<string | undefined>();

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

    supabase.auth.getSession().then(({ data }) => {
      if (cancelled) return;
      setSession(data.session);
      setUser(data.session?.user ?? null);
      setLoading(false);
      if (data.session?.user) queueCloudSync(200);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, next) => {
      setSession(next);
      setUser(next?.user ?? null);
      if (event === "PASSWORD_RECOVERY") {
        setRecoveryMode(true);
      }
      if (event === "SIGNED_OUT") {
        setRecoveryMode(false);
      }
      if (next?.user && event !== "PASSWORD_RECOVERY") {
        queueCloudSync(200);
      }
    });

    return () => {
      cancelled = true;
      subscription.unsubscribe();
    };
  }, [configured]);

  const signUp = useCallback(async (email: string, password: string) => {
    const supabase = getSupabase();
    if (!supabase) return "Cloud sync is not configured.";
    const { error } = await supabase.auth.signUp({
      email,
      password,
      options: { emailRedirectTo: accountRedirectUrl() },
    });
    return error?.message ?? null;
  }, []);

  const signIn = useCallback(async (email: string, password: string) => {
    const supabase = getSupabase();
    if (!supabase) return "Cloud sync is not configured.";
    const { error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });
    return error?.message ?? null;
  }, []);

  const requestPasswordReset = useCallback(async (email: string) => {
    const supabase = getSupabase();
    if (!supabase) return "Cloud sync is not configured.";
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: accountRedirectUrl(),
    });
    return error?.message ?? null;
  }, []);

  const updatePassword = useCallback(async (password: string) => {
    const supabase = getSupabase();
    if (!supabase) return "Cloud sync is not configured.";
    const { error } = await supabase.auth.updateUser({ password });
    if (!error) setRecoveryMode(false);
    return error?.message ?? null;
  }, []);

  const clearRecoveryMode = useCallback(() => {
    setRecoveryMode(false);
  }, []);

  const signOut = useCallback(async () => {
    const supabase = getSupabase();
    if (!supabase) return;
    await supabase.auth.signOut();
    setRecoveryMode(false);
  }, []);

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
