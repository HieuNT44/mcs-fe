import "server-only";

import { cache } from "react";

import { getFirebaseAdminAuth } from "@/core/lib/firebase-admin";
import type { User } from "../types";

import { loadUserProfileForUid } from "../server/load-user-profile";
import { readSessionToken } from "./_session";

/**
 * Server-only loader for the current user. Memoised per request with
 * `react/cache` so multiple Server Components can call it without
 * issuing duplicate lookups.
 */
export const getCurrentUser = cache(async (): Promise<User | null> => {
  const token = await readSessionToken();
  if (!token) {
    return null;
  }

  try {
    const auth = getFirebaseAdminAuth();
    const decoded = await auth.verifySessionCookie(token, true);
    return await loadUserProfileForUid(decoded.uid);
  } catch {
    return null;
  }
});
