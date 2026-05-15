"use client";

import { useEffect } from "react";
import { useAuthStore } from "../stores/auth-store";
import type { User } from "../types";

type AuthHydratorProps = {
  user: User | null;
};

/**
 * Injects the server-resolved user into the Zustand store exactly
 * once per navigation. Render it inside a Server Component shell that
 * calls `getCurrentUser()` so the client store stays in sync with the
 * httpOnly session cookie without an extra network round-trip.
 */
export function AuthHydrator({ user }: AuthHydratorProps) {
  useEffect(() => {
    useAuthStore.getState().hydrate(user);
  }, [user]);

  return null;
}
