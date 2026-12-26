import { useState, useEffect, useCallback, useSyncExternalStore } from "react";
import type { AuthUser } from "@workspace/api-client-react";

export type { AuthUser };

interface AuthState {
  user: AuthUser | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  login: () => void;
  logout: () => void;
}

let globalUser: AuthUser | null = null;
let globalIsLoading = true;
let globalFetchPromise: Promise<void> | null = null;

const listeners = new Set<() => void>();

// Stable snapshot object — only mutated when state actually changes.
const snapshot: { user: AuthUser | null; isLoading: boolean } = {
  user: globalUser,
  isLoading: globalIsLoading,
};

function updateSnapshot() {
  snapshot.user = globalUser;
  snapshot.isLoading = globalIsLoading;
}

function emit() {
  updateSnapshot();
  listeners.forEach((l) => l());
}

function fetchUser() {
  if (globalFetchPromise) return globalFetchPromise;

  globalFetchPromise = fetch("/api/auth/user", { credentials: "include" })
    .then((res) => {
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return res.json() as Promise<{ user: AuthUser | null }>;
    })
    .then((data) => {
      globalUser = data.user ?? null;
      globalIsLoading = false;
      emit();
    })
    .catch(() => {
      globalUser = null;
      globalIsLoading = false;
      emit();
    });

  return globalFetchPromise;
}

// Kick off the initial fetch immediately when the module loads.
void fetchUser();

function subscribe(callback: () => void) {
  listeners.add(callback);
  return () => listeners.delete(callback);
}

function getSnapshot(): { user: AuthUser | null; isLoading: boolean } {
  return snapshot;
}

export function useAuth(): AuthState {
  const { user, isLoading } = useSyncExternalStore(
    subscribe,
    getSnapshot,
    getSnapshot,
  );

  const login = useCallback(() => {
    const returnTo =
      window.location.pathname + window.location.search + window.location.hash;
    window.location.href = `/api/login?returnTo=${encodeURIComponent(returnTo)}`;
  }, []);

  const logout = useCallback(() => {
    window.location.href = "/api/logout";
  }, []);

  return {
    user,
    isLoading,
    isAuthenticated: !!user,
    login,
    logout,
  };
}
