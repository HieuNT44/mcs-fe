"use client";

import { create } from "zustand";
import type { User } from "../types";

type AuthState = {
  user: User | null;
  isHydrated: boolean;
  setUser: (user: User | null) => void;
  hydrate: (user: User | null) => void;
  clear: () => void;
};

/**
 * Client-side auth cache. The httpOnly session cookie remains the
 * source of truth on the server; this store only keeps the
 * already-fetched user profile so the UI can render synchronously.
 */
export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  isHydrated: false,
  setUser: (user) => set({ user }),
  hydrate: (user) => set({ user, isHydrated: true }),
  clear: () => set({ user: null }),
}));
