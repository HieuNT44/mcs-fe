"use client";

import { useAuthStore } from "../stores/auth-store";

export function useCurrentUser() {
  const user = useAuthStore((state) => state.user);
  const isHydrated = useAuthStore((state) => state.isHydrated);
  return { user, isAuthenticated: Boolean(user), isHydrated };
}
