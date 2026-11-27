"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState, useSyncExternalStore } from "react";
import type { ReactNode } from "react";
import { getBrowserSupabase } from "./supabase-browser";

export type User = { id: string; email: string; name: string };

type Status = "loading" | "anon" | "user";

type Result = { ok: true } | { ok: false; error: string };

type Auth = {
  status: Status;
  /** false when Supabase env vars are missing: accounts are switched off */
  available: boolean;
  user: User | null;
  signUp: (input: { email: string; password: string; name: string }) => Promise<Result & { needsConfirm?: boolean }>;
  signIn: (email: string, password: string) => Promise<Result>;
  signOut: () => Promise<void>;
  /** true after opening a "reset your password" email link, until a new password is saved */
  recovering: boolean;
  /** Emails a link for choosing a new password. */
  requestReset: (email: string) => Promise<Result>;
  /** Saves the new password chosen after opening that link. */
  updatePassword: (password: string) => Promise<Result>;
};

const Ctx = createContext<Auth>({
  status: "loading",
  available: false,
  user: null,
  signUp: async () => ({ ok: false, error: "Not ready" }),
  signIn: async () => ({ ok: false, error: "Not ready" }),
  signOut: async () => {},
  recovering: false,
  requestReset: async () => ({ ok: false, error: "Not ready" }),
  updatePassword: async () => ({ ok: false, error: "Not ready" }),
});

const never = () => () => {};

export function useAuth() {
  const auth = useContext(Ctx);
  // Parts of the page can come to life after sign-in is already known. Their first draw must still
  // match what the server sent ("loading"), or React throws the page away and draws it again.
  const hydrated = useSyncExternalStore(
    never,
    () => true,
    () => false,
  );
  return hydrated ? auth : { ...auth, status: "loading" as const, user: null };
}

function friendly(message: string) {
  const m = message.toLowerCase();
  if (m.includes("invalid login")) return "That email or password isn't right.";
  if (m.includes("email not confirmed")) return "Please open the confirmation email we sent you first.";
  if (m.includes("already registered")) return "That email already has an account. Try signing in.";
  if (m.includes("different from the old")) return "Please pick a password you haven't used before.";
  if (m.includes("password")) return "Your password needs at least 8 characters.";
  if (m.includes("rate limit") || m.includes("too many")) return "Too many tries. Please wait a minute and try again.";
  return "Something went wrong. Please try again.";
}

// Remembered for this tab only, so refreshing the new-password page keeps working.
const RECOVERY_KEY = "password-recovery";

function rememberRecovery(on: boolean) {
  try {
    if (on) sessionStorage.setItem(RECOVERY_KEY, "1");
    else sessionStorage.removeItem(RECOVERY_KEY);
  } catch {
    // Private windows may block storage; the flag then lasts until the page is refreshed.
  }
}

function recoveryRemembered() {
  try {
    return sessionStorage.getItem(RECOVERY_KEY) === "1";
  } catch {
    return false;
  }
}

type SupabaseUser = { id: string; email?: string; user_metadata?: Record<string, unknown> };

function toUser(u: SupabaseUser | undefined | null): User | null {
  return u ? { id: u.id, email: u.email ?? "", name: String(u.user_metadata?.display_name ?? "") } : null;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [recovering, setRecovering] = useState(false);
  const supabase = getBrowserSupabase();

  useEffect(() => {
    if (!supabase) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setLoading(false);
      return;
    }
    supabase.auth.getSession().then(({ data }) => {
      setUser(toUser(data.session?.user));
      if (data.session && recoveryRemembered()) setRecovering(true);
      setLoading(false);
    });
    const { data: sub } = supabase.auth.onAuthStateChange((event, session) => {
      setUser(toUser(session?.user));
      if (event === "PASSWORD_RECOVERY" || event === "SIGNED_OUT") {
        rememberRecovery(event === "PASSWORD_RECOVERY");
        setRecovering(event === "PASSWORD_RECOVERY");
      }
    });
    return () => sub.subscription.unsubscribe();
  }, [supabase]);

  const signUp = useCallback<Auth["signUp"]>(
    async ({ email, password, name }) => {
      if (!supabase) return { ok: false, error: "Accounts aren't switched on yet." };
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: { data: { display_name: name }, emailRedirectTo: `${location.origin}/` },
      });
      if (error) return { ok: false, error: friendly(error.message) };
      return { ok: true, needsConfirm: !data.session };
    },
    [supabase],
  );

  const signIn = useCallback<Auth["signIn"]>(
    async (email, password) => {
      if (!supabase) return { ok: false, error: "Accounts aren't switched on yet." };
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      return error ? { ok: false, error: friendly(error.message) } : { ok: true };
    },
    [supabase],
  );

  const signOut = useCallback(async () => {
    await supabase?.auth.signOut();
  }, [supabase]);

  const requestReset = useCallback<Auth["requestReset"]>(
    async (email) => {
      if (!supabase) return { ok: false, error: "Accounts aren't switched on yet." };
      const { error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: `${location.origin}/reset-password`,
      });
      return error ? { ok: false, error: friendly(error.message) } : { ok: true };
    },
    [supabase],
  );

  const updatePassword = useCallback<Auth["updatePassword"]>(
    async (password) => {
      if (!supabase) return { ok: false, error: "Accounts aren't switched on yet." };
      const { error } = await supabase.auth.updateUser({ password });
      if (error) return { ok: false, error: friendly(error.message) };
      rememberRecovery(false);
      setRecovering(false);
      return { ok: true };
    },
    [supabase],
  );

  const value = useMemo<Auth>(
    () => ({
      status: loading ? "loading" : user ? "user" : "anon",
      available: supabase !== null,
      user,
      signUp,
      signIn,
      signOut,
      recovering,
      requestReset,
      updatePassword,
    }),
    [loading, user, supabase, signUp, signIn, signOut, recovering, requestReset, updatePassword],
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
