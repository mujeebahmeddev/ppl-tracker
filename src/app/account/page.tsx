"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useAuth } from "@/components/AuthProvider";

type Mode = "signin" | "signup" | "forgot";

export default function AccountPage() {
  const {
    configured,
    user,
    loading,
    recoveryMode,
    syncStatus,
    syncMessage,
    signIn,
    signUp,
    requestPasswordReset,
    updatePassword,
    clearRecoveryMode,
    signOut,
    syncNow,
  } = useAuth();
  const [mode, setMode] = useState<Mode>("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  useEffect(() => {
    if (recoveryMode) {
      setError(null);
      setInfo("Choose a new password for your account.");
      setPassword("");
      setConfirmPassword("");
    }
  }, [recoveryMode]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setInfo(null);
    setBusy(true);
    try {
      if (mode === "forgot") {
        const message = await requestPasswordReset(email.trim());
        if (message) {
          setError(message);
          return;
        }
        setInfo(
          "If an account exists for that email, Supabase sent a reset link. Open it, then set a new password here.",
        );
        return;
      }

      const message =
        mode === "signin"
          ? await signIn(email.trim(), password)
          : await signUp(email.trim(), password);
      if (message) {
        setError(message);
        return;
      }
      if (mode === "signup") {
        setInfo(
          "Check your email inbox (and spam) for a Supabase confirmation link. Open that link to verify, then come back here and sign in.",
        );
        setMode("signin");
      }
    } finally {
      setBusy(false);
    }
  }

  async function handleUpdatePassword(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setInfo(null);
    if (password.length < 6) {
      setError("Password must be at least 6 characters.");
      return;
    }
    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }
    setBusy(true);
    try {
      const message = await updatePassword(password);
      if (message) {
        setError(message);
        return;
      }
      setInfo("Password updated. You’re signed in.");
      setPassword("");
      setConfirmPassword("");
    } finally {
      setBusy(false);
    }
  }

  const showAuthForm = configured && !loading && !user && !recoveryMode;
  const showRecoveryForm = configured && !loading && recoveryMode;
  const showSignedIn =
    configured && !loading && user && !recoveryMode;

  return (
    <div className="space-y-6">
      <header className="space-y-1">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[var(--accent)]">
          Account
        </p>
        <h1 className="font-display text-3xl font-semibold tracking-tight">
          {recoveryMode
            ? "Reset password"
            : mode === "forgot"
              ? "Forgot password"
              : "Sign in"}
        </h1>
        <p className="text-sm text-[var(--muted)]">
          Back up workouts and body check-ins to the cloud so they survive device
          changes.
        </p>
      </header>

      {!configured && (
        <div className="rounded-xl border border-[var(--line)] bg-[var(--surface)] p-4 text-sm leading-relaxed">
          <p className="font-medium">Cloud sync is not configured yet.</p>
          <ol className="mt-2 list-decimal space-y-1 pl-4 text-[var(--muted)]">
            <li>Create a free project at supabase.com</li>
            <li>
              Run <code className="text-[var(--foreground)]">supabase/schema.sql</code>{" "}
              in the SQL editor
            </li>
            <li>
              Set{" "}
              <code className="text-[var(--foreground)]">
                NEXT_PUBLIC_SUPABASE_URL
              </code>{" "}
              and{" "}
              <code className="text-[var(--foreground)]">
                NEXT_PUBLIC_SUPABASE_ANON_KEY
              </code>{" "}
              in Vercel / <code className="text-[var(--foreground)]">.env.local</code>
            </li>
          </ol>
          <p className="mt-3 text-[var(--muted)]">
            Until then, data stays on this device only (IndexedDB).
          </p>
        </div>
      )}

      {configured && loading && (
        <p className="text-sm text-[var(--muted)]">Checking session…</p>
      )}

      {showSignedIn && (
        <section className="space-y-4 rounded-xl border border-[var(--line)] bg-[var(--surface)] p-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-[var(--muted)]">
              Signed in
            </p>
            <p className="mt-1 font-medium break-all">{user.email}</p>
          </div>
          <div className="text-sm text-[var(--muted)]">
            Sync:{" "}
            <span className="text-[var(--foreground)]">
              {syncStatus === "syncing"
                ? "Syncing…"
                : syncStatus === "error"
                  ? "Error"
                  : syncStatus === "ok"
                    ? "Up to date"
                    : "Idle"}
            </span>
            {syncMessage ? ` · ${syncMessage}` : ""}
          </div>
          <div className="flex flex-col gap-2 sm:flex-row">
            <button
              type="button"
              className="btn-primary flex-1"
              disabled={syncStatus === "syncing"}
              onClick={() => void syncNow()}
            >
              Sync now
            </button>
            <button
              type="button"
              className="btn-ghost flex-1"
              onClick={() => void signOut()}
            >
              Sign out
            </button>
          </div>
          <p className="text-xs text-[var(--muted)]">
            Local data on this device is kept. Signing in merges cloud backups
            with what’s already here.
          </p>
        </section>
      )}

      {showRecoveryForm && (
        <section className="space-y-4 rounded-xl border border-[var(--line)] bg-[var(--surface)] p-4">
          <form onSubmit={handleUpdatePassword} className="space-y-3">
            <PasswordField
              label="New password"
              value={password}
              onChange={setPassword}
              showPassword={showPassword}
              onToggleShow={() => setShowPassword((v) => !v)}
              autoComplete="new-password"
            />
            <PasswordField
              label="Confirm password"
              value={confirmPassword}
              onChange={setConfirmPassword}
              showPassword={showPassword}
              onToggleShow={() => setShowPassword((v) => !v)}
              autoComplete="new-password"
              showToggle={false}
            />
            {error && (
              <p className="text-sm text-[var(--danger)]">{error}</p>
            )}
            {info && (
              <p className="text-sm text-[var(--accent)]">{info}</p>
            )}
            <button
              type="submit"
              disabled={busy}
              className="btn-primary w-full"
            >
              {busy ? "Please wait…" : "Update password"}
            </button>
          </form>
          <button
            type="button"
            className="text-sm text-[var(--muted)]"
            onClick={() => {
              clearRecoveryMode();
              void signOut();
            }}
          >
            Cancel and sign out
          </button>
        </section>
      )}

      {showAuthForm && (
        <section className="space-y-4 rounded-xl border border-[var(--line)] bg-[var(--surface)] p-4">
          {mode !== "forgot" && (
            <div className="flex gap-2">
              <button
                type="button"
                className={`flex-1 rounded-lg px-3 py-2 text-sm font-semibold ${
                  mode === "signin"
                    ? "bg-[var(--accent-soft)] text-[var(--accent)]"
                    : "text-[var(--muted)]"
                }`}
                onClick={() => setMode("signin")}
              >
                Sign in
              </button>
              <button
                type="button"
                className={`flex-1 rounded-lg px-3 py-2 text-sm font-semibold ${
                  mode === "signup"
                    ? "bg-[var(--accent-soft)] text-[var(--accent)]"
                    : "text-[var(--muted)]"
                }`}
                onClick={() => setMode("signup")}
              >
                Sign up
              </button>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-3">
            <label className="block space-y-1.5">
              <span className="text-xs font-medium uppercase tracking-wider text-[var(--muted)]">
                Email
              </span>
              <input
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="field-input"
              />
            </label>
            {mode !== "forgot" && (
              <PasswordField
                label="Password"
                value={password}
                onChange={setPassword}
                showPassword={showPassword}
                onToggleShow={() => setShowPassword((v) => !v)}
                autoComplete={
                  mode === "signin" ? "current-password" : "new-password"
                }
              />
            )}
            {error && (
              <p className="text-sm text-[var(--danger)]">{error}</p>
            )}
            {info && (
              <p className="text-sm text-[var(--accent)]">{info}</p>
            )}
            <button
              type="submit"
              disabled={busy}
              className="btn-primary w-full"
            >
              {busy
                ? "Please wait…"
                : mode === "signin"
                  ? "Sign in"
                  : mode === "signup"
                    ? "Create account"
                    : "Send reset link"}
            </button>
          </form>

          {mode === "signin" && (
            <button
              type="button"
              className="text-sm font-medium text-[var(--accent)]"
              onClick={() => {
                setMode("forgot");
                setError(null);
                setInfo(null);
                setPassword("");
              }}
            >
              Forgot password?
            </button>
          )}

          {mode === "forgot" && (
            <button
              type="button"
              className="text-sm text-[var(--muted)]"
              onClick={() => {
                setMode("signin");
                setError(null);
                setInfo(null);
              }}
            >
              Back to sign in
            </button>
          )}

          {mode === "signup" && (
            <p className="text-xs leading-relaxed text-[var(--muted)]">
              After signing up, Supabase emails you a confirmation link. Confirm
              from that email — not inside this app.
            </p>
          )}

          {mode === "forgot" && (
            <p className="text-xs leading-relaxed text-[var(--muted)]">
              Supabase’s free email allows about <strong>2 emails per hour</strong>.
              If you see a rate-limit error, wait and try again, or reset the
              password in Supabase → Authentication → Users.
              <br />
              Also set Site URL / redirect allow-list to include{" "}
              <code className="text-[var(--foreground)]">
                https://ppl-tracker-two.vercel.app/**
              </code>{" "}
              and{" "}
              <code className="text-[var(--foreground)]">
                http://localhost:3000/**
              </code>
              .
            </p>
          )}
        </section>
      )}

      <p className="text-center text-sm text-[var(--muted)]">
        <Link href="/" className="text-[var(--accent)]">
          Back to Today
        </Link>
      </p>
    </div>
  );
}

function PasswordField({
  label,
  value,
  onChange,
  showPassword,
  onToggleShow,
  autoComplete,
  showToggle = true,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  showPassword: boolean;
  onToggleShow: () => void;
  autoComplete: string;
  showToggle?: boolean;
}) {
  return (
    <div className="space-y-1.5">
      <span className="text-xs font-medium uppercase tracking-wider text-[var(--muted)]">
        {label}
      </span>
      <div className="relative">
        <input
          type={showPassword ? "text" : "password"}
          required
          minLength={6}
          autoComplete={autoComplete}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className={`field-input w-full ${showToggle ? "pr-16" : ""}`}
        />
        {showToggle && (
          <button
            type="button"
            onClick={onToggleShow}
            className="absolute inset-y-0 right-0 px-3 text-xs font-semibold uppercase tracking-wider text-[var(--muted)]"
            aria-label={showPassword ? "Hide password" : "Show password"}
          >
            {showPassword ? "Hide" : "Show"}
          </button>
        )}
      </div>
    </div>
  );
}
