"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import type { ReactNode } from "react";
import type { Account, Career, ChatTurn, Profile, SavedState, Version } from "./types";
import { useAuth } from "./auth";
import { getBrowserSupabase } from "./supabase-browser";
import { authHeaders } from "./auth-headers";
import { EMPTY_PROFILE, profileKey } from "./options";

type Store = SavedState & {
  ready: boolean;
  loading: boolean;
  error: string | null;
  selected: Career | null;
  updateProfile: (patch: Partial<Profile>) => void;
  findJobs: () => Promise<boolean>;
  select: (id: string) => void;
  toggleCompare: (id: string) => void;
  toggleSaved: (id: string) => void;
  toggleMission: (mission: string) => void;
  saveGuide: (turns: ChatTurn[]) => void;
  adoptGoal: (goal: Career) => void;
  /** Saves the My Account details straight away. Resolves false if they couldn't be stored. */
  saveAccount: (name: string, grade: number | null, account: Account) => Promise<boolean>;
  /** Passing undefined makes the app ask again. */
  chooseVersion: (version: Version | undefined) => void;
};

function freshState(): SavedState {
  return {
    profile: EMPTY_PROFILE,
    careers: [],
    selectedId: null,
    compareIds: [],
    savedIds: [],
    doneMissions: [],
    source: null,
  };
}

const noop = () => {};

/** Keeps the newest turns small enough for the saved progress row (the database caps its size). */
function trimGuide(turns: ChatTurn[]) {
  let kept = turns.slice(-30);
  while (kept.length > 1 && JSON.stringify(kept).length > 100_000) kept = kept.slice(1);
  return kept;
}

/** What pages see on the server and while the signed-in person's saved progress loads. */
const PRE_READY: Store = {
  ...{
    profile: EMPTY_PROFILE,
    careers: [],
    selectedId: null,
    compareIds: [],
    savedIds: [],
    doneMissions: [],
    source: null,
  },
  ready: false,
  loading: false,
  error: null,
  selected: null,
  updateProfile: noop,
  findJobs: async () => false,
  select: noop,
  toggleCompare: noop,
  toggleSaved: noop,
  toggleMission: noop,
  saveGuide: noop,
  adoptGoal: noop,
  chooseVersion: noop,
  saveAccount: async () => false,
};

const Ctx = createContext<Store>(PRE_READY);

export function useStore() {
  return useContext(Ctx);
}

export function StoreProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<SavedState | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const saveTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  // The person whose saved progress has loaded. We only save for them, so a failed load
  // can never overwrite their real progress with an empty one.
  const loadedFor = useRef<string | null>(null);
  // The same, as state, for saveAccount to read.
  const [loadedUser, setLoadedUser] = useState<string | null>(null);
  const { status, user } = useAuth();
  const userId = user?.id ?? null;
  const userName = user?.name ?? "";

  // When someone signs in, load their saved progress. When they sign out, start fresh.
  useEffect(() => {
    if (status === "loading") return;
    loadedFor.current = null;
    const supabase = getBrowserSupabase();
    if (!userId || !supabase) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setState(freshState());
      return;
    }

    setState(null);
    let cancelled = false;
    supabase
      .from("progress")
      .select("data")
      .eq("user_id", userId)
      .maybeSingle()
      .then(({ data, error: loadError }) => {
        if (cancelled) return;
        const saved = (data?.data ?? {}) as Partial<SavedState>;
        const next = { ...freshState(), ...saved };
        // The sign-up name is only a starting point: a name the student later removed stays removed.
        if (!saved.profile && !next.profile.name) next.profile = { ...next.profile, name: userName };
        setState(next);
        if (loadError) setError("Could not load your saved progress. Please refresh.");
        else {
          loadedFor.current = userId;
          setLoadedUser(userId);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [status, userId, userName]);

  // Save a moment after the last change.
  useEffect(() => {
    if (!state || !userId || loadedFor.current !== userId) return;
    saveTimer.current = setTimeout(() => {
      getBrowserSupabase()
        ?.from("progress")
        .upsert({ user_id: userId, data: state, updated_at: new Date().toISOString() })
        .then(() => {});
    }, 1000);
    return () => clearTimeout(saveTimer.current);
  }, [state, userId]);

  const patch = useCallback((p: Partial<SavedState>) => {
    setState((s) => (s ? { ...s, ...p } : s));
  }, []);

  const saveAccount = useCallback(
    async (name: string, grade: number | null, account: Account) => {
      if (!state) return false;
      const before = [state.profile.name, ...Object.values(state.account ?? {})];
      const kept = new Set([name, ...Object.values(account)].map((v) => v.trim()));
      const next = { ...state, account, profile: { ...state.profile, name, grade } };
      // Old replies may mention a detail that was just removed or changed, so Ollie's chat starts afresh.
      if (before.some((v) => v.trim() && !kept.has(v.trim()))) {
        next.guide = [];
        next.forgotten = (state.forgotten ?? 0) + 1;
      }
      setState(next);
      const supabase = getBrowserSupabase();
      if (!supabase || !userId || loadedUser !== userId) return false;
      const { error: saveError } = await supabase
        .from("progress")
        .upsert({ user_id: userId, data: next, updated_at: new Date().toISOString() });
      return !saveError;
    },
    [state, userId, loadedUser],
  );

  const value = useMemo<Store | null>(() => {
    if (!state) return null;
    const toggle = (list: string[], id: string, max = Infinity) =>
      list.includes(id) ? list.filter((x) => x !== id) : [...list, id].slice(-max);
    return {
      ...state,
      ready: true,
      loading,
      error,
      selected: state.careers.find((c) => c.id === state.selectedId) ?? null,
      updateProfile: (p) => setState((s) => (s ? { ...s, profile: { ...s.profile, ...p } } : s)),
      findJobs: async () => {
        setLoading(true);
        setError(null);
        try {
          const res = await fetch("/api/careers", {
            method: "POST",
            headers: { "Content-Type": "application/json", ...(await authHeaders()) },
            body: JSON.stringify(state.profile),
          });
          if (res.status === 401) {
            setError("Please sign out and sign in again.");
            return false;
          }
          if (!res.ok) throw new Error("Request failed");
          const data = (await res.json()) as { careers: Career[]; source: "ai" | "offline" };
          // The student's chosen goal stays, whatever the new matches are.
          const { goal } = state;
          const keep = goal && !data.careers.some((c) => c.id === goal.id) ? [goal] : [];
          patch({
            careers: [...data.careers, ...keep],
            source: data.source,
            selectedId: data.careers[0]?.id ?? null,
            compareIds: [],
            careersFor: profileKey(state.profile),
          });
          return true;
        } catch {
          setError("Oh no, Ollie got tangled up. Let's try again!");
          return false;
        } finally {
          setLoading(false);
        }
      },
      select: (id) => patch({ selectedId: id }),
      toggleCompare: (id) => patch({ compareIds: toggle(state.compareIds, id, 2) }),
      toggleSaved: (id) => patch({ savedIds: toggle(state.savedIds, id) }),
      toggleMission: (m) => patch({ doneMissions: toggle(state.doneMissions, m) }),
      // A reply that arrives after Ollie was told to forget must not bring the old chat back.
      saveGuide: (turns) =>
        setState((s) => (s && s.forgotten === state.forgotten ? { ...s, guide: trimGuide(turns) } : s)),
      chooseVersion: (version) => patch({ version }),
      saveAccount,
      // Functional update: this runs after a slow request, so it must build on the latest state.
      adoptGoal: (goal) =>
        setState((s) =>
          s
            ? {
                ...s,
                goal,
                careers: [...s.careers.filter((c) => c.id !== goal.id), goal],
                selectedId: goal.id,
                savedIds: [...s.savedIds.filter((id) => id !== goal.id), goal.id],
              }
            : s,
        ),
    };
  }, [state, loading, error, patch, saveAccount]);

  return <Ctx.Provider value={value ?? PRE_READY}>{children}</Ctx.Provider>;
}
